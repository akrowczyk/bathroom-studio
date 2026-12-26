export const dims = {
  w: 107,
  l: 100,
  h: 96,
  sw: 58.75,
  sd: 35.5,
  curbW: 4,
  curbH: 3.5,
  th: 96,
  wall: 4.5,
  glass: 78,
  leaf: 28,
  vw: 60,
  vd: 22.5,
  vh: 35,
  cw: 37,
  cd: 25,
  door: 30,
  jamb: 44,
  win: 25,
  start: 55,
  sill: 32,
  wh: 48,
};
export const fields = {
  "Room shell": {
    w: "Shower to vanity wall",
    l: "Entry to window wall",
    h: "Ceiling height",
  },
  "Walk-in shower": {
    sw: "Inside length",
    sd: "Depth incl. curb",
    curbW: "Curb width",
    curbH: "Curb height",
    th: "Tile height",
    wall: "Plumbing wall",
    glass: "Glass height",
    leaf: "Door width",
  },
  "Vanity & linen closet": {
    vw: "Vanity width",
    vd: "Counter depth",
    vh: "Counter height",
    cw: "Closet width",
    cd: "Closet depth",
  },
  "Entry & window": {
    door: "Door width",
    jamb: "Left jamb from WC wall",
    win: "Window width",
    start: "Window from WC wall",
    sill: "Sill height",
    wh: "Window height",
  },
};
export function showerGeometry(d) {
  return {
    panDepth: d.sd - d.curbW,
    glassX: d.sd - d.curbW / 2,
    glassTop: d.curbH + d.glass,
  };
}
export function problem(d) {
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
  if (
    Object.keys(dims).some(
      (k) => !Number.isFinite(d[k]) || d[k] <= 0 || d[k] > 240,
    )
  )
    return "Enter positive dimensions up to 240 inches.";
  const { panDepth, glassTop } = showerGeometry(d);
  if (panDepth < 19 || d.curbH >= th)
    return "Keep at least 19″ of pan depth in the model and the curb below the tile height.";
  if (glassTop > h)
    return "The curb and glass together exceed the ceiling height.";
  if (th > h || wh + sill > h || vh + 44 > h || h < 80)
    return "Check heights against the ceiling. Allow 44″ over the vanity and at least 80″ for doors.";
  if (
    sw < 34 ||
    sd < 23 ||
    vw < 38 ||
    vd < 16 ||
    vh < 24 ||
    cw < 20 ||
    cd < 10 ||
    win < 8 ||
    door < 16 ||
    leaf < 12 ||
    glass < 54
  )
    return "A fixture is too small for this model. Check dimensions.";
  if (jamb < sd || jamb + door > w - cd)
    return "Fit the entry between the toilet bay and linen closet.";
  if (start < sd || start + win > w - vd)
    return "Fit the window between the shower and counter.";
  if (sw + wall + 27 > l || vw + cw >= l)
    return "Leave 27″ for the toilet and some wall between closet and vanity.";
  if (leaf >= sw - 2 || leaf > w - vd - sd)
    return "Reduce the shower door width to fit the opening and aisle.";
  return "";
}
export const labels = {
  floor: "Main floor",
  walls: "Shower walls",
  pan: "Shower floor",
  wood: "Vanity",
  top: "Countertop",
  metal: "Fixtures & hardware",
  paint: "Wall paint",
};
export const tileKeys = ["floor", "walls", "pan"];
export const oakFinish = {
  name: "Existing oak",
  color: "#b37239",
  texture: "oak",
};
export const catalog = {
  tile: [
    ["Sand limestone", "#e0d5c4", "stone"],
    ["Sage gloss", "#8da398", "clay"],
    ["Ivory porcelain", "#eeeae0", "clay"],
    ["Carrara marble", "#f8f6f3", "marble"],
    ["Silver stone", "#b4b4af", "stone"],
    ["Travertine", "#d2b999", "travertine"],
    ["Deep eucalyptus", "#416057", "clay"],
    ["Chalk terrazzo", "#e9e2d6", "terrazzo"],
    ["Charcoal slate", "#4d5153", "stone"],
    ["Dusk blue", "#557184", "clay"],
    ["Blush clay", "#bc8672", "clay"],
    ["Almond", "#dbcaaf", "clay"],
    ["Toasted limestone", "#ab8868", "stone"],
    ["Cream limestone", "#e4ceb2", "stone"],
    ["Sand beige", "#cfb89e", "stone"],
  ],
  wood: [
    ["Natural oak", "#c79766", "oak"],
    ["Walnut", "#815336", "oak"],
    ["White oak", "#dbc4a5", "oak"],
    ["Espresso", "#513b31", "oak"],
    ["Dove white", "#efede7"],
    ["Forest", "#394e43"],
    ["Ink", "#2a323b"],
    ["Grey sage", "#a1ab9a"],
    ["Dark walnut", "#714327", "oak"],
    [oakFinish.name, oakFinish.color, oakFinish.texture],
  ],
  top: [
    ["Calacatta quartz", "#fffaf2", "marble"],
    ["Polar white", "#fcfcf8"],
    ["Soapstone", "#525754", "marble"],
    ["Warm travertine", "#dbc2a7", "travertine"],
    ["Cloud terrazzo", "#ede9e2", "terrazzo"],
    ["Concrete", "#adaca9", "stone"],
    ["Mushroom quartz", "#b7a48f", "stone"],
  ],
  metal: [
    ["Brushed brass", "#d7a65c", "metal"],
    ["Polished chrome", "#e4e9ed", "metal"],
    ["Matte black", "#393938", "metal"],
    ["Brushed nickel", "#c5bfb4", "metal"],
    ["Bronze", "#886041", "metal"],
  ],
  paint: [
    ["Soft linen", "#efeae0"],
    ["Cotton white", "#faf9f5"],
    ["Morning fog", "#d5d5d1"],
    ["Muted olive", "#acaf99"],
    ["Sea salt", "#c0d1c9"],
    ["Dusty rose", "#e4c8b9"],
    ["Slate blue", "#6a7b84"],
    ["Sandstone", "#c9b9a5"],
    ["Warm parchment", "#e3cfb1"],
  ],
};
export const choices = (k) => catalog[tileKeys.includes(k) ? "tile" : k];
export function pick(k, i) {
  let [name, color, texture] = choices(k)[i];
  return { name, color, texture, img: null };
}
export function design(name, ids) {
  let finishes = Object.fromEntries(
    Object.keys(labels).map((k, i) => [k, pick(k, ids[i])]),
  );
  for (let [i, k] of tileKeys.entries())
    Object.assign(finishes[k], {
      x: [24, 3, 2][i],
      y: [12, 12, 2][i],
      joint: 0.125,
      grout: ["#b7aea1", "#deded5", "#b4b2aa"][i],
      offset: false,
      waste: [10, 12, 15][i],
      box: [16, 10, 10][i],
      price: 0,
    });
  if (name === "Coastal Mist") {
    Object.assign(finishes.walls, { x: 8, y: 3, offset: true });
    Object.assign(finishes.floor, { x: 18, y: 18 });
  }
  if (name === "Walnut & Stone") {
    Object.assign(finishes.walls, { x: 24, y: 12 });
    Object.assign(finishes.floor, { offset: true });
  }
  return {
    name,
    finishes,
    fx: {
      cabinet: "Floating",
      front: "Fluted",
      hardware: "No handles",
      sink: "Rectangular",
      count: "Double",
      mirror: "Arched",
      tap: "Curved",
      shower: "Rain + hand spray",
      glazing: "Clear",
      hinge: "Toilet side",
      wc: "Floor mounted",
      light: "Globe",
      shelf: true,
    },
    under: true,
    closet: false,
    price: {},
    notes: {},
    status: {},
  };
}
function walnutDesign(light) {
  const c = design(light ? "Walnut & Sand" : "Walnut & Honey", [
    light ? 14 : 12,
    13,
    0,
    8,
    6,
    2,
    8,
  ]);
  Object.assign(c.fx, {
    cabinet: "Freestanding",
    front: "Slab",
    mirror: "Full width",
    light: "Sconce",
    glazing: "Frosted",
  });
  Object.assign(c.finishes.floor, {
    x: 12,
    y: 24,
    offset: true,
    grout: light ? "#d9c6af" : "#c8ad90",
  });
  Object.assign(c.finishes.walls, { x: 24, y: 12, grout: "#ddcbb5" });
  c.finishes.pan.grout = "#cab69e";
  return c;
}
// Upgrade legacy local projects and exported backups exactly once.
export function migrate(p) {
  if (!p?.dims || !Array.isArray(p.designs)) return p;
  // Only replace the inferred thickness from the original sketch. Preserve
  // measurements entered by the user, including later edits back to 8.25.
  if (p.modelVersion == null) {
    p = {
      ...p,
      modelVersion: 2,
      dims: p.dims.wall === 8.25 ? { ...p.dims, wall: dims.wall } : p.dims,
    };
  }
  if (p.dims.curbH !== undefined) return p;
  const d = p.dims;
  const curbH = Math.min(dims.curbH, d.th / 2);
  return {
    ...p,
    dims: {
      ...d,
      curbH,
      curbW: dims.curbW,
      glass: Math.min(d.glass, d.h - curbH),
    },
    active: 0,
    designs: [
      walnutDesign(false),
      walnutDesign(true),
      ...p.designs.map((c) => ({
        ...c,
        fx: { hardware: "Bar pulls", ...c.fx },
      })),
    ],
  };
}
export const initial = {
  modelVersion: 2,
  title: "Primary Bathroom",
  dims,
  active: 0,
  designs: [
    walnutDesign(false),
    walnutDesign(true),
    design("Warm Minimal", [0, 1, 2, 0, 0, 0, 0]),
    design("Coastal Mist", [4, 9, 3, 2, 1, 3, 1]),
    design("Walnut & Stone", [5, 3, 8, 1, 2, 2, 2]),
  ],
  tasks: [
    "Check the room diagonals, aisle and partition thicknesses",
    "Measure the window, door swings and plumbing centers",
    "Confirm shower drain, threshold and waterproofing with installer",
    "Compare tile and grout samples in daylight",
    "Confirm vanity fit and countertop template",
    "Verify finished opening before ordering glass",
  ].map((title) => ({ title, done: false })),
  budget: 0,
  extras: [],
  notes: "",
};
export function areas(d, c) {
  const { l, w, sw, sd, wall, cw, cd, vw, vd, th, glass } = d;
  const footprint = (sw * sd) / 144,
    pan = (sw * showerGeometry(d).panDepth) / 144,
    curb = (sw * (d.curbW + 2 * d.curbH)) / 144,
    top = (vw * vd) / 144,
    room = (l * w) / 144,
    partition = (wall * sd) / 144,
    linen = (cw * cd) / 144,
    divider = ((l - vw - cw) * cd) / 144;
  return {
    room,
    floor:
      room -
      footprint -
      partition -
      divider -
      (c.closet ? 0 : linen) -
      (c.under ? 0 : top),
    pan,
    footprint,
    curb,
    top,
    walls: ((sw + 2 * sd) * th) / 144,
    glass: (sw * glass) / 144,
    partition,
    linen,
    divider,
  };
}
export const ft = (n) => Math.round((n + Number.EPSILON) * 100) / 100;
export const usd = (n) =>
  n.toLocaleString("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 2,
  });
