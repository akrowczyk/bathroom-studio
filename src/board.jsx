import React from "react";
import { Swatch } from "./controls";
import { labels, areas, ft } from "./model.mjs";
export function Board({ image, p, c }) {
  const d = p.dims,
    a = areas(d, c),
    fx = c.fx;
  return (
    <article className="board">
      <div className="eyebrow">
        FORMA &nbsp; / &nbsp; {p.title} &nbsp; • &nbsp; MATERIAL STUDY
      </div>
      <h1>{c.name}</h1>
      <img src={image} alt={c.name + " rendering"} />
      <div className="legend">
        {Object.entries(labels).map(([k, n]) => {
          const f = c.finishes[k];
          return (
            <div key={k}>
              <Swatch f={f} />
              <span>
                <b>{n}</b>
                <small>
                  {f.name}
                  {f.x ? " · " + f.x + " × " + f.y + "″" : ""}
                </small>
              </span>
            </div>
          );
        })}
      </div>
      <div className="spec">
        <div>
          <b>Walk-in shower</b>
          <p>
            {d.sw}″ × {d.sd}″ with {d.th}″ tile height
            <br />
            {fx.glazing} glass · {d.leaf}″ door · {d.curbH}″ curb
            <br />
            {fx.shower} · {ft(a.walls)} ft² of wall tile
          </p>
        </div>
        <div>
          <b>{fx.count} vanity</b>
          <p>
            {d.vw}″ × {d.vd}″ · {fx.cabinet.toLowerCase()} cabinet
            <br />
            {fx.front} · {fx.hardware.toLowerCase()} · {fx.sink.toLowerCase()}{" "}
            {fx.count === "Double" ? "basins" : "basin"}
            <br />
            {fx.tap} faucet · {fx.mirror.toLowerCase()} mirror
          </p>
        </div>
      </div>
      <p className="foot">
        Keep the oak entry and closet doors, window trim, baseboards, linen
        closet and plumbing wall. Verify dimensions and finish samples on site
        before ordering.
      </p>
    </article>
  );
}
