import { initial } from "../src/model.mjs";
import { chromium } from "playwright";
const b = await chromium.launch({
  channel: "chrome",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const p = await b.newPage({ viewport: { width: 1440, height: 920 } });
  p.on("pageerror", console.log);
  await p.goto("file://" + process.cwd() + "/index.html");
  await p.waitForSelector(".host canvas");
  for (let i = 0; i < initial.designs.length; i++) {
    if (i) {
      await p.locator(".concept").click();
      await p.locator(".concept+.dropdown button").nth(i).click();
    }
    await p.waitForTimeout(1800);
    await p.locator(".export").click();
    await p.getByTitle("Concept sheet", { exact: true }).click();
    await p.locator(".board>img").evaluate(async (img) => await img.decode());
    await p.waitForTimeout(650);
    await p.locator(".board").evaluate((el) => {
      const copy = el.cloneNode(true);
      el.querySelectorAll("canvas").forEach((c, i) => {
        let im = new Image();
        im.src = c.toDataURL();
        im.className = "sample";
        copy.querySelector("canvas").replaceWith(im);
      });
      window.boards = window.boards || [];
      window.boards.push(copy);
    });
    await p.getByTitle("Close", { exact: true }).click();
  }
  await p.evaluate(async () => {
    document.body.replaceChildren(...window.boards);
    await Promise.all(Array.from(document.images, (img) => img.decode()));
  });
  await p.pdf({
    path: "Design Concepts.pdf",
    printBackground: true,
    preferCSSPageSize: true,
  });
} finally {
  await b.close();
}
