import React from "react";
import { Grid2x2, Plus, Download, Trash2, ChevronDown } from "lucide-react";
import { Field, Toggle, Button, Swatch } from "./controls";
import {
  areas,
  showerGeometry,
  estimate,
  ft,
  usd,
  tileKeys,
} from "./model.mjs";
export const total = (rows) => rows.reduce((a, r) => a + r.cost, 0);
export function csvData(rows, c) {
  let data = [
    [
      "Item",
      "Finish",
      "Net sq ft",
      "Waste %",
      "Required sq ft",
      "Tile W in",
      "Tile H in",
      "Piece equivalents",
      "Sq ft per box",
      "Whole boxes",
      "Purchase quantity",
      "Unit",
      "Unit price USD",
      "Line cost USD",
      "Status",
      "Product / notes",
    ],
  ];
  for (let r of rows) {
    let f = c.finishes[r.key];
    data.push([
      r.title,
      r.name,
      r.area ? ft(r.area) : "",
      f?.waste,
      r.need ? ft(r.need) : "",
      f?.x,
      f?.y,
      r.pieces,
      f?.box,
      r.boxes,
      ft(r.qty),
      r.unit,
      r.price || "",
      r.price ? r.cost.toFixed(2) : "",
      c.status[r.key] || "Considering",
      c.notes[r.key],
    ]);
  }
  data.push(["Priced subtotal", ...Array(12).fill(""), total(rows).toFixed(2)]);
  return (
    "\uFEFF" +
    data
      .map((row) =>
        row
          .map(
            (v) =>
              '"' +
              String(v ?? "")
                .replace(/^[=+@-]/, "'$&")
                .replaceAll('"', '""') +
              '"',
          )
          .join(","),
      )
      .join("\r\n")
  );
}
export function Estimate({ p, patch, c, update, download, layout }) {
  const d = p.dims,
    a = areas(d, c),
    rows = estimate(d, c, p.extras),
    sum = total(rows);
  const item = (k, prop, v) => update({ [prop]: { ...c[prop], [k]: v } });
  const change = (k, prop, v) =>
    update({
      finishes: { ...c.finishes, [k]: { ...c.finishes[k], [prop]: v } },
    });
  const changeExtra = (key, obj) =>
    patch({
      extras: p.extras.map((r) => (r.key === key ? { ...r, ...obj } : r)),
    });
  return (
    <div className="page">
      <header className="row">
        <div>
          <h1>Material estimate</h1>
          <small>
            {c.name} &nbsp; / &nbsp; {d.w}″ × {d.l}″
          </small>
        </div>
        <button className="btn" onClick={download}>
          <Download />
          Export CSV
        </button>
      </header>
      <section className="summary">
        <div>
          <small>Priced subtotal</small>
          <h2>{usd(sum)}</h2>
        </div>
        <div>
          <small>Unpriced items</small>
          <h2>{rows.filter((r) => !r.price).length}</h2>
        </div>
        <div>
          <small>
            {p.budget && sum > p.budget ? "Over budget" : "Remaining budget"}
          </small>
          <h2>{p.budget ? usd(Math.abs(p.budget - sum)) : "—"}</h2>
        </div>
        <Field
          label="Project budget"
          value={p.budget}
          unit="USD"
          onChange={(budget) => patch({ budget })}
        />
      </section>
      <div className="row">
        <h2>Tile quantities</h2>
        <button className="btn" onClick={layout}>
          <Grid2x2 />
          Tile layout
        </button>
      </div>
      <p>
        Replace the example waste percentages and carton coverage with your
        installer’s allowance and the coverage on each box.
      </p>
      <div className="tileCards">
        {rows.slice(0, 3).map((r) => {
          let k = r.key,
            f = c.finishes[k];
          return (
            <section className="card" key={k}>
              <div className="tileHeader">
                <Swatch f={f} />
                <div>
                  <b>{r.title}</b>
                  <small>
                    {f.name} · {f.x} × {f.y}″
                  </small>
                </div>
              </div>
              <div className="row">
                <span>Net area</span>
                <b>{ft(r.area)} ft²</b>
              </div>
              <div className="grid">
                <Field
                  label="Waste"
                  unit="%"
                  value={f.waste}
                  max={100}
                  onChange={(v) => change(k, "waste", v)}
                />
                <Field
                  min={0.01}
                  label="Box coverage"
                  unit="ft²"
                  value={f.box}
                  onChange={(v) => change(k, "box", v)}
                />
              </div>
              <div className="row">
                <span>With waste</span>
                <b>{ft(r.need)} ft²</b>
              </div>
              <div className="row">
                <span>Tile equivalents</span>
                <b>{r.pieces}</b>
              </div>
              <div className="tileFoot row">
                <b>
                  {r.boxes} {r.boxes === 1 ? "box" : "boxes"}
                </b>
                <span>{ft(r.qty)} ft² to buy</span>
              </div>
            </section>
          );
        })}
      </div>
      <div className="switches">
        <Toggle value={c.under} set={(under) => update({ under })}>
          Tile under vanity
        </Toggle>
        <Toggle value={c.closet} set={(closet) => update({ closet })}>
          Tile inside closet
        </Toggle>
      </div>
      <details>
        <summary>How quantities are calculated</summary>
        <p>
          Main floor starts at {ft(a.room)} ft², less the {ft(a.footprint)} ft²
          shower including its curb, {ft(a.partition + a.divider)} ft² of
          partitions
          {!c.closet ? " and " + ft(a.linen) + " ft² closet footprint" : ""}
          {!c.under ? " and " + ft(a.top) + " ft² vanity" : ""}. No deductions
          for toilet, register, drain or small cuts.
        </p>
        <p>
          The shower floor inside the curb is {ft(showerGeometry(d).panDepth)}″
          × {d.sw}″. The stone curb covers {ft(a.curb)} ft² across the top and
          both long faces ({d.curbW}″ wide × {d.curbH}″ high). Three tiled walls
          are ({d.sw} + 2 × {d.sd}) × {d.th} ÷ 144 ft². Countertop is {d.vw} ×{" "}
          {d.vd} ÷ 144 ft² before sink cuts, excluding backsplash. Glass uses
          gross opening area.
        </p>
        <p>
          Waste and coverage are starter values. Replace them with installer
          allowances and the supplier’s labeled coverage. Tile equivalents
          divide area including waste by one tile’s face area, rounded up,
          ignoring joints and layout. Buy by box coverage, including for mosaic
          sheets. Confirm final quantities against a cut plan.
        </p>
      </details>
      <h2>Shopping list</h2>
      <p>
        Enter tile prices per square foot of full boxes. Add quotes for labor,
        installation supplies, tax and delivery as needed. Zero prices are
        treated as unpriced.
      </p>
      <div className="tablebox">
        <table>
          <thead>
            <tr>
              {[
                "Item",
                "Quantity",
                "Price / unit",
                "Subtotal",
                "Status",
                "Product link or note",
                "",
              ].map((h) => (
                <th key={h}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => {
              const k = r.key,
                extra = k.startsWith("extra");
              return (
                <tr key={k}>
                  <td>
                    {extra ? (
                      <input
                        aria-label="Item name"
                        defaultValue={r.title}
                        onBlur={(e) =>
                          changeExtra(k, { title: e.target.value })
                        }
                      />
                    ) : (
                      <>
                        <b>{r.title}</b>
                        <small>{r.name}</small>
                      </>
                    )}
                  </td>
                  <td>
                    {extra ? (
                      <Field
                        label="Qty"
                        value={r.qty}
                        min={0.01}
                        onChange={(qty) => changeExtra(k, { qty })}
                      />
                    ) : (
                      ft(r.qty) + " " + r.unit
                    )}
                  </td>
                  <td>
                    <Field
                      label={r.title + " price"}
                      value={r.price}
                      unit="$"
                      onChange={(v) =>
                        extra
                          ? changeExtra(k, { price: v })
                          : tileKeys.includes(k)
                            ? change(k, "price", v)
                            : item(k, "price", v)
                      }
                    />
                  </td>
                  <td>{r.price ? usd(r.cost) : "—"}</td>
                  <td>
                    <select
                      aria-label={r.title + " status"}
                      value={c.status[k] || "Considering"}
                      onChange={(e) => item(k, "status", e.target.value)}
                    >
                      {[
                        "Considering",
                        "Selected",
                        "Ordered",
                        "Received",
                        "Installed",
                      ].map((v) => (
                        <option key={v}>{v}</option>
                      ))}
                    </select>
                  </td>
                  <td>
                    <input
                      aria-label={r.title + " notes"}
                      placeholder="Add details…"
                      key={c.notes[k]}
                      defaultValue={c.notes[k]}
                      onBlur={(e) => {
                        if (e.target.value !== (c.notes[k] || ""))
                          item(k, "notes", e.target.value);
                      }}
                    />
                  </td>
                  <td>
                    {extra && (
                      <Button
                        title="Remove item"
                        icon={Trash2}
                        onClick={() =>
                          patch({ extras: p.extras.filter((t) => t.key !== k) })
                        }
                      />
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <button
        className="btn"
        onClick={() =>
          patch({
            extras: [
              ...p.extras,
              {
                key: "extra" + Date.now(),
                title: "New item",
                price: 0,
                qty: 1,
                unit: "ea",
                name: "",
              },
            ],
          })
        }
      >
        <Plus />
        Add shared cost
      </button>
    </div>
  );
}
