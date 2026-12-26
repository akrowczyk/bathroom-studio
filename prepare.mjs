import sharp from "sharp";
import fs from "node:fs";
const folder = process.argv[2];
const photos = [];
for (let n = 6514; n <= 6523; n++) {
  const b = await sharp(folder + "/IMG_" + n + ".JPG")
    .rotate()
    .resize({ width: n > 6521 ? 1900 : 1320 })
    .jpeg({ quality: 84, mozjpeg: true })
    .toBuffer();
  photos.push("data:image/jpeg;base64," + b.toString("base64"));
}
fs.writeFileSync("assets/photos.json", JSON.stringify(photos));
