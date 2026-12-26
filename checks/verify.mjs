import { chromium } from "playwright";
import assert from "node:assert/strict";
import fs from "node:fs";
const b = await chromium.launch({
  channel: "chrome",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const p = await b.newPage({ viewport: { width: 1360, height: 850 } });
  const errs = [];
  p.on("pageerror", (e) => errs.push(e.message));
  p.on("request", (r) => {
    if (!/^(file:|data:|blob:)/.test(r.url())) errs.push(r.url());
  });
  await p.goto("file://" + process.cwd() + "/index.html");
  await p.waitForSelector(".host canvas");
  await p.waitForTimeout(1500);
  await p.locator(".export").click();
  await p.getByTitle("Concept sheet", { exact: true }).click();
  await p.waitForSelector(".material img");
  await p.waitForTimeout(500);
  const pdf = await p.pdf({
    path: "checks/concept.pdf",
    printBackground: true,
    preferCSSPageSize: true,
  });
  assert.equal(
    (pdf.toString("latin1").match(/\/Type \/Page\b/g) || []).length,
    1,
  );
  await p.getByTitle("Close", { exact: true }).click();
  const view = p.waitForEvent("download");
  await p.getByTitle("Save view as PNG").click();
  await (await view).saveAs("Walnut and Honey.png");
  await p.getByText("Estimate", { exact: true }).click();
  const down = p.waitForEvent("download");
  await p.getByText("Export CSV", { exact: true }).click();
  await (await down).saveAs("Starting Estimate.csv");
  const contents = fs.readFileSync("Starting Estimate.csv", "utf8");
  assert.ok(
    contents.includes("51.77") &&
      contents.includes("86.5") &&
      contents.includes("12.85") &&
      contents.includes("4.49") &&
      contents.includes("No handles"),
  );
  await p.getByText("Floor Plan", { exact: true }).click();
  await p.pdf({
    path: "Floor Plan.pdf",
    printBackground: true,
    preferCSSPageSize: true,
  });
  assert.equal(errs.length, 0, JSON.stringify(errs));
  console.log("Offline load, print and quantity checks passed.");
} finally {
  await b.close();
}
