import sharp from "sharp";
import fs from "node:fs";
let seed = 88;
const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const grid = Array.from({ length: 512 ** 2 }, () => rand() * 2 - 1),
  at = (x, y) => grid[(x & 511) + (y & 511) * 512];
function noise(x, y) {
  let i = Math.floor(x),
    j = Math.floor(y),
    u = x - i,
    v = y - j;
  u = u * u * (3 - 2 * u);
  v = v * v * (3 - 2 * v);
  return (
    (at(i, j) * (1 - u) + at(i + 1, j) * u) * (1 - v) +
    (at(i, j + 1) * (1 - u) + at(i + 1, j + 1) * u) * v
  );
}
function f(x, y) {
  return (
    noise(x, y) +
    0.55 * noise(2 * x, 2 * y) +
    0.3 * noise(4 * x, 4 * y) +
    0.19 * noise(8 * x, 8 * y) +
    0.1 * noise(16 * x, 16 * y) +
    0.06 * noise(32 * x, 32 * y)
  );
}
const imgs = {};
for (let kind of [
  "oak",
  "stone",
  "marble",
  "clay",
  "metal",
  "travertine",
  "terrazzo",
]) {
  const w = 768,
    buf = Buffer.alloc(w * w);
  for (let j = 0; j < w; j++)
    for (let i = 0; i < w; i++) {
      const x = i / w,
        y = j / w,
        n = f(x * 4, y * 4),
        p = f(x * 20 + 47, y * 20),
        r = rand() - 0.5;
      let q = 220 + 14 * n + 8 * p + r * 20;
      if (kind === "oak") {
        let u = x + 0.016 * f(x * 4, y * 2) + 0.002 * f(x * 10, y * 22),
          g = f(14 * u, y * 2);
        q =
          207 +
          g * 21 +
          f(u * 150, y * 4) * 20 +
          10 * noise(u * 400, y * 18) -
          21 * Math.pow(0.5 + 0.5 * Math.sin(128 * u + 8 * g), 9) +
          r * 20;
      } else if (kind === "marble") {
        let v = f(x * 3 + 1.6 * y + 0.18 * p, y * 3 + 0.12 * n);
        q =
          241 +
          7 * n +
          4 * p -
          Math.exp(-12 * Math.abs(v - 0.6)) * (47 + 23 * p) -
          Math.exp(-3 * Math.abs(v - 0.6)) * 15 +
          r * 8;
      } else if (kind === "travertine")
        q =
          218 +
          11 * f(x * 2, y * 22 + n) +
          10 * n +
          7 * p -
          (rand() < 0.04 ? rand() * 45 : 0) +
          r * 19;
      else if (kind === "clay") q = 218 + 9 * n + 4 * p + r * 7;
      else if (kind === "metal")
        q =
          180 +
          60 * Math.sin(7 * x + 4 * y) +
          18 * Math.cos(16 * x + 10 * y) +
          noise(x * 2, y * 750) * 10 +
          r * 9;
      else if (kind === "terrazzo") q = 234 + r * 13;
      else q += rand() < 0.02 ? -rand() * 55 : 0;
      buf[i + j * w] = Math.max(0, Math.min(255, q));
    }
  if (kind === "terrazzo")
    for (let k = 0; k < 1700; k++) {
      let x = rand() * w,
        y = rand() * w,
        s = rand() ** 2 * 10 + 1,
        v = 95 + rand() * 160,
        a = rand() * 6;
      for (let i = -12; i <= 12; i++)
        for (let j = -12; j <= 12; j++)
          if (
            Math.hypot(i, j) <
            s * (0.76 + 0.23 * Math.sin(Math.atan2(j, i) * 3 + a))
          )
            buf[Math.floor(x + i) + w * Math.floor(y + j)] = v;
    }
  imgs[kind] =
    "data:image/jpeg;base64," +
    (
      await sharp(buf, { raw: { width: w, height: w, channels: 1 } })
        .jpeg({ quality: 88 })
        .toBuffer()
    ).toString("base64");
}
fs.writeFileSync("assets/grain.json", JSON.stringify(imgs));
