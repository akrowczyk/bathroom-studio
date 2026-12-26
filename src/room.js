import { showerGeometry, oakFinish } from "./model.mjs";
import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { N8AOPass } from "n8ao";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { Reflector } from "three/addons/objects/Reflector.js";
import grains from "../assets/grain.json";
const curbFinish = { color: "#e9d7bf", texture: "stone" };
const pi = Math.PI,
  V = (...p) => new T.Vector3(...p);
const images = new Map();
export function loadImg(src) {
  if (!images.has(src)) {
    const im = new Image();
    im.src = src;
    images.set(src, im);
  }
  return images.get(src);
}
const key = (f) => f.img || grains[f.texture];
function canvas(w, h = w) {
  let el = document.createElement("canvas");
  el.width = w;
  el.height = h;
  return el.getContext("2d");
}
function sample(ctx, f) {
  const { width: w, height: h } = ctx.canvas;
  ctx.fillStyle = f.color;
  ctx.fillRect(0, 0, w, h);
  if (key(f) && loadImg(key(f)).naturalWidth) {
    ctx.save();
    ctx.globalCompositeOperation = f.img ? "source-over" : "multiply";
    ctx.drawImage(loadImg(key(f)), 0, 0, w, h);
    if (!f.img) {
      ctx.globalCompositeOperation = "screen";
      ctx.globalAlpha = f.texture === "oak" ? 0.08 : 0.11;
      ctx.fillRect(0, 0, w, h);
    }
    ctx.restore();
  }
}
export function swatch(f, size = 160) {
  const ctx = canvas(size);
  sample(ctx, f);
  return ctx.canvas;
}
function texture(c) {
  let t = new T.CanvasTexture(c);
  t.colorSpace = T.SRGBColorSpace;
  t.wrapS = t.wrapT = T.RepeatWrapping;
  t.anisotropy = 8;
  return t;
}
function tiles(f, w, h) {
  let W = Math.min(2048, Math.ceil(w * 19)),
    H = Math.min(2048, Math.ceil(h * 19)),
    ctx = canvas(W, H);
  let sx = W / w,
    sy = H / h;
  ctx.fillStyle = f.grout;
  ctx.fillRect(0, 0, W, H);
  let xStep = (f.x + f.joint) * sx,
    yStep = (f.y + f.joint) * sy;
  let dx = f.x * sx,
    dy = f.y * sy;
  let seed = 87,
    random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  let img = swatch(f, 768),
    clay = f.texture === "clay";
  for (let row = 0; row * yStep < H; row++)
    for (let col = f.offset && row % 2 ? -0.5 : 0; col * xStep < W; col++) {
      let x = col * xStep,
        y = H - row * yStep - dy;
      ctx.save();
      ctx.translate(x + dx / 2, y + dy / 2);
      if (!f.img) ctx.scale(random() > 0.5 ? 1 : -1, random() > 0.5 ? 1 : -1);
      let z = f.img ? 0 : random() * 260;
      ctx.drawImage(
        img,
        z * random(),
        z * random(),
        768 - z,
        768 - z,
        -dx / 2,
        -dy / 2,
        dx,
        dy,
      );
      ctx.fillStyle =
        "rgba(40,32,26," +
        random() * (f.img ? 0.016 : clay ? 0.145 : 0.065) +
        ")";
      ctx.fillRect(-dx / 2, -dy / 2, dx, dy);
      ctx.restore();
      ctx.fillStyle = "#ffffff55";
      ctx.fillRect(x, y, dx, 1.2);
      ctx.fillRect(x, y, 1, dy);
      ctx.fillStyle = "#221a1044";
      ctx.fillRect(x, y + dy - 1, dx, 1.2);
      ctx.fillRect(x + dx - 1, y, 1.2, dy);
    }
  return texture(ctx.canvas);
}
function build(scene, d, c) {
  const {
    w,
    l,
    h,
    sw,
    sd,
    th,
    wall,
    glass,
    leaf,
    vw,
    vd,
    vh,
    cw,
    cd,
    door,
    jamb,
    win,
    start,
    sill,
    wh,
  } = d;
  const { fx, finishes: f } = c;
  const { curbH, curbW } = d,
    { panDepth, glassX } = showerGeometry(d);
  let root = new T.Group();
  scene.add(root);
  let parent = root,
    tag = "";
  function group(p = root) {
    let g = new T.Group();
    p.add(g);
    return g;
  }
  const front = group(),
    left = group(),
    right = group(),
    back = group(),
    partition = group(),
    closet = group(),
    doorG = group(),
    ceiling = group();
  const std = (color, props) => new T.MeshStandardMaterial({ color, ...props });
  const basic = (color, props) => new T.MeshBasicMaterial({ color, ...props });
  const cache = new Map();
  function mesh(geo, mat, x, y, z) {
    if (typeof mat === "string") {
      if (!cache.has(mat)) cache.set(mat, std(mat));
      mat = cache.get(mat);
    }
    let m = new T.Mesh(geo, mat);
    parent.add(m);
    m.position.set(x, y, z);
    m.receiveShadow = !mat.transparent;
    m.castShadow = !mat.transparent && !mat.isMeshBasicMaterial;
    m.userData.tag = tag;
    return m;
  }
  const box = (x, y, z, a, b, e, m, r = 0) =>
    mesh(
      r ? new RoundedBoxGeometry(a, b, e, 2, r) : new T.BoxGeometry(a, b, e),
      m,
      x,
      y,
      z,
    );
  const cyl = (x, y, z, r, H, m, t = r) =>
    mesh(new T.CylinderGeometry(t, r, H, 40), m, x, y, z);
  const ball = (x, y, z, a, b, e, m) => {
    let o = mesh(new T.SphereGeometry(1, 40, 28), m, x, y, z);
    o.scale.set(a, b, e);
    return o;
  };
  function pipe(pts, r, m) {
    const path = new T.CatmullRomCurve3(pts.map((p) => V(...p)));
    return mesh(
      new T.TubeGeometry(path, Math.max(2, pts.length * 6), r, 10, false),
      m,
      0,
      0,
      0,
    );
  }
  function finish(k) {
    return key(f[k])
      ? std("white", { map: texture(swatch(f[k], 768)) })
      : std(f[k].color);
  }
  const ceramic = std("#fcfbf7", { roughness: 0.23 }),
    metal = std(f.metal.color, {
      metalness: 0.87,
      roughness: f.metal.name.includes("chrome") ? 0.13 : 0.265,
    }),
    paint = finish("paint"),
    trim = "#f8f6ee",
    wood = finish("wood"),
    stone = finish("top");
  function horizontal(mat) {
    const m = mat.clone();
    m.map = mat.map.clone();
    m.map.center.set(0.5, 0.5);
    m.map.rotation = pi / 2;
    return m;
  }
  const oak = std("white", { map: texture(swatch(oakFinish, 768)) }),
    oakRail = horizontal(oak);
  const drawer =
    fx.front === "Slab" && f.wood.texture === "oak" && !f.wood.img
      ? horizontal(wood)
      : wood;
  function base(x, z, length, side = false) {
    if (length <= 0) return;
    for (const [y, height, depth] of [
      [1.5, 3, 0.62],
      [3.12, 0.32, 0.49],
      [0.31, 0.62, 0.85],
    ]) {
      box(
        x,
        y,
        z,
        side ? depth : length,
        height,
        side ? length : depth,
        oakRail,
        0.09,
      );
    }
  }
  // Sweep the whole oak profile around an outside corner. Both runs meet
  // on the same 45-degree plane, including the rounded cap and shoe.
  function outsideBase(x, z, runX, runZ, direction) {
    const profile = new T.Shape();
    profile.moveTo(0, 0);
    profile.lineTo(0.745, 0);
    profile.lineTo(0.745, 0.49);
    profile.quadraticCurveTo(0.745, 0.62, 0.63, 0.62);
    profile.lineTo(0.63, 2.9);
    profile.quadraticCurveTo(0.63, 3, 0.565, 3);
    profile.lineTo(0.565, 3.16);
    profile.quadraticCurveTo(0.565, 3.28, 0.445, 3.28);
    profile.lineTo(0, 3.28);
    profile.closePath();
    for (const alongX of [true, false]) {
      const length = alongX ? runX : runZ;
      const geo = new T.ExtrudeGeometry(profile, {
        depth: length,
        bevelEnabled: false,
        curveSegments: 5,
      });
      const { position, uv } = geo.attributes;
      for (let i = 0; i < position.count; i++) {
        const depth = position.getX(i),
          y = position.getY(i);
        // Opposite ends of the extrusions meet, preserving outward normals.
        const atJoint = (position.getZ(i) === 0) === alongX;
        const along = atJoint ? depth : -length;
        position.setXYZ(
          i,
          direction * (alongX ? along : depth),
          y,
          direction * (alongX ? depth : along),
        );
        // Unwrap the grain across the joint without a texture repeat at the edge.
        const distance = runX + (alongX ? 1 : -1) * (along - depth);
        uv.setXY(
          i,
          (1 + distance) / (runX + runZ + 2),
          (y + 0.75 - depth + 0.1) / 4.25,
        );
      }
      geo.computeVertexNormals();
      mesh(geo, oakRail, x, 0, z);
    }
  }
  const dark = "#564e43",
    fluted = fx.front === "Fluted";
  function plane(x, y, z, a, b, m, rot = 0, flat = false) {
    let p = mesh(new T.PlaneGeometry(a, b), m, x, y, z);
    p.rotation.y = rot;
    if (flat) p.rotation.x = -pi / 2;
    p.castShadow = false;
    return p;
  }
  const tile = (k, a, b) =>
    std("white", {
      map: tiles(f[k], a, b),
      roughness: k === "walls" ? 0.32 : 0.55,
    });
  tag = "floor";
  box(w / 2, -2.35, l / 2, w + 8, 4.5, l + 8, "#c0b9ad");
  plane(w / 2, 0, l / 2, w, l, tile("floor", w, l), 0, true);
  tag = "paint";
  parent = left;
  box(-2, h / 2, l / 2, 4, h, l, paint);
  parent = right;
  box(w + 2, h / 2, l / 2, 4, h, l, paint);
  parent = back;
  box(start / 2, h / 2, -2, start, h, 4, paint);
  box((w + start + win) / 2, h / 2, -2, w - start - win, h, 4, paint);
  const mid = start + win / 2;
  box(mid, sill / 2, -2, win, sill, 4, paint);
  if (h > sill + wh)
    box(mid, (sill + wh + h) / 2, -2, win, h - sill - wh, 4, paint);
  box(mid, sill + wh / 2, -3, win, wh, 0.3, basic("#f9fcff"));
  // Original stained oak stays independent of the cabinetry in every concept.
  for (let x of [start - 0.85, start + win + 0.85]) {
    box(x, sill + wh / 2, 0.28, 2.25, wh, 1.08, oak, 0.09);
    box(
      x + (x < mid ? -0.74 : 0.74),
      sill + wh / 2,
      0.83,
      0.48,
      wh,
      0.32,
      oak,
      0.08,
    );
  }
  for (let y of [sill - 1, sill + wh + 1])
    box(mid, y, 0.3, win + 4, 2.15, 1.1, oakRail, 0.1);
  box(mid, sill, 0.55, win + 5, 0.85, 3.6, oakRail, 0.12);
  box(mid, sill + 1, -0.45, win, 1.45, 1.45, oakRail, 0.09);
  box(mid, sill + 1.96, 0.3, 3, 0.32, 1, metal, 0.08);
  const shade = basic("#fff7e9"),
    pleat = basic("#f4e7d3");
  const drop = wh * 0.82;
  box(mid, sill + wh - drop / 2, 0, win - 0.35, drop, 0.18, shade);
  for (let i = 0; i < drop; i += 0.84)
    box(mid, sill + wh - drop + i, 0.14, win - 0.35, 0.07, 0.26, pleat);
  box(mid, sill + wh - drop, 0.16, win - 0.3, 0.38, 0.55, "#dbcbb5", 0.07);
  const head = sill + wh + Math.min(3, h - sill - wh - 0.4);
  cyl(mid, head, 2, 0.23, win + 6, metal).rotation.z = pi / 2;
  for (let i of [-1, 1])
    ball(mid + (i * (win + 3)) / 2, head, 2, 0.44, 0.49, 0.49, metal);
  box(mid, head - 5, 1.9, win + 4, 9.85, 0.58, "#bba282", 0.24);
  for (let i = 0; i < win + 4; i += 1.18)
    box(
      mid - (win + 4) / 2 + i + 0.36,
      head - 5,
      2.18,
      0.68,
      9.86,
      0.32,
      "#c1a98b",
      0.14,
    );
  const endX = fx.cabinet === "Floating" ? w : w - vd + 3;
  base((sd + endX) / 2, 0.32, endX - sd);
  if (fx.cabinet === "Floating") {
    parent = right;
    base(w - 0.32, vw / 2, vw, true);
  }
  parent = front;
  base((jamb - 1.1) / 2, l - 0.32, jamb - 1.1);
  base((jamb + door + 1.1 + w - cd) / 2, l - 0.32, w - cd - jamb - door - 1.1);

  box(jamb / 2, h / 2, l + 2, jamb, h, 4, paint);
  box((w + jamb + door) / 2, h / 2, l + 2, w - jamb - door, h, 4, paint);
  if (h > 80) box(jamb + door / 2, 40 + h / 2, l + 2, door, h - 80, 4, paint);
  // Profiled oak casing, with the vertical grain running up each jamb.
  function casing(x, z, width, side = false) {
    const wallGroup = parent;
    parent = group(wallGroup);
    parent.position.set(x, 0, z);
    if (side) parent.rotation.y = pi / 2;
    const headHeight = Math.min(2.25, h - 80);
    for (const dir of [-1, 1]) {
      box(dir * (width / 2 + 1.08), 40, -0.35, 2.25, 80, 0.76, oak, 0.07);
      box(dir * (width / 2 + 1.96), 40, -0.76, 0.42, 80, 0.34, oak, 0.08);
      box(dir * (width / 2 + 0.28), 40, -0.72, 0.36, 80, 0.21, oak, 0.06);
    }
    if (headHeight > 0) {
      box(
        0,
        80 + headHeight / 2,
        -0.35,
        width + 4.42,
        headHeight,
        0.76,
        oakRail,
        0.07,
      );
      if (headHeight > 1) {
        box(
          0,
          80 + headHeight - 0.25,
          -0.76,
          width + 4.34,
          0.42,
          0.34,
          oakRail,
          0.08,
        );
        box(0, 80.28, -0.72, width + 0.92, 0.36, 0.21, oakRail, 0.06);
      }
    }
    parent = wallGroup;
  }
  tag = "";
  casing(jamb + door / 2, l, door);
  box(jamb + door / 2, 40, l + 1.9, door + 0.4, 80, 0.2, "#48311e");
  box(jamb + door / 2, 40, l + 1, door - 0.18, 79.8, 1.6, oak, 0.08);
  tag = "metal";
  cyl(jamb + 2.6, 37, l + 0.04, 1.4, 0.36, metal).rotation.x = pi / 2;
  cyl(jamb + 2.6, 37, l - 0.74, 0.45, 1.42, metal).rotation.x = pi / 2;
  ball(jamb + 2.6, 37, l - 1.92, 1.16, 1.16, 0.94, metal);
  tag = "paint";
  parent = ceiling;
  box(w / 2, h + 1, l / 2, w, 2, l, trim).castShadow = false;
  parent = closet;
  outsideBase(w - cd, vw, cd, l - cw + 0.8 - vw, -1);
  base(w - cd - 0.32, l - 1.5, 3, true);
  box(w - cd / 2, h / 2, vw + (l - vw - cw) / 2, cd, h, l - vw - cw, paint);
  box(w - cd + 1.5, h / 2, l - cw / 2, 3, h, cw, paint);
  tag = "";
  const closetX = w - cd,
    closetZ = l - cw / 2,
    opening = cw - 6;
  casing(closetX, closetZ, opening, true);
  // Two flush bifold leaves and a single oak pull as in the room photos.
  box(closetX - 0.06, 40, closetZ, 0.15, 80, opening, "#48311e");
  for (const dir of [-1, 1]) {
    const leaf = oak.clone();
    leaf.map = oak.map.clone();
    leaf.map.repeat.x = 0.5;
    leaf.map.offset.x = dir < 0 ? 0 : 0.5;
    box(
      closetX - 0.32,
      40,
      closetZ + (dir * opening) / 4,
      0.5,
      79.2,
      opening / 2 - 0.28,
      leaf,
      0.065,
    );
  }
  cyl(closetX - 0.88, 36, closetZ - 2, 0.42, 0.75, oak).rotation.z = pi / 2;
  ball(closetX - 1.47, 36, closetZ - 2, 0.61, 0.91, 0.91, oak);
  tag = "paint";
  for (let y = 17; y < h - 9; y += 16) {
    box(w - (cd - 4) / 2, y, l - cw / 2, cd - 5, 0.8, cw - 1, trim);
    for (let i = 0; i < 3; i++)
      for (let j = 0; j < 2; j++)
        box(
          w - (cd - 4) / 2,
          y + 1.95 + 3.1 * i,
          l - cw / 2 + (j - 0.5) * cw * 0.43,
          Math.min(12, cd - 6),
          3.1,
          cw * 0.38,
          j ? "#a3b5a8" : "#e0d6bd",
          1.3,
        );
  }
  parent = partition;
  box(sd / 2, h / 2, sw + wall / 2, sd, h, wall, paint);
  outsideBase(sd, sw + wall, sd, wall, 1);
  tag = "metal";
  box(sd - 10, 25, sw + wall + 2, 0.65, 0.65, 4, metal);
  box(sd - 13, 25, sw + wall + 4, 6.5, 0.55, 0.55, metal);
  cyl(sd - 13.2, 25, sw + wall + 4, 2.35, 4.75, trim).rotation.z = pi / 2;
  tag = "paint";
  parent = left;
  base(0.32, (l + sw + wall) / 2, l - sw - wall, true);
  // Shower and fittings
  tag = "walls";
  let yT = 0.2 + th / 2;
  parent = left;
  plane(0.02, th / 2, sw / 2, sw, th, tile("walls", sw, th), pi / 2);
  parent = back;
  plane(sd / 2, th / 2, 0.045, sd, th, tile("walls", sd, th));
  parent = partition;
  plane(sd / 2, th / 2, sw - 0.04, sd, th, tile("walls", sd, th), pi);
  parent = root;
  tag = "pan";
  plane(
    panDepth / 2,
    0.08,
    sw / 2,
    panDepth,
    sw,
    tile("pan", panDepth, sw),
    0,
    true,
  );
  box(panDepth / 2, 0.13, sw - 6, panDepth * 0.68, 0.08, 2, dark);
  box(panDepth / 2, 0.18, sw - 6, panDepth * 0.68 - 0.3, 0.08, 1.7, metal);
  const cap = Math.min(0.78, curbH * 0.3);
  const curbStone = std("white", {
    map: texture(swatch(curbFinish, 768)),
    roughness: 0.45,
  });
  box(
    glassX,
    (curbH - cap) / 2,
    sw / 2,
    curbW,
    curbH - cap,
    sw,
    curbStone,
    0.045,
  );
  box(glassX, curbH - cap / 2, sw / 2, curbW, cap, sw, curbStone, 0.105);
  tag = "metal";
  const mx = sd / 2,
    my = Math.min(h - 8, 82);
  parent = partition;
  pipe(
    [
      [mx, my, sw],
      [mx, my, sw - 9],
      [mx, my, sw - 13],
      [mx, my - 2, sw - 14],
    ],
    0.52,
    metal,
  );
  cyl(mx, my - 2.3, sw - 14, fx.shower === "Compact" ? 2.8 : 5, 0.65, metal);
  cyl(mx, my - 2.68, sw - 14, fx.shower === "Compact" ? 2.55 : 4.8, 0.1, dark);
  cyl(mx, 43, sw - 0.6, 3.4, 1, metal).rotation.x = pi / 2;
  cyl(mx, 43, sw - 2, 1.25, 2, metal).rotation.x = pi / 2;
  box(mx, 41.5, sw - 3.2, 0.6, 4, 0.55, metal, 0.2);
  if (fx.shower.includes("+")) {
    cyl(mx + 7, 54, sw - 2, 0.4, 25, metal);
    pipe(
      [
        [mx + 7, 52, sw - 3],
        [mx + 7, 63, sw - 3],
        [mx + 7, 66, sw - 4],
      ],
      0.8,
      metal,
    );
    pipe(
      [
        [mx + 7, 52, sw - 3],
        [mx + 5, 32, sw - 5],
        [mx + 1, 29, sw - 4],
        [mx - 5, 44, sw - 1],
      ],
      0.28,
      metal,
    );
  }
  function bottle(x, y, z, r, H, col, pump = false) {
    cyl(x, y + H * 0.44, z, r, H * 0.88, col);
    ball(x, y + H * 0.86, z, r, H * 0.08, r, col);
    cyl(x, y + H * 0.95, z, r * 0.48, H * 0.14, dark);
    if (pump) {
      cyl(x, y + H * 1.08, z, 0.18, 0.9, metal);
      box(x - 0.45, y + H * 1.16, z, 1.6, 0.23, 0.35, metal);
    }
    cyl(x, y + H * 0.47, z, r + 0.02, H * 0.38, "#ebe1ca");
  }
  if (fx.shelf) {
    parent = left;
    box(2.9, 44, sw * 0.42, 5.8, 1.1, sw * 0.5, stone, 0.14);
    for (let i = 0; i < 3; i++)
      bottle(
        3,
        44.55,
        sw * 0.42 - 4 + i * 3.8,
        1.44,
        7 - i * 0.65,
        i === 0 ? "#563828" : i === 1 ? "#ece5d3" : "#475144",
        true,
      );
  }
  parent = root;
  tag = "glazing";
  const frost = fx.glazing === "Frosted";
  const tint = frost
    ? "#c6c7b8"
    : fx.glazing === "Smoked"
      ? "#627478"
      : "#b3dedc";
  const pane = std(tint, {
    transparent: true,
    opacity: frost ? 0.68 : fx.glazing === "Smoked" ? 0.39 : 0.143,
    depthWrite: false,
    side: T.DoubleSide,
    roughness: frost ? 0.84 : 0.06,
    metalness: 0.18,
  });
  if (frost) {
    // Fine etched grain and a diffuse band of light across each pane.
    const ctx = canvas(512, 1024),
      pixels = ctx.createImageData(512, 1024);
    let seed = 1;
    for (let j = 0; j < 1024; j++)
      for (let i = 0; i < 512; i++) {
        const v = 4 * (j * 512 + i),
          u = i / 512,
          t = j / 1024;
        const noise = (seed = (seed * 16807) % 2147483647) / 2147483647 - 0.5;
        const tone =
          234 +
          26 * noise +
          19 * Math.exp(-18 * (u - 0.3 * t - 0.35) ** 2) -
          13 * t;
        pixels.data[v] = pixels.data[v + 1] = pixels.data[v + 2] = tone;
        pixels.data[v + 3] = 255;
      }
    ctx.putImageData(pixels, 0, 0);
    pane.map = texture(ctx.canvas);
    pane.color.set("#d2d5ca");
  }
  const edge = std(frost ? "#797364" : "#548480", {
    transparent: true,
    opacity: 0.55,
  });
  let near = fx.hinge === "Toilet side",
    fixed = near ? sw - leaf : leaf;
  function panel(lo, hi) {
    plane(0, glass / 2, (lo + hi) / 2, hi - lo, glass, pane, pi / 2);
    for (let z of [lo, hi]) box(0, glass / 2, z, 0.33, glass, 0.16, edge);
    box(0, glass, (lo + hi) / 2, 0.35, 0.18, hi - lo, edge);
  }
  parent = group();
  parent.position.set(glassX, curbH, 0);
  panel(near ? 0 : fixed + 0.12, near ? fixed - 0.12 : sw);
  parent = doorG;
  doorG.position.set(glassX, curbH, near ? sw : 0);
  let z = near ? -leaf + 3 : leaf - 3;
  panel(near ? -leaf : 0, near ? 0 : leaf);

  tag = "metal";
  for (let y of [10, glass - 10])
    box(0, y, near ? -1 : 1, 1.15, 3, 2.3, metal, 0.14);
  for (let y of [34, 46]) box(0, y, z, 4, 0.62, 0.62, metal, 0.16);
  for (let x of [-2, 2]) cyl(x, 40, z, 0.36, 13, metal);
  parent = near ? back : partition;
  for (let y of [8, glass - 10])
    box(glassX, y + curbH, near ? 0.85 : sw - 0.85, 1, 2, 1.8, metal, 0.1);

  // Toilet
  parent = root;
  tag = "wc";
  const wcZ = (sw + wall + l) / 2;
  if (fx.wc === "Floor mounted") {
    box(4.35, 19, wcZ, 7.8, 22, 16, ceramic, 1.8);
    box(4.35, 30, wcZ, 8, 1.4, 16.3, ceramic, 0.55);
    cyl(4.35, 30.75, wcZ, 1, 0.18, metal);
    box(12, 6, wcZ, 19, 12, 10.5, ceramic, 2.8);
  } else box(0.36, 34, wcZ, 0.65, 6, 9, metal, 0.5);
  ball(15, 12, wcZ, 11.8, 6.9, 7.4, ceramic);
  ball(17, 16, wcZ, 10, 0.95, 7.45, ceramic);
  ball(17, 17.2, wcZ, 10.12, 0.8, 7.5, ceramic);
  // Vanity and counter
  parent = root;
  tag = "wood";
  let X = w - vd,
    y0 = fx.cabinet === "Floating" ? 10 : 4,
    hh = vh - 1.5 - y0;
  if (y0 === 4) box(X + vd / 2 + 1.5, 2, vw / 2, vd - 3, 4, vw - 2, dark);
  box(
    X + vd / 2 + 0.9,
    y0 + (hh - 5) / 2,
    vw / 2,
    vd - 1.8,
    hh - 5,
    vw - 0.7,
    "#4d3826",
  );
  const count = fx.count === "Double" ? 2 : 1;
  const rows = fx.front === "Slab" ? 3 : 2;
  for (let i = 0; i < 2; i++)
    for (let j = 0; j < rows; j++) {
      const z = ((i + 0.5) * vw) / 2,
        y = y0 + (hh * (j + 0.5)) / rows,
        a = hh / rows - 0.22,
        b = vw / 2 - 0.43;
      box(X + 1.15, y, z, 1.45, a, b, drawer, 0.12);
      if (fluted)
        for (let k = 0; k < Math.floor(b / 0.64); k++)
          box(
            X + 0.4,
            y,
            z - b / 2 + 0.44 + k * 0.64,
            0.29,
            a - 0.12,
            0.54,
            wood,
            0.14,
          );
      if (fx.front === "Shaker") {
        for (let s of [-1, 1]) {
          box(X + 0.3, y, z + s * (b / 2 - 1), 0.4, a, 2, wood, 0.05);
          box(X + 0.3, y + s * (a / 2 - 1), z, 0.4, 2, b - 4, wood, 0.05);
        }
      }
      if (fx.hardware === "Knobs") {
        cyl(X - 0.02, y + 1.2, z, 0.32, 1, metal).rotation.z = pi / 2;
        ball(X - 0.7, y + 1.2, z, 0.54, 0.69, 0.69, metal);
      } else if (fx.hardware === "Bar pulls") {
        box(X - 0.35, y + 2, z, 0.65, 0.48, 8, metal, 0.17);
        for (let s of [-3, 3]) box(X, y + 2, z + s, 0.85, 0.35, 0.42, metal);
      }
    }
  box(w - 0.75, y0 + hh / 2, vw / 2, 1.5, hh, vw - 0.6, wood);
  box(X + vd / 2 + 0.5, y0 + hh / 2, vw - 0.5, vd - 1, hh, 0.5, wood);
  tag = "top";
  box(w - 0.48, vh + 2, vw / 2, 1, 4, vw, stone, 0.1);
  const counter = new T.Shape();
  counter.moveTo(0, 0);
  counter.lineTo(vd, 0);
  counter.lineTo(vd, vw);
  counter.lineTo(0, vw);
  counter.closePath();
  function rounded(path, x, y, a, b, r) {
    let L = x - a / 2,
      R = x + a / 2,
      B = y - b / 2,
      U = y + b / 2;
    path.moveTo(L + r, B);
    path.lineTo(R - r, B);
    path.quadraticCurveTo(R, B, R, B + r);
    path.lineTo(R, U - r);
    path.quadraticCurveTo(R, U, R - r, U);
    path.lineTo(L + r, U);
    path.quadraticCurveTo(L, U, L, U - r);
    path.lineTo(L, B + r);
    path.quadraticCurveTo(L, B, L + r, B);
  }
  for (let i = 0; i < count; i++) {
    let z = (vw * (i + 0.5)) / count,
      x = X + vd * 0.44,
      a = Math.min(vd * 0.56, 12),
      b = Math.min(vw / count - 4, 17);
    const hole = new T.Path();
    if (fx.sink === "Oval")
      hole.absellipse(vd * 0.44, z, a / 2, b / 2, 0, 2 * pi, true);
    else rounded(hole, vd * 0.44, z, a, b, 1.6);
    counter.holes.push(hole);
    tag = "sink";
    if (fx.sink === "Vessel") {
      const basin = new T.LatheGeometry(
        [
          [0, 0],
          [4, 0],
          [6, 1],
          [7, 3.8],
          [7, 4.5],
          [6.6, 4.5],
          [6.4, 3.8],
          [5, 1.6],
          [3, 0.7],
          [0, 0.55],
        ].map((p) => new T.Vector2(...p)),
        64,
      );
      mesh(basin, ceramic, x, vh, z).scale.z = 1.22;
    }
    box(x, vh - 5, z, a + 1, 1, b + 1, ceramic, 0.3);
    for (let v of [-1, 1]) {
      box(x + (v * a) / 2, vh - 2.8, z, 0.55, 4.3, b + 0.5, ceramic, 0.24);
      box(x, vh - 2.8, z + (v * b) / 2, a + 0.4, 4.3, 0.55, ceramic, 0.24);
    }
    cyl(x, vh + (fx.sink === "Vessel" ? 0.6 : -4.45), z, 0.94, 0.2, metal);
    tag = "metal";
    let tx = w - 3,
      ty = vh + (fx.sink === "Vessel" ? 4 : 0);
    cyl(tx, vh + 0.2, z, 1.1, 0.42, metal);
    cyl(tx, (vh + ty) / 2 + 2, z, 0.81, ty - vh + 4, metal);
    if (fx.tap === "Curved")
      pipe(
        [
          [tx, ty + 3, z],
          [tx, ty + 7, z],
          [tx - 1, ty + 8.6, z],
          [tx - 3, ty + 9, z],
          [tx - 5, ty + 8.5, z],
          [tx - 6, ty + 6.5, z],
        ],
        0.48,
        metal,
      );
    else {
      box(tx, ty + 5, z, 1.4, 5, 1.35, metal, 0.15);
      box(tx - 3, ty + 7, z, 7, 1, 1.35, metal, 0.14);
    }
    cyl(tx, ty + 3, z + 1, 0.65, 1.25, metal).rotation.x = pi / 2;
    box(tx - 0.6, ty + 4, z + 1.7, 0.42, 3, 0.4, metal, 0.13).rotation.z = 0.5;
  }
  tag = "top";
  const slab = new T.ExtrudeGeometry(counter, {
    depth: 1.45,
    bevelEnabled: false,
  });
  for (let i = 0; i < slab.attributes.uv.array.length; i++)
    slab.attributes.uv.array[i] /= 42;
  mesh(slab, stone, X, vh, 0).rotation.x = pi / 2;
  parent = right;
  tag = "mirror";
  const mirrors = [];
  let nm = fx.mirror === "Full width" ? 1 : count;
  for (let i = 0; i < nm; i++) {
    const z = (vw * (i + 0.5)) / nm,
      r =
        fx.mirror === "Full width"
          ? vw / 2 - (fx.light === "Light bar" ? 2 : 6)
          : Math.min(12, vw / nm / 2 - 3.5);
    for (let t of [0, fx.mirror === "Full width" ? 1.55 : 0.58]) {
      let sh = new T.Shape(),
        R = r - t,
        H = 33 - t * 2;
      if (fx.mirror === "Round") sh.absarc(0, 0, R, 0, pi * 2);
      else if (fx.mirror === "Arched") {
        sh.moveTo(-R, -H / 2);
        sh.lineTo(R, -H / 2);
        sh.lineTo(R, H / 2 - R);
        sh.absarc(0, H / 2 - R, R, 0, pi);
        sh.closePath();
      } else rounded(sh, 0, 0, R * 2, H, 1);
      if (t) {
        sh.curves.forEach((c) => {
          for (let k of ["v0", "v1", "v2"]) if (c[k]) c[k].x += z;
          if (c.aX != null) c.aX += z;
        });
        mirrors.push(sh);
      } else
        mesh(
          new T.ExtrudeGeometry(sh, { depth: 1, bevelEnabled: false }),
          fx.mirror === "Full width" ? wood : metal,
          w - 0.15,
          vh + 25,
          z,
        ).rotation.y = -pi / 2;
    }
  }
  const mirror = new Reflector(new T.ShapeGeometry(mirrors), {
    textureWidth: 1024,
    textureHeight: 1024,
    multisample: 0,
    color: 0x888984,
  });
  mirror.position.set(w - 1.2, vh + 25, 0);
  mirror.rotation.y = -pi / 2;
  parent.add(mirror);
  mirror.userData.tag = "mirror";
  tag = "light";
  const glow = basic("#fffbea");
  if (fx.light !== "Light bar") {
    for (let j = 0; j <= nm; j++) {
      let z = 3 + ((vw - 6) * j) / nm;
      cyl(w - 0.55, vh + 27, z, 1.85, 0.95, metal).rotation.z = pi / 2;
      box(w - 2.4, vh + 27, z, 4, 0.55, 0.6, metal);
      cyl(w - 4, vh + 28.2, z, 0.86, 2, metal);
      if (fx.light === "Sconce") {
        cyl(w - 4, vh + 32, z, 1.8, 6.4, glow);
        cyl(w - 4, vh + 28.9, z, 1.84, 0.24, metal);
      } else ball(w - 4, vh + 31, z, 2.5, 2.5, 2.5, glow);
      const light = new T.PointLight(0xffdc9e, 92, 26, 1.7);
      light.position.set(w - 5, vh + 31, z);
      parent.add(light);
    }
  } else {
    box(w - 1, vh + 44, vw / 2, 2, 2, vw * 0.75, metal);
    box(w - 2.2, vh + 44, vw / 2, 0.6, 1.6, vw * 0.73, glow);
  }
  parent = root;
  tag = "";
  bottle(
    w - 6,
    vh,
    vw / 2 + (count === 1 ? 14 : 0),
    1.35,
    5.6,
    "#75432a",
    true,
  );
  // Ceramic pot with branches
  function plant(x, y, z, s) {
    let g = group(parent),
      old = parent;
    parent = g;
    g.position.set(x, y, z);
    g.scale.setScalar(s);
    cyl(0, 2.6, 0, 2.25, 5.2, "#c7bca6", 3);
    cyl(0, 5.22, 0, 2.72, 0.1, dark);
    for (let j = 0; j < 11; j++) {
      let a = j * 2.4,
        dx = Math.sin(a) * (4 + (j % 3)),
        dz = Math.cos(a) * (4 + (j % 3)),
        Y = 12 + 4 * Math.sin(j * 5);
      pipe(
        [
          [0, 4, 0],
          [dx * 0.4, Y * 0.67, dz * 0.4],
          [dx, Y, dz],
        ],
        0.065,
        "#55562a",
      );
      for (let k = 0; k < 6; k++) {
        let t = 0.38 + k / 9,
          u = a + (k % 2 ? 1 : -1) * 0.96;
        let m = ball(
          dx * t + Math.sin(u),
          5 + t * (Y - 5),
          dz * t + Math.cos(u),
          0.74,
          0.15,
          1.75,
          ["#52683b", "#384e2a", "#7e8b46", "#415f35"][(j + k) % 4],
        );
        m.rotation.order = "YXZ";
        m.rotation.y = u;
        m.rotation.x = -0.62 + 0.36 * Math.sin(k * j);
      }
    }
    parent = old;
  }
  plant(w - 8, vh, 5, 0.84);
  parent = back;
  tag = "metal";
  if (start - sd > 15) {
    const gap = (start - sd - 3) / 2;
    for (let side of [-1, 1]) {
      const x = sd + gap * (side === -1 ? 0.55 : 1.55);
      cyl(x, 58, 0.6, 1, 0.95, metal).rotation.x = pi / 2;
      pipe(
        [
          [x, 58, 0.6],
          [x, 58, 2.35],
          [x, 58.9, 2.65],
        ],
        0.28,
        metal,
      );
      const fabric = std(side === 1 ? "#b59271" : "#bfa386", {
        side: T.DoubleSide,
        roughness: 1,
      });
      const geo = new T.PlaneGeometry(1, 1, 60, 48);
      const pts = geo.attributes.position;
      for (let i = 0; i < pts.count; i++) {
        const u = pts.getX(i) * 2,
          v = 0.5 - pts.getY(i);
        const fold = 7 * u + side * 0.5 + Math.sin(v * 3 + u) * 0.38;
        const width =
          Math.min(4.2, gap * 0.48) * (0.15 + 0.85 * Math.pow(v, 0.66));
        pts.setXYZ(
          i,
          x + width * u + 0.32 * Math.sin(4 * v + side),
          58.28 -
            v * (27 - 4 * Math.abs(u) + 1.1 * Math.cos(fold)) -
            0.8 * u * u,
          2.45 +
            v * 0.4 +
            Math.sin(fold) * (0.24 + v * 0.76) +
            0.25 * Math.cos(2 * fold),
        );
      }
      geo.computeVertexNormals();
      mesh(geo, fabric, 0, 0, 0);
    }
  } else if (start > sd + 4) {
    const hook = (sd + start) / 2;
    cyl(hook, 54, 1.55, 0.38, 3, metal).rotation.x = pi / 2;
    box(hook, 54, 3, Math.min(16, start - sd - 2), 0.65, 0.65, metal, 0.16);
    const tw = Math.min(11, start - sd - 3);
    for (let j = 0; j < 2; j++) {
      box(hook, 43, 3 + j * 0.64, tw, 22 - j * 2, 1.12, "#ded2bb", 0.45);
      for (let e of [0, 1])
        box(
          hook,
          34 + j + e * 0.6,
          3.59 + j * 0.64,
          tw - 0.4,
          0.26,
          0.09,
          "#a3947a",
        );
    }
  }
  parent = root;
  tag = "floor";
  box(mid, 0.09, 3, 11, 0.18, 3.7, "#8b806f", 0.08);
  for (let i = -9; i <= 9; i++)
    box(mid + i * 0.51, 0.2, 3, 0.22, 0.08, 2.9, "#463e37");
  const keyLight = new T.DirectionalLight(0xfff2db, 1.18);
  keyLight.position.set(w * 0.24, h * 1.45, -l * 0.18);
  keyLight.target.position.set(w * 0.55, 0, l * 0.38);
  keyLight.castShadow = true;
  Object.assign(keyLight.shadow.camera, {
    left: -112,
    right: 112,
    top: 110,
    bottom: -110,
    near: 0.5,
    far: 420,
  });
  keyLight.shadow.mapSize.set(2048, 2048);
  keyLight.shadow.bias = -0.00024;
  keyLight.shadow.normalBias = 0.045;
  keyLight.shadow.radius = 5;
  root.add(
    keyLight,
    keyLight.target,
    new T.HemisphereLight(0xfff0de, 0xffe4c8, 1.01),
  );
  const sun = new T.PointLight(0xfff8eb, 620, 130, 1.85);
  sun.position.set(mid, sill + wh * 0.6, 7);
  root.add(sun);
  const fill = new T.PointLight(0xffead1, 595, 148, 1.78);
  fill.position.set(w * 0.5, h * 0.85, l * 0.65);
  root.add(fill);
  function cut(pos, mode, open) {
    const iso = mode === "Dollhouse" || mode === "Overhead",
      entry = mode === "Entry";
    doorG.rotation.y = open ? (near ? -1 : 1) * pi * 0.47 : 0;
    front.visible = pos.z < l;
    back.visible = pos.z > 0;
    right.visible = pos.x < w;
    left.visible = pos.x > 0;
    closet.visible = true;
    partition.visible = true;

    ceiling.visible = pos.y < h && !iso;
  }
  return { root, cut };
}
export function viewer(host, onSelect) {
  const scene = new T.Scene(),
    cam = new T.PerspectiveCamera(55, 1, 0.8, 1200);
  const renderer = new T.WebGLRenderer({
      antialias: true,
      preserveDrawingBuffer: true,
    }),
    canvas = renderer.domElement;
  renderer.setPixelRatio(Math.min(2, Math.max(1.35, devicePixelRatio)));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  renderer.setClearColor(0xf1f0eb, 1);
  host.appendChild(canvas);
  const pm = new T.PMREMGenerator(renderer),
    env = new RoomEnvironment(),
    map = pm.fromScene(env, 0.04);
  scene.environment = map.texture;
  scene.environmentIntensity = 0.4;
  env.dispose();
  pm.dispose();
  const composer = new EffectComposer(renderer);
  const ao = new N8AOPass(scene, cam, 700, 700);
  ao.configuration.aoRadius = 10;
  ao.configuration.intensity = 3.6;
  ao.configuration.distanceFalloff = 1;
  ao.configuration.aoSamples = 16;
  ao.configuration.denoiseSamples = 8;
  ao.configuration.denoiseRadius = 7;
  ao.configuration.color = new T.Color("#301d10");
  composer.addPass(ao);
  const orbit = new OrbitControls(cam, canvas);
  orbit.maxPolarAngle = pi * 0.52;
  orbit.minDistance = 6;
  orbit.maxDistance = 520;
  orbit.zoomSpeed = 0.78;
  orbit.rotateSpeed = 0.5;
  let model,
    mode = "Entry",
    open = false,
    d,
    frame,
    requestId = 0,
    disposed = false,
    high = true,
    timer;
  function render() {
    frame = 0;
    if (!model || disposed) return;
    model.cut(cam.position, mode, open);
    if (high) composer.render();
    else renderer.render(scene, cam);
  }
  function draw() {
    if (!frame) frame = requestAnimationFrame(render);
  }
  function home(view = mode) {
    mode = view;
    if (!d) return;
    let { w, l, h, sw, sd, vw, vd } = d;
    let extra = Math.min(1, cam.aspect);
    const [p, t, fov] = {
      Entry: [
        [(sd + w - vd) / 2, 55, Math.max(vw, sw) + 17],
        [(sd + w - vd) / 2, 31, 4],
        81,
      ],
      Shower: [[w - 14, 50, sw * 0.61], [11, 36, sw * 0.48], 84],
      Vanity: [[sd + 2, 50, vw * 0.55], [w - 1, 35, vw * 0.5], 86],
      Dollhouse: [
        [w * 0.08, h * 2.6, l * 1.9],
        [w * 0.5, h * 0.41, l * 0.45],
        47,
      ],
      Overhead: [[w / 2, 295, l / 2 + 0.01], [w / 2, 0, l / 2], 26],
      Doors: [[sd + 5, 49, 17], [w - d.cd - 15, 40, l - 9], 87],
      Doorway: [[d.jamb + d.door / 2, 61, l - 1], [w * 0.5, 44, 10], 76],
    }[mode];
    cam.zoom = 1;
    cam.fov = (2 * Math.atan(Math.tan((fov * pi) / 360) / extra) * 180) / pi;
    cam.position.set(...p);
    cam.updateProjectionMatrix();
    orbit.target.set(...t);
    if (!["Dollhouse", "Overhead"].includes(mode))
      orbit.target.lerp(cam.position, 0.71);
    orbit.update();
    draw();
  }
  const resize = () => {
    let w = host.clientWidth,
      h = host.clientHeight;
    if (!w || !h) return;
    cam.aspect = w / h;
    renderer.setSize(w, h);
    composer.setSize(w, h);
    cam.updateProjectionMatrix();
    if (d) home();
  };
  resize();
  let observer = new ResizeObserver(resize);
  observer.observe(host);
  orbit.addEventListener("change", draw);
  orbit.addEventListener("start", () => {
    clearTimeout(timer);
    high = false;
  });
  orbit.addEventListener("end", () => {
    clearTimeout(timer);
    timer = setTimeout(() => {
      high = true;
      draw();
    }, 95);
  });
  let down;
  canvas.onpointerdown = (e) => (down = [e.clientX, e.clientY]);
  canvas.addEventListener("click", (e) => {
    if (
      !down ||
      Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 4 ||
      !model
    )
      return;
    const r = canvas.getBoundingClientRect(),
      ray = new T.Raycaster();
    ray.setFromCamera(
      {
        x: (2 * (e.clientX - r.left)) / r.width - 1,
        y: 1 - (2 * (e.clientY - r.top)) / r.height,
      },
      cam,
    );
    let list = [];
    model.root.traverseVisible((m) => {
      if (m.isMesh) list.push(m);
    });
    const hit = ray
      .intersectObjects(list, false)
      .find(
        (a) => a.object.userData.tag && a.object.userData.tag !== "glazing",
      );
    if (hit) onSelect(hit.object.userData.tag);
  });
  function clean() {
    if (!model) return;
    scene.remove(model.root);
    const mat = new Set();
    model.root.traverse((m) => {
      if (m.isReflector) m.dispose();
      m.geometry?.dispose();
      if (m.material) mat.add(m.material);
      m.shadow?.dispose();
    });
    mat.forEach((m) => {
      m.map?.dispose();
      m.dispose();
    });
  }
  return {
    home,
    door(v) {
      open = v;
      draw();
    },
    zoom(k) {
      cam.zoom = T.MathUtils.clamp(cam.zoom / k, 0.6, 3);
      cam.updateProjectionMatrix();
      draw();
    },
    capture() {
      render();
      return canvas.toDataURL("image/png");
    },
    async update(dim, c) {
      let id = ++requestId;
      await Promise.all(
        [...Object.values(c.finishes), oakFinish, curbFinish]
          .filter((f) => key(f))
          .map((f) =>
            loadImg(key(f))
              .decode()
              .catch(() => {}),
          ),
      );
      if (id !== requestId || disposed) return;
      clean();
      model = build(scene, dim, c);
      if (!d || d !== dim) {
        d = dim;
        home();
      }
      draw();
    },
    destroy() {
      disposed = true;
      cancelAnimationFrame(frame);
      clearTimeout(timer);
      observer.disconnect();
      orbit.dispose();
      clean();
      ao.dispose?.();
      composer.dispose();
      map.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      canvas.remove();
    },
  };
}
