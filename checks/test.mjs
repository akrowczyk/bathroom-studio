import { chromium } from "playwright";
import assert from "node:assert/strict";
import { initial, areas, estimate, migrate, problem } from "../src/model.mjs";
let d = initial.dims,
  c = initial.designs[0],
  a = areas(d, c);
assert.equal(d.wall, 4.5);
assert.equal(d.l - d.sw - d.wall, 36.75);
assert.equal(a.partition, (4.5 * 35.5) / 144);
assert.equal(a.floor.toFixed(2), "51.77");
assert.equal(a.walls, 86.5);
assert.equal(a.curb, (58.75 * 11) / 144);
assert.ok(problem({ ...d, curbH: 20 }));
assert.ok(problem({ ...d, curbW: 35 }));
assert.equal(areas({ ...d, curbW: 5 }, c).floor, a.floor);
const old = structuredClone(initial);
delete old.modelVersion;
old.dims.wall = 8.25;
const updated = migrate(old);
assert.equal(updated.dims.wall, 4.5);
assert.equal(updated.designs, old.designs);
assert.equal(
  migrate({ ...old, dims: { ...old.dims, wall: 5.25 } }).dims.wall,
  5.25,
);
assert.equal(
  migrate({ ...updated, dims: { ...updated.dims, wall: 8.25 } }).dims.wall,
  8.25,
);
delete old.dims.curbH;
delete old.dims.curbW;
old.designs = old.designs.slice(2);
for (const concept of old.designs) delete concept.fx.hardware;
old.designs[0].price.top = 12;
old.notes = "Existing notes";
const upgraded = migrate(old);
assert.equal(upgraded.notes, old.notes);
assert.equal(upgraded.dims.wall, 4.5);
assert.equal(upgraded.designs[2].price.top, 12);
assert.equal(upgraded.designs[2].fx.hardware, "Bar pulls");
assert.equal(upgraded.designs[0].fx.hardware, "No handles");
assert.equal(migrate(upgraded), upgraded);
assert.equal(a.pan, (58.75 * 31.5) / 144);
assert.equal(areas(d, { ...c, under: false }).floor, a.floor - a.top);
assert.ok(problem({ ...d, vd: 44 }));
assert.deepEqual(
  estimate(d, c)
    .slice(0, 3)
    .map((r) => r.boxes),
  [4, 10, 2],
);
const b = await chromium.launch({
  channel: "chrome",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const p = await b.newPage({ viewport: { width: 1280, height: 800 } });
  p.setDefaultTimeout(15000);
  let errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
    console.log(m.text().slice(0, 400));
  });
  await p.goto("file://" + process.cwd() + "/index.html");
  const snap = async (name) => {
    await p.waitForTimeout(900);
    await p.screenshot({ path: "checks/" + name + ".jpg", quality: 90 });
  };
  const click = async (t) => p.getByText(t, { exact: true }).first().click();
  const title = async (t) => p.getByTitle(t, { exact: true }).first().click();
  const fill = async (t, val) => {
    let el = p.locator('input[aria-label="' + t + '"]').first();
    await el.fill(val);
    await el.press("Enter");
  };
  await p.waitForSelector(".host canvas");
  await click("Room overview");
  await click("Walk-in shower");
  await title("Open shower door");
  await snap("showeropen");
  await title("Close shower door");
  await click("Walk-in shower");
  await click("From doorway");
  await snap("door");
  await click("From doorway");
  await click("Room overview");
  await click("Compare concepts");
  await snap("compare");
  await p.getByLabel("Concept 2").selectOption({ label: "Coastal Mist" });
  await click("Use Coastal Mist");
  await title("Undo");
  await title("Duplicate concept");
  await click("Create concept");
  await click("Main floor");
  await p.locator(".editor input[type=file]").setInputFiles({
    name: "print.jpg",
    mimeType: "image/jpeg",
    buffer: Buffer.from(
      JSON.parse(
        (await import("node:fs")).readFileSync("assets/grain.json", "utf8"),
      ).stone.split(",")[1],
      "base64",
    ),
  });
  await p.waitForSelector('.textlabel input[value="print"]');
  await fill("Width", "15");
  await click("Done");
  await click("Fixtures");
  const hardware = p.getByLabel("Vanity hardware");
  assert.equal(await hardware.inputValue(), "No handles");
  await hardware.selectOption("Knobs");
  await hardware.selectOption("Bar pulls");
  await p.locator("select[aria-label=Basin]").selectOption("Vessel");
  await click("Floor Plan");
  await fill("Inside length", "59");
  await fill("Curb height", "4");
  await fill("Curb width", "5");
  await click("Apply dimensions");
  await click("Measure");
  await p.mouse.click(360, 355);
  await p.mouse.click(545, 512);
  await p.getByText(/point to point/).waitFor();
  await click("Estimate");
  await click("Tile layout");
  await p.locator(".layout .seg button").nth(1).click();
  await snap("courses");
  await title("Close");
  await fill("Main floor price", "5");
  await click("Tile inside closet");
  await click("Add shared cost");
  await click("Export");
  const backup = p.waitForEvent("download");
  await click("Project backup");
  let file = await (await backup).path();
  await p.reload();
  await click("Estimate");
  await p
    .getByText(/Walnut & Honey copy/)
    .first()
    .waitFor({ state: "attached" });
  const download = p.waitForEvent("download");
  await click("Export CSV");
  const fs = await import("node:fs");
  let csv = fs.readFileSync(await (await download).path(), "utf8");
  console.log(csv.slice(0, 640));
  assert.ok(csv.includes("print"));
  assert.ok(csv.includes("Vessel"));
  assert.ok(csv.includes("Bar pulls"));
  assert.ok(csv.includes("4″ high × 5″ wide"));
  assert.ok(csv.includes("320.00"));
  await click("Project");
  await p.locator("input[name=task]").fill("Test checklist");
  await click("Add");
  await click("Test checklist");
  await snap("project");
  await p.locator(".page input[type=file]").setInputFiles(file);
  await p.waitForSelector(".host canvas");
  await p.setViewportSize({ width: 390, height: 844 });
  await snap("mobile");
  console.log("errors", errors);
  assert.equal(errors.length, 0);
} finally {
  await b.close();
}