export function estimate(d, c, extras = []) {
  const a = areas(d, c);
  const tiles = tileKeys.map((k) => {
    let f = c.finishes[k],
      need = a[k] * (1 + f.waste / 100),
      boxes = Math.ceil(need / f.box - 1e-10),
      qty = boxes * f.box;
    return {
      key: k,
      title: labels[k],
      name: f.name,
      price: f.price,
      area: a[k],
      need,
      boxes,
      qty,
      unit: "ft²",
      pieces: Math.ceil((need * 144) / (f.x * f.y) - 1e-10),
    };
  });
  const { fx, finishes: f } = c,
    n = fx.count === "Double" ? 2 : 1;
  let rows = [
    ...tiles,
    ...[
      [
        "curb",
        "Shower curb",
        "Light stone · " + d.curbH + "″ high × " + d.curbW + "″ wide",
        a.curb,
        "ft²",
      ],
      ["top", "Countertop", f.top.name, a.top, "ft²"],
      [
        "wood",
        "Vanity",
        [fx.cabinet, f.wood.name, fx.front, fx.hardware].join(" · "),
      ],
      ["basin", "Sink", fx.sink, n],
      ["tap", "Faucet", fx.tap + " · " + f.metal.name, n],
      ["shower", "Shower set", fx.shower + " · " + f.metal.name],
      ["glass", "Glass enclosure", fx.glazing + " · " + ft(a.glass) + " ft²"],
      ["mirror", "Mirror", fx.mirror, fx.mirror === "Full width" ? 1 : n],
      [
        "light",
        "Vanity light",
        fx.light,
        fx.light === "Light bar" ? 1 : fx.mirror === "Full width" ? 2 : n + 1,
      ],
      ["wc", "Toilet", fx.wc],
      ["paint", "Wall paint", f.paint.name, 1, "lot"],
    ].map(([key, title, name, qty = 1, unit = "ea"]) => ({
      key,
      title,
      name,
      qty,
      unit,
      price: c.price[key] || 0,
    })),
    ...extras,
  ];
  return rows.map((r) => ({ ...r, cost: r.qty * r.price }));
}
