import React, { useState } from "react";
import { ft, areas, showerGeometry } from "./model.mjs";
const ink = "#283d36",
  gray = "#6d7872";
const inch = (x) => ft(x) + "″";
const rect = (x, y, w, h, fill = ink, sw = 0, rx = 0) => (
  <rect
    x={x}
    y={y}
    width={w}
    height={h}
    fill={fill}
    stroke={ink}
    strokeWidth={sw}
    rx={rx}
  />
);
const line = (x, y, X, Y, sw = 0.18, stroke = gray, dash = "") => (
  <line
    x1={x}
    y1={y}
    x2={X}
    y2={Y}
    strokeWidth={sw}
    stroke={stroke}
    strokeDasharray={dash}
  />
);
const label = (x, y, str, size = 2.55, weight = 550, color = ink) => (
  <text
    x={x}
    y={y + size * 0.34}
    fontSize={size}
    textAnchor="middle"
    fontWeight={weight}
    fill={color}
  >
    {str}
  </text>
);
function dim(x, y, b, length, vertical = false, txt = inch(length)) {
  const h = b;
  return (
    <g
      transform={
        vertical
          ? "translate(" + x + " " + (y + length) + ") rotate(-90)"
          : "translate(" + x + " " + y + ")"
      }
    >
      {line(-1, h, length + 1, h)}
      {[0, length].map((a) => (
        <g key={a}>
          {line(a, 0, a, h + Math.sign(h) * 1.2)}
          {line(a - 0.7, h + 0.9, a + 0.7, h - 0.9, 0.38, ink)}
        </g>
      ))}
      {label(length / 2, h - 2.1, txt, 2.6, 600)}
    </g>
  );
}
export function Plan({ d, c, measure = false, print = false }) {
  const { l, w, sw, sd, wall, vw, vd, cw, cd, win, start, jamb, door, leaf } =
    d;
  const [pts, set] = useState([]),
    [tip, hover] = useState(null);
  const A = pts[0],
    B = pts[1] || tip;
  const { panDepth, glassX } = showerGeometry(d);
  const near = c.fx.hinge === "Toilet side",
    z = near ? sw : 0,
    sign = near ? -1 : 1;
  const id = print ? "pr" : "ui",
    wc = (l + sw + wall) / 2,
    n = c.fx.count === "Double" ? 2 : 1;
  const W = w + 40,
    H = l + 41;
  const scale = W <= 170 && H <= 148 ? 24 : W <= 250 && H <= 220 ? 36 : 48;
  function point(e) {
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(
      e.currentTarget.getScreenCTM().inverse(),
    );
    const snap = (v, list) =>
      list.find((a) => Math.abs(a - v) < 0.9) ?? Math.round(v * 4) / 4;
    return [
      snap(p.x, [
        0,
        w,
        sd,
        panDepth,
        glassX,
        w - vd,
        w - cd,
        start,
        start + win,
        jamb,
        jamb + door,
      ]),
      snap(p.y, [0, l, sw, sw + wall, vw, l - cw, z + sign * leaf]),
    ];
  }
  const f = c.finishes.floor;
  return (
    <svg
      className="drawing"
      viewBox={[-20, -20, W, H].join(" ")}
      style={
        print
          ? { width: W / scale + "in", height: H / scale + "in" }
          : { cursor: measure ? "crosshair" : "default" }
      }
      onClick={
        measure
          ? (e) => {
              let p = point(e);
              set(pts.length === 1 ? [A, p] : [p]);
              hover(null);
            }
          : undefined
      }
      onPointerMove={
        measure
          ? (e) => {
              if (pts.length === 1) hover(point(e));
            }
          : undefined
      }
      role="img"
      aria-label="Dimensioned bathroom plan with window at the top and entrance below"
    >
      <defs>
        <pattern
          id={id + "pan"}
          width="2"
          height="2"
          patternUnits="userSpaceOnUse"
        >
          <path d="M0 2V0H2" stroke="#689783" fill="none" strokeWidth=".13" />
        </pattern>
        <pattern
          id={id + "floor"}
          patternTransform={"translate(0 " + l + ") scale(1 -1)"}
          width={f.x + f.joint}
          height={2 * (f.y + f.joint)}
          patternUnits="userSpaceOnUse"
        >
          {[0, 1].map((i) => (
            <g key={i}>
              {line(
                0,
                i * (f.y + f.joint),
                f.x + f.joint,
                i * (f.y + f.joint),
                0.23,
                "#c6c4bd",
              )}
              {line(
                f.offset ? (i * (f.x + f.joint)) / 2 : 0,
                i * (f.y + f.joint),
                f.offset ? (i * (f.x + f.joint)) / 2 : 0,
                (i + 1) * (f.y + f.joint),
                0.23,
                "#c6c4bd",
              )}
            </g>
          ))}
        </pattern>
      </defs>
      {rect(0, 0, w, l, "#f8f7f3")}
      {rect(0, 0, w, l, "url(#" + id + "floor)")}
      {rect(-3, -3, 3, l + 6)}
      {rect(w, -3, 3, l + 6)}
      {rect(0, -3, start, 3)}
      {rect(start + win, -3, w - start - win, 3)}
      {rect(0, l, jamb, 3)}
      {rect(jamb + door, l, w - jamb - door, 3)}
      {rect(start, -3, win, 3, "#f4ffff", 0.3)}
      {line(start, -1.5, start + win, -1.5, 0.45)}
      {rect(0, sw, sd, wall)}
      {wall >= 3 &&
        label(
          sd / 2,
          sw + wall / 2,
          "Plumbing wall · " + inch(wall),
          Math.min(2.35, sd / 12),
          560,
          "white",
        )}
      {rect(w - cd, vw, cd, l - cw - vw)}
      {rect(0, 0, panDepth, sw, "#dfede6", 0.38)}
      {rect(0, 0, panDepth, sw, "url(#" + id + "pan)")}
      {rect(panDepth * 0.16, sw - 7, panDepth * 0.68, 2, "#fafffd", 0.37)}
      {line(sd / 2, sw, sd / 2, sw - 14, 0.6, ink)}
      <circle
        cx={sd / 2}
        cy={sw - 14}
        r={c.fx.shower === "Compact" ? 2.8 : 5}
        stroke={ink}
        strokeWidth=".42"
        fill="#f3fcf9"
      />
      {label(panDepth / 2, sw * 0.37, "Walk-in shower", 2.85, 650)}
      {label(
        panDepth / 2,
        sw * 0.37 + 4,
        inch(panDepth) + " × " + inch(sw),
        2.36,
      )}
      {rect(panDepth, 0, d.curbW, sw, "#edcfaa", 0.28)}
      {line(glassX, 0, glassX, sw, 0.68, "#619283")}
      {line(glassX, z, glassX + leaf, z, 0.6, ink)}
      <path
        d={`M${glassX + leaf} ${z} a${leaf} ${leaf} 0 0 ${near ? 0 : 1} ${-leaf} ${sign * leaf}`}
        fill="none"
        stroke={gray}
        strokeDasharray="1 1"
        strokeWidth=".3"
      />
      {line(jamb + door, l, jamb + door, l - door, 0.8, ink)}
      <path
        d={`M${jamb} ${l} a${door} ${door} 0 0 1 ${door} ${-door}`}
        fill="none"
        stroke={gray}
        strokeWidth=".35"
      />
      {rect(w - vd, 0, vd, vw, "#ebdfcf", 0.45)}
      {[...Array(n)].map((_, i) => (
        <g key={i}>
          {rect(
            w - vd * 0.56 - 6,
            (vw * (i + 0.5)) / n - 8,
            12,
            16,
            "#fff",
            0.45,
            c.fx.sink === "Rectangular" ? 1.6 : 7,
          )}
          {line(
            w - 2,
            (vw * (i + 0.5)) / n,
            w - 8,
            (vw * (i + 0.5)) / n,
            0.92,
            ink,
          )}
        </g>
      ))}
      {label(w - vd / 2, vw - 3, "Vanity", 2.5, 600)}
      {rect(w - cd, l - cw, cd, cw, "#f1eee6", 0.4)}
      {line(w - cd, l - cw + 3, w - cd + 7, l - cw / 2, 0.3)}
      {line(w - cd + 7, l - cw / 2, w - cd, l - 3, 0.3)}
      {label(w - cd / 2 + 2, l - cw / 2, "Linen")}
      <ellipse
        cx="16"
        cy={wc}
        rx="11"
        ry="7.5"
        fill="white"
        stroke={ink}
        strokeWidth=".45"
      />
      <ellipse
        cx="17"
        cy={wc}
        rx="8"
        ry="5.5"
        fill="none"
        stroke={gray}
        strokeWidth=".25"
      />
      {c.fx.wc === "Floor mounted" &&
        rect(0, wc - 8, 8, 16, "white", 0.48, 1.6)}
      {dim(0, -4, -10, w)}
      {dim(start, 0, -6, win)}
      {dim(0, 0, -8, sw, true)}
      {dim(0, sw + wall, -8, l - sw - wall, true)}
      {dim(-4, 0, -11, l, true)}
      {dim(w, 0, 9, vw, true)}
      {dim(w, l - cw, 9, cw, true)}
      {dim(0, l, 10, sd)}
      {dim(jamb, l, 10, door, false, inch(door) + " entry")}
      {dim(w - cd, l, 10, cd)}
      {dim(sd, sw * 0.22, 4, w - sd - vd, false, inch(w - sd - vd) + " aisle")}
      {dim(w - vd, n === 2 ? vw * 0.45 : 0, n === 2 ? 5 : 8, vd)}
      {line(1, l + 16, 25, l + 16, 0.45, ink)}
      {[1, 13, 25].map((x) => (
        <g key={x}>{line(x, l + 15, x, l + 17, 0.45, ink)}</g>
      ))}
      {label(31, l + 16, "2 ft", 2.45)}
      {label(
        w * 0.69,
        l + 16,
        print
          ? "1 : " + scale + "   /   Print at 100%"
          : "Dimensions in inches",
        2.5,
      )}
      {measure && A && (
        <g>
          <circle cx={A[0]} cy={A[1]} r="1" fill="#bd552d" />
          {B && (
            <>
              <rect
                x={Math.min(A[0], B[0])}
                y={Math.min(A[1], B[1])}
                width={Math.abs(A[0] - B[0])}
                height={Math.abs(A[1] - B[1])}
                fill="#c9542122"
                stroke="#bd552d"
                strokeWidth=".23"
                strokeDasharray="1 1"
              />
              {line(...A, ...B, 0.53, "#bd552d")}
              <circle cx={B[0]} cy={B[1]} r="1" fill="#bd552d" />
              <g
                transform={`translate(${Math.max(14, Math.min(w - 14, (A[0] + B[0]) / 2))},${Math.max(-8, (A[1] + B[1]) / 2 - 8)})`}
              >
                {rect(-30, -5, 60, 10, "#a44420", 0, 1)}
                {label(
                  0,
                  -1.8,
                  inch(Math.hypot(A[0] - B[0], A[1] - B[1])) +
                    " point to point",
                  2.4,
                  550,
                  "white",
                )}
                {label(
                  0,
                  1.8,
                  inch(Math.abs(A[0] - B[0])) +
                    " × " +
                    inch(Math.abs(A[1] - B[1])) +
                    " = " +
                    ft(Math.abs((A[0] - B[0]) * (A[1] - B[1])) / 144) +
                    " ft²",
                  2.4,
                  550,
                  "white",
                )}
              </g>
            </>
          )}
        </g>
      )}
    </svg>
  );
}
export function Sheet({ project, c }) {
  const d = project.dims,
    a = areas(d, c);
  return (
    <section id="sheet">
      <div className="eyebrow">FORMA / DESIGN STUDY &nbsp; • &nbsp; A01</div>
      <h1>
        {project.title} <span>Floor plan</span>
      </h1>
      <div className="row">
        {c.name}
        <span>
          {d.w}″ × {d.l}″ &nbsp; / &nbsp; {d.h}″ ceiling
        </span>
      </div>
      <div className="drawingBox">
        <Plan d={d} c={c} print />
      </div>
      <div className="sheetdata">
        {["Main floor", "Shower floor", "Shower walls", "Countertop"].map(
          (k, i) => (
            <div key={k}>
              {k}
              <b>{ft(a[["floor", "pan", "walls", "top"][i]])} ft²</b>
            </div>
          ),
        )}
      </div>
      <p>
        Net areas before waste. Main floor {c.under ? "includes" : "excludes"}{" "}
        the vanity footprint and {c.closet ? "includes" : "excludes"} the linen
        closet. Three walls tiled to {d.th}″. The {d.leaf}″ glass door sits on a{" "}
        {d.curbH}″ high × {d.curbW}″ wide stone curb (tan).
      </p>
      <p>
        Retain the oak entry and closet doors, casings and baseboards. Keep the
        linen closet and full-height plumbing wall. Verify the {inch(d.wall)}{" "}
        finished thickness, openings and clearances on site. Check the 2 ft
        scale bar before measuring.
      </p>
    </section>
  );
}
