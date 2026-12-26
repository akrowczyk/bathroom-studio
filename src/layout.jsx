import React, { useState, useMemo } from "react";
import { ft, labels, showerGeometry } from "./model.mjs";
import { Swatch } from "./controls";
function faces(k, d, c) {
  const { w, l, sw, sd, vw, vd, cw, cd, wall, th } = d;
  if (k === "pan")
    return [["Shower floor", showerGeometry(d).panDepth, sw, []]];
  if (k === "walls")
    return [
      ["Plumbing wall", sd, th, []],
      ["Back wall", sw, th, []],
      ["Window end", sd, th, []],
    ];
  const cuts = [
    [0, 0, sd, sw + wall],
    [w - cd, vw, cd, l - vw - cw],
  ];
  if (!c.under) cuts.push([w - vd, 0, vd, vw]);
  if (!c.closet) cuts.push([w - cd, l - cw, cd, cw]);
  return [["Main floor", w, l, cuts]];
}
function faceData([name, w, h, cuts], f) {
  let full = 0,
    partial = 0,
    path = "",
    edge = "";
  let pitchX = f.x + f.joint,
    pitchY = f.y + f.joint;
  for (let j = 0; j * pitchY < h; j++) {
    let y = h - j * pitchY,
      top = Math.max(0, y - f.y);
    for (let i = j % 2 && f.offset ? -0.5 : 0; i * pitchX < w; i++) {
      let x = Math.max(0, i * pitchX),
        right = Math.min(w, i * pitchX + f.x);
      let area = (right - x) * (y - top);
      for (const [cx, cy, dx, dy] of cuts) {
        area -=
          Math.max(0, Math.min(right, cx + dx) - Math.max(x, cx)) *
          Math.max(0, Math.min(y, cy + dy) - Math.max(top, cy));
      }
      if (area < 0.00001) continue;
      const cmd = "M" + x + " " + y + "V" + top + "H" + right + "V" + y + "Z";
      if (area >= f.x * f.y - 0.00001) {
        full++;
        path += cmd;
      } else {
        partial++;
        edge += cmd;
      }
    }
  }
  return {
    name,
    full,
    partial,
    path,
    edge,
    cuts,
    w,
    h,
    area: (w * h - cuts.reduce((n, [, , a, b]) => n + a * b, 0)) / 144,
  };
}
export function Layout({ d, c }) {
  const [k, set] = useState("floor"),
    f = c.finishes[k];
  const group = useMemo(
    () => faces(k, d, c).map((face) => faceData(face, f)),
    [k, d, c],
  );
  const W = group.reduce((a, b) => a + b.w, 0),
    H = group[0].h;
  return (
    <>
      <h2>Tile layout</h2>
      <div className="seg">
        {["floor", "walls", "pan"].map((x) => (
          <button
            key={x}
            className={x === k ? "on" : ""}
            onClick={() => set(x)}
          >
            {labels[x]}
          </button>
        ))}
      </div>
      <div className="tileHeader">
        <Swatch f={f} />
        <div>
          <b>{f.name}</b>
          <small>
            {f.x} × {f.y}″ &nbsp; · &nbsp; {f.joint}″ joint &nbsp; · &nbsp;{" "}
            {f.offset ? "Half offset" : "Stacked"}
          </small>
        </div>
      </div>
      <div className="courses" style={{ maxWidth: (W / H) * 45 + "vh" }}>
        {group.map(({ name, w, h, area, path, edge, full, partial, cuts }) => (
          <div key={name} style={{ flex: w }}>
            <b>{name}</b>
            <small>
              {w} × {h}″ · {ft(area)} ft²
            </small>
            <svg viewBox={"0 0 " + w + " " + h}>
              <rect width={w} height={h} fill="#fff" />
              <path
                d={path}
                fill="#c3dace"
                stroke="#4f7a68"
                strokeWidth={Math.min(0.095, f.x * 0.08)}
              />
              <path
                d={edge}
                fill="#efc595"
                stroke="#b46e30"
                strokeWidth={Math.min(0.095, f.x * 0.08)}
              />
              {cuts.map(([x, y, a, b], i) => (
                <rect key={i} x={x} y={y} width={a} height={b} fill="#ededea" />
              ))}
            </svg>
            <small>
              {full} full · {partial} cut
            </small>
          </div>
        ))}
      </div>
      <p>
        Green indicates whole tiles. Amber indicates positions that require
        cuts. Courses start at the lower left of each face. Floor diagrams face
        the window. Change tile size, rotation, joint width or offset in
        Finishes.
      </p>
      <p>
        Counts assume one piece per position before reusing offcuts. Small
        penetrations and trim are excluded. For sheet mosaics, the grid shows
        individual faces. Review edge cuts with your installer before ordering.
      </p>
    </>
  );
}
