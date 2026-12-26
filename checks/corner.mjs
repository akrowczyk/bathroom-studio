import { chromium } from "playwright";
import { readFileSync } from "node:fs";
const b = await chromium.launch({
  channel: "chrome",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const p = await b.newPage({ viewport: { width: 1260, height: 775 } });
  p.on("pageerror", (e) => console.error(e));
  const html = readFileSync("index.html", "utf8")
    .replace(
      /Doors:\[\[.*?\],Doorway:/,
      "Doors:[[72,7,49],[82,1.9,60],30],Doorway:",
    )
    .replace(
      /Vanity:\[\[.*?\],Dollhouse:/,
      "Vanity:[[69,6,55],[82,1.8,60],30],Dollhouse:",
    )
    .replace(
      /Shower:\[\[.*?\],Vanity:/,
      "Shower:[[43,9,70],[35.5,2,63.25],38],Vanity:",
    );
  await p.setContent(html);
  await p.waitForSelector(".host canvas");
  const click = (t) =>
    p.getByText(t, { exact: true }).first().click({ timeout: 4000 });
  let current = "Room overview";
  for (const [view, name] of [
    ["Entry & closet", "corner"],
    ["Vanity", "side"],
    ["Walk-in shower", "partition"],
  ]) {
    await click(current);
    await click(view);
    current = view;
    await p.waitForTimeout(750);
    const src = await p
      .locator(".host canvas")
      .evaluate((c) => c.toDataURL("image/jpeg", 0.96));
    const fs = await import("node:fs");
    fs.writeFileSync(
      "checks/" + name + ".jpg",
      Buffer.from(src.split(",")[1], "base64"),
    );
  }
} finally {
  await b.close();
}
