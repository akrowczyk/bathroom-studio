import { build } from "esbuild";
import fs from "node:fs";
const photoFile = "assets/photos.json";
const photos = fs.existsSync(photoFile)
  ? JSON.parse(fs.readFileSync(photoFile, "utf8"))
  : [];
let r = await build({
  entryPoints: ["src/app.jsx"],
  bundle: true,
  write: false,
  minify: true,
  legalComments: "eof",
  define: {
    __SITE_PHOTOS__: JSON.stringify(photos),
    "process.env.NODE_ENV": '"production"',
  },
  target: "es2022",
});
const font = fs
  .readFileSync(
    "node_modules/@fontsource-variable/inter/files/inter-latin-wght-normal.woff2",
  )
  .toString("base64");
fs.writeFileSync(
  "index.html",
  `<!DOCTYPE html><html lang="en"><head><title>Forma — Bathroom Studio</title><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>@font-face{font-family:Inter;font-weight:100 900;src:url(data:font/woff2;base64,${font})} ${fs.readFileSync("src/style.css", "utf8")}</style></head><body style="margin:0"><div id="root"></div><script>${r.outputFiles[0].text.replace(/<\/script/gi, "<\\/script")}</script></body></html>`,
);
const notices = [
  "three",
  "react",
  "react-dom",
  "scheduler",
  "lucide-react",
  "@fontsource-variable/inter",
  "n8ao",
  "postprocessing",
]
  .map((name) => {
    const dir = "node_modules/" + name + "/";
    const license = fs
      .readdirSync(dir)
      .find((n) => /^license(\..*)?$/i.test(n));
    return (
      name +
      "\n" +
      (license
        ? fs.readFileSync(dir + license, "utf8")
        : JSON.parse(fs.readFileSync(dir + "package.json")).license)
    );
  })
  .join("\n\n");
fs.appendFileSync(
  "index.html",
  "\n<!--\n" + notices.replaceAll("--", "—") + "\n-->",
);
