import React, { useEffect, useState, useRef } from "react";
import {
  Check,
  ChevronRight,
  ChevronLeft,
  Upload,
  ArrowRightLeft,
  Info,
  ArrowUpRight,
  Plus,
  Trash2,
  Calculator,
  Download,
  Printer,
  SquareCheck,
  Image,
  Box,
  Layers3,
  SlidersHorizontal,
  FolderOpen,
} from "lucide-react";
import {
  areas,
  estimate,
  ft,
  usd,
  fields,
  problem,
  choices,
  oakFinish,
  pick,
  labels,
  tileKeys,
} from "./model.mjs";
import { loadImg, swatch } from "./room";
const photos = __SITE_PHOTOS__;
export const photoNames = [
  "Entry & closet",
  "Linen closet",
  "Toilet bay",
  "Shower plumbing",
  "Tub alcove",
  "Window wall",
  "Double vanity",
  "From the entry",
  "Detailed sketch",
  "Overall dimensions",
];
export const hasPhotos = photos.length === photoNames.length;
export function Button({ icon: Icon, title, children, ...rest }) {
  return (
    <button type="button" title={title} aria-label={title} {...rest}>
      {Icon && <Icon />}
      {children}
    </button>
  );
}
export const Field = ({
  label,
  value,
  onChange,
  min = 0,
  max = 999999,
  unit,
  step = "any",
}) => {
  const [x, setX] = useState(value);
  useEffect(() => setX(value), [value]);
  function commit() {
    let next = Math.min(max, Math.max(min, x === "" ? value : +x));
    if (!Number.isFinite(next)) next = value;
    setX(next);
    if (next !== value) onChange(next);
  }
  return (
    <label className="field">
      {label}
      <span>
        <input
          aria-label={label}
          type="number"
          min={min}
          max={max}
          step={step}
          value={x}
          onChange={(e) => setX(e.target.value)}
          onBlur={commit}
          onKeyDown={(e) => {
            if (e.key === "Enter") e.currentTarget.blur();
          }}
        />
        {unit && <small>{unit}</small>}
      </span>
    </label>
  );
};
export function Toggle({ value, set, children }) {
  return (
    <button
      className="toggle row"
      aria-pressed={value}
      onClick={() => set(!value)}
    >
      {children}
      <i />
    </button>
  );
}
export function Choice({ label, value, set, list }) {
  return (
    <label className="row choice">
      {label}
      <select
        aria-label={label}
        value={value}
        onChange={(e) => set(e.target.value)}
      >
        {list.map((v) => (
          <option key={v}>{v}</option>
        ))}
      </select>
    </label>
  );
}
export function Swatch({ f }) {
  const ref = useRef();
  useEffect(() => {
    let live = true;
    async function fill() {
      if (f.img)
        await loadImg(f.img)
          .decode()
          .catch(() => {});
      if (live) ref.current.getContext("2d").drawImage(swatch(f), 0, 0);
    }
    fill();
    let t = setTimeout(fill, 500);
    return () => {
      live = false;
      clearTimeout(t);
    };
  }, [f]);
  return (
    <canvas
      ref={ref}
      className="sample"
      width="160"
      height="160"
      style={{ backgroundColor: f.color }}
    />
  );
}
export function Finishes({ c, update, selected, select, notify }) {
  const f = c.finishes[selected],
    isTile = tileKeys.includes(selected);
  function set(p) {
    update({ finishes: { ...c.finishes, [selected]: { ...f, ...p } } });
  }
  async function upload(e) {
    let file = e.target.files[0];
    if (!file) return;
    const url = URL.createObjectURL(file);
    try {
      let img = new window.Image();
      img.src = url;
      await img.decode();
      let el = document.createElement("canvas"),
        k = Math.min(1, 800 / Math.max(img.width, img.height));
      el.width = img.width * k;
      el.height = img.height * k;
      el.getContext("2d").drawImage(img, 0, 0, el.width, el.height);
      set({
        name: file.name.replace(/\.[^.]+$/, ""),
        color: "#ffffff",
        texture: null,
        img: el.toDataURL("image/jpeg", 0.86),
      });
    } catch {
      notify("Use a readable JPG, PNG or WebP image.");
    } finally {
      URL.revokeObjectURL(url);
    }
  }
  if (!f)
    return (
      <div className="finishes">
        {Object.keys(labels).map((k) => {
          let item = c.finishes[k];
          return (
            <button className="finish" key={k} onClick={() => select(k)}>
              <Swatch f={item} />
              <span>
                <b>{labels[k]}</b>
                <small>
                  {item.name}
                  {item.x ? " · " + item.x + " × " + item.y + "″" : ""}
                </small>
              </span>
              <ChevronRight />
            </button>
          );
        })}
      </div>
    );
  return (
    <div className="editor" key={selected}>
      <button className="back" onClick={() => select(null)}>
        <ChevronLeft />
        {labels[selected]}
      </button>
      <div className="samples">
        {choices(selected).map(([name], i) => (
          <button
            key={name}
            title={name}
            aria-label={name}
            className={
              (name === f.name ? "picked " : "") +
              (name === oakFinish.name ? "oakMatch" : "")
            }
            onClick={() => set(pick(selected, i))}
          >
            <Swatch f={pick(selected, i)} />
            {name === oakFinish.name && (
              <span>
                <b>{name}</b>
                <small>Matches doors and trim</small>
              </span>
            )}
            {f.name === name && <Check />}
          </button>
        ))}
      </div>
      <label className="textlabel">
        Finish name
        <input
          key={f.name}
          defaultValue={f.name}
          onBlur={(e) => {
            let name = e.target.value.trim();
            if (name && name !== f.name) set({ name });
            else e.target.value = f.name;
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter") e.target.blur();
          }}
        />
      </label>
      <div className="row">
        <label className="color">
          <input
            type="color"
            value={f.color}
            onChange={(e) =>
              set({
                color: e.target.value,
                name: "Custom color",
                img: null,
                texture: null,
              })
            }
          />
          Custom color
        </label>
        {selected !== "metal" && (
          <label className="upload">
            <Upload />
            Use photo
            <input
              hidden
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={upload}
            />
          </label>
        )}
      </div>
      <label className="row hex">
        Color code
        <input
          aria-label="Hex color"
          key={f.color}
          defaultValue={f.color}
          maxLength={7}
          onKeyDown={(e) => {
            if (e.key === "Enter") e.currentTarget.blur();
          }}
          onBlur={(e) => {
            let color =
              "#" + e.target.value.trim().replace(/^#/, "").toLowerCase();
            if (/^#[a-f0-9]{6}$/.test(color) && color !== f.color)
              set({ color, name: "Custom color", img: null, texture: null });
            else e.target.value = f.color;
          }}
        />
      </label>
      {selected !== "metal" && (
        <p className="help">
          {isTile
            ? "Crop to one tile face without grout. The photo repeats at the dimensions below."
            : "Choose a straight-on, tightly cropped sample in even lighting."}
        </p>
      )}
      {isTile && (
        <>
          <h4 className="row">
            Tile size{" "}
            <Button
              icon={ArrowRightLeft}
              title="Rotate tile"
              onClick={() => set({ x: f.y, y: f.x })}
            >
              Rotate
            </Button>
          </h4>
          <div className="grid">
            {["x", "y"].map((k, i) => (
              <Field
                key={k}
                min={0.5}
                max={144}
                unit="in"
                label={i ? "Height" : "Width"}
                value={f[k]}
                onChange={(v) => set({ [k]: v })}
              />
            ))}
            <Field
              label="Grout joint"
              unit="in"
              min={0}
              max={1}
              value={f.joint}
              onChange={(joint) => set({ joint })}
            />
            <label className="textlabel">
              Grout color
              <input
                className="grout"
                type="color"
                value={f.grout}
                onChange={(e) => set({ grout: e.target.value })}
              />
            </label>
          </div>
          <Choice
            label="Pattern"
            value={f.offset ? "Half offset" : "Stacked"}
            set={(v) => set({ offset: v === "Half offset" })}
            list={["Stacked", "Half offset"]}
          />
        </>
      )}
      <button className="solid wide" onClick={() => select(null)}>
        Done
      </button>
    </div>
  );
}
export function Fixtures({ c, update }) {
  const { fx } = c;
  const set = (p) => update({ fx: { ...fx, ...p } });
  const opt = (k, label, ...list) => (
    <Choice
      label={label}
      value={fx[k]}
      list={list}
      set={(v) => set({ [k]: v })}
    />
  );
  return (
    <div className="editor">
      <h4>Vanity & fittings</h4>
      {opt("cabinet", "Cabinet", "Floating", "Freestanding")}
      {opt("front", "Front style", "Fluted", "Slab", "Shaker")}
      {opt("hardware", "Vanity hardware", "No handles", "Bar pulls", "Knobs")}
      {opt("count", "Layout", "Double", "Single")}
      {opt("sink", "Basin", "Rectangular", "Oval", "Vessel")}
      {opt("tap", "Faucet", "Curved", "Angular")}
      {opt("mirror", "Mirror", "Arched", "Round", "Full width")}
      {opt("light", "Light", "Sconce", "Globe", "Light bar")}
      <h4>Shower & toilet</h4>
      {opt("shower", "Shower head", "Rain + hand spray", "Rain", "Compact")}
      {opt("glazing", "Glass", "Frosted", "Clear", "Smoked")}
      {opt("hinge", "Hinge", "Toilet side", "Window side")}
      <Toggle value={fx.shelf} set={(shelf) => set({ shelf })}>
        Stone shelf
      </Toggle>
      {opt("wc", "Toilet", "Floor mounted", "Wall hung")}
      <p className="help">
        Fixture shapes are illustrative. Check actual product cutouts, plumbing
        and door clearances.
      </p>
    </div>
  );
}
export function Dimensions({ d, apply, photo }) {
  const [v, set] = useState(d);
  useEffect(() => set(d), [d]);
  const issue = problem(v),
    dirty = JSON.stringify(v) !== JSON.stringify(d);
  return (
    <div className="editor">
      <p className="help">
        Finished dimensions in inches. Use decimals for fractions.{" "}
        {hasPhotos && (
          <>
            Review inferred sizes against the{" "}
            <button className="link" onClick={() => photo(8)}>
              original sketches
            </button>
            .
          </>
        )}
      </p>
      {Object.entries(fields).map(([name, items], i) => (
        <section key={name}>
          <h4>{name}</h4>
          <div className="grid">
            {Object.entries(items).map(([k, label]) => (
              <Field
                key={k}
                min={0}
                max={240}
                value={v[k]}
                label={label}
                unit="in"
                onChange={(n) =>
                  set({
                    ...v,
                    [k]: n,
                    ...(k === "h" && v.th === v.h ? { th: n } : {}),
                  })
                }
              />
            ))}
          </div>
          {i === 0 && (
            <p className="help">
              Clear aisle {ft(v.w - v.sd - v.vd)}″ · Gross floor{" "}
              {ft((v.w * v.l) / 144)} ft²
            </p>
          )}
          {i === 1 && (
            <p className="help">
              The curb sits inside the footprint. Pan depth {ft(v.sd - v.curbW)}
              ″ · Glass top {ft(v.glass + v.curbH)}″ above floor. Toilet bay is{" "}
              {ft(v.l - v.wall - v.sw)}″ after the partition. Measure the wall
              from the toilet-side finish to the shower tile face.
            </p>
          )}
          {i === 2 && (
            <p className="help">
              Keep both partitions. Remaining closet divider is{" "}
              {ft(v.l - v.cw - v.vw)}″. Closet size includes its front.
            </p>
          )}
          {i === 3 && (
            <p className="help">
              Opening sizes and offsets are estimates. Both horizontal offsets
              start at the left wall as you enter.
            </p>
          )}
        </section>
      ))}
      <div className="apply">
        {issue && <p className="error">{issue}</p>}
        <button
          className="wide solid"
          disabled={!!issue || !dirty}
          onClick={() => apply(v)}
        >
          {dirty ? "Apply dimensions" : "Dimensions applied"}
        </button>
      </div>
    </div>
  );
}
export function Gallery({ index, set }) {
  return (
    <div className="gallery">
      <div className="photo">
        <img src={photos[index]} alt={photoNames[index]} />
      </div>
      <div className="row">
        <b>{photoNames[index]}</b>
        <small>{index + 1} / 10</small>
      </div>
      <div className="thumbs">
        {photos.map((src, i) => (
          <button
            key={i}
            onClick={() => set(i)}
            title={photoNames[i]}
            className={index === i ? "picked" : ""}
          >
            <img src={src} alt={photoNames[i]} />
          </button>
        ))}
      </div>
    </div>
  );
}
export function Project({ p, patch, photo, restore }) {
  let { tasks, notes, dims: d } = p;
  function add(e) {
    e.preventDefault();
    let x = e.target.task.value.trim();
    if (x) patch({ tasks: [...tasks, { title: x, done: false }] });
    e.target.reset();
  }
  return (
    <div className="page">
      <header className="row">
        <h1>Project notebook</h1>
        <label className="btn">
          <FolderOpen />
          Import project
          <input type="file" hidden accept=".json" onChange={restore} />
        </label>
      </header>
      <div className="twocol">
        <section className="card">
          <h3 className="row">
            Checklist{" "}
            <small>
              {tasks.filter((t) => t.done).length} of {tasks.length} complete
            </small>
          </h3>
          {tasks.map((t, i) => (
            <div className="task row" key={i}>
              <label className={t.done ? "done" : ""}>
                <input
                  type="checkbox"
                  checked={t.done}
                  onChange={(e) =>
                    patch({
                      tasks: tasks.map((a, j) =>
                        j === i ? { ...t, done: e.target.checked } : a,
                      ),
                    })
                  }
                />
                {t.title}
              </label>
              <Button
                icon={Trash2}
                title="Remove task"
                onClick={() =>
                  patch({ tasks: tasks.filter((_, j) => j !== i) })
                }
              />
            </div>
          ))}
          <form className="row" onSubmit={add}>
            <input name="task" required placeholder="Add a task…" />
            <button className="solid">
              <Plus />
              Add
            </button>
          </form>
          <h3>Project notes</h3>
          <textarea
            placeholder="Product links, quotes, dates, installer questions…"
            defaultValue={notes}
            key={notes}
            onBlur={(e) => {
              if (notes !== e.target.value) patch({ notes: e.target.value });
            }}
          />
        </section>
        <div>
          <section className="card">
            {hasPhotos && (
              <>
                <h3>Site photos & sketches</h3>
                <div className="thumbs">
                  {photos.map((src, i) => (
                    <button
                      key={i}
                      onClick={() => photo(i)}
                      title={photoNames[i]}
                    >
                      <img src={src} alt={photoNames[i]} />
                    </button>
                  ))}
                </div>
              </>
            )}
            <h3>Measurements to verify</h3>
            <p>
              The working envelope is {d.l}″ from entry to window and {d.w}″
              across. The original starting dimensions are 100″ × 107″ with an
              assumed 96″ ceiling.
            </p>
            <p>
              The 55″ aisle on the detailed sketch differs from the modeled{" "}
              {ft(d.w - d.sd - d.vd)}″. Confirm the 22½″ vanity depth, 25″
              closet depth, partition thicknesses, door swings, window and
              register positions.
            </p>
            <p>
              Retain the oak entry and closet doors, door casings, window trim
              and baseboards. Keep the linen closet and the full-height wall
              between shower and toilet. Shower controls and supply stay on this
              partition. Use the doorway and dollhouse views to see both.
            </p>
          </section>
          <section className="card">
            <h3>Local project</h3>
            <p>
              This browser saves changes on this device. Export a project file
              to back up your designs, sample images, costs and tasks.{" "}
              {hasPhotos &&
                "The original reference photos stay in the planner."}
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
