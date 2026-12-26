import assert from "node:assert/strict";
import { oakFinish } from "../src/model.mjs";
import { chromium } from "playwright";
const b = await chromium.launch({
  channel: "chrome",
  args: ["--enable-unsafe-swiftshader"],
});
const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
p.on("pageerror", (e) => console.log(e));
p.on("console", (m) => console.log(m.text().slice(0, 400)));
await p.goto("file://" + process.cwd() + "/index.html");
const snap = async (name) => {
  await p.waitForTimeout(1200);
  await p.screenshot({ path: "checks/" + name + ".jpg", quality: 94 });
};
const click = async (t) =>
  p.getByText(t, { exact: true }).first().click({ timeout: 7000 });
await p.waitForSelector(".host canvas");
await snap("main");
await click("Room overview");
await click("Entry & closet");
await snap("doors");
const doors = p.waitForEvent("download");
await p.getByTitle("Save view as PNG").click();
await (await doors).saveAs("Oak doors.png");
await click("Vanity");
await p.getByTitle("Existing oak", { exact: true }).click();
assert.equal(await p.getByLabel("Hex color").inputValue(), oakFinish.color);
await snap("matched");
const match = p.waitForEvent("download");
await p.getByTitle("Save view as PNG").click();
await (await match).saveAs("Matching oak doors and vanity.png");
await click("Done");
await click("Entry & closet");
await click("Room overview");
await snap("oak");
const oak = p.waitForEvent("download");
await p.getByTitle("Save view as PNG").click();
await (await oak).saveAs("Oak vanity.png");
await p.getByTitle("Undo", { exact: true }).click();
await click("Room overview");
await click("Walk-in shower");
await snap("curb");
await click("Walk-in shower");
await p.getByText("Vanity", { exact: true }).first().click();
await click("Fixtures");
await snap("vanity");
await click("Vanity");
await click("Room overview");
await click("Finishes");
await click("Room overview");
await click("Dollhouse");
await snap("doll");
await click("Floor Plan");
await p.pdf({
  path: "Floor Plan.pdf",
  printBackground: true,
  preferCSSPageSize: true,
});
await snap("plan");
await click("Estimate");
await snap("est");
await click("3D Studio");
await click("Main floor");
await snap("choose");
await b.close();
