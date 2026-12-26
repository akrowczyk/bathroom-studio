import React, { useState, useEffect, useRef, useMemo } from "react";
import { createRoot } from "react-dom/client";
import {
  Box,
  ChevronDown,
  Download,
  Printer,
  Undo2,
  Redo2,
  Check,
  Copy,
  Plus,
  Minus,
  Camera,
  Scan,
  DoorOpen,
  RotateCcw,
  X,
  Image,
  FileJson,
  FileSpreadsheet,
  Columns2,
  Maximize,
  Minimize,
  FolderOpen,
  ArrowUpRight,
  ArrowLeft,
  Calculator,
  NotebookText,
  ScanLine,
  LayoutDashboard,
  Ruler,
  PenLine,
  Trash2,
  CloudCheck,
  CircleCheck,
  Mouse,
  View,
  Expand,
  SquareDashed,
  Layers,
  FolderKanban,
} from "lucide-react";
import {
  initial,
  migrate,
  ft,
  estimate,
  areas,
  labels,
  problem,
  tileKeys,
} from "./model.mjs";
import { viewer } from "./room";
import { Plan, Sheet } from "./plan";
import {
  Button,
  Swatch,
  Dimensions,
  Finishes,
  Fixtures,
  Project,
  Gallery,
  hasPhotos,
} from "./controls";
import { Board } from "./board";
import { Layout } from "./layout";
import { Estimate, csvData } from "./estimate";
const tabs = ["3D Studio", "Floor Plan", "Estimate", "Project"],
  views = [
    "Entry",
    "Dollhouse",
    "Doorway",
    "Shower",
    "Vanity",
    "Doors",
    "Overhead",
  ],
  viewNames = [
    "Room overview",
    "Dollhouse",
    "From doorway",
    "Walk-in shower",
    "Vanity",
    "Entry & closet",
    "Overhead",
  ];
const storeKey = "forma-bath-v1";
let db;
function file(name, blob) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 3000);
}
async function read() {
  return new Promise((resolve, reject) => {
    const open = indexedDB.open(storeKey, 1);
    open.onupgradeneeded = () => open.result.createObjectStore("project");
    open.onerror = () => reject();
    open.onsuccess = () => {
      db = open.result;
      let req = db.transaction("project").objectStore("project").get("current");
      req.onsuccess = () => resolve(req.result || initial);
      req.onerror = () => reject();
    };
  });
}
function validate(p) {
  p = migrate(p);
  if (
    !p ||
    problem(p.dims) ||
    !p.designs[p.active] ||
    !Array.isArray(p.tasks) ||
    !Array.isArray(p.extras) ||
    typeof p.title !== "string"
  )
    throw Error();
  for (let c of p.designs) {
    if (!c.name || !c.fx || !c.notes || !c.status || !c.price) throw Error();
    for (let k in labels) {
      let f = c.finishes[k];
      if (
        !/^#[0-9a-f]{6}$/i.test(f.color) ||
        (f.img && !/^data:image\/jpeg;base64,/.test(f.img))
      )
        throw Error();
      if (
        tileKeys.includes(k) &&
        !(
          f.x >= 0.5 &&
          f.y >= 0.5 &&
          f.joint >= 0 &&
          f.box > 0 &&
          [f.x, f.y, f.joint, f.box].every(Number.isFinite)
        )
      )
        throw Error();
    }
  }
  return p;
}
function Model({ d, c, v, view, open = false, choose = () => {}, fail }) {
  const host = useRef(),
    cb = useRef();
  cb.current = choose;
  useEffect(() => {
    try {
      v.current = viewer(host.current, (k) => cb.current(k));
      return () => {
        v.current.destroy();
        v.current = null;
      };
    } catch (e) {
      console.error(e);
      fail?.();
    }
  }, []);
  useEffect(() => {
    v.current?.update(d, c).catch((e) => {
      console.error(e);
      fail?.();
    });
  }, [d, c.finishes, c.fx]);
  useEffect(() => {
    v.current?.door(open);
  }, [open]);
  useEffect(() => {
    v.current?.home(view);
  }, [view]);
  return <div className="host" ref={host} />;
}
function Compare({ p, choose }) {
  const [a, A] = useState(p.active),
    [b, B] = useState((p.active + 1) % p.designs.length),
    [view, viewSet] = useState("Entry");
  const va = useRef(),
    vb = useRef();
  return (
    <>
      <h2>Compare concepts</h2>
      <div className="seg">
        {views.map((t, i) => (
          <button
            key={t}
            className={view === t ? "on" : ""}
            onClick={() => viewSet(t)}
          >
            {viewNames[i]}
          </button>
        ))}
      </div>
      <div className="compare">
        {[a, b].map((idx, j) => {
          let c = p.designs[idx];
          return (
            <div key={j}>
              <select
                value={idx}
                aria-label={"Concept " + (j + 1)}
                onChange={(e) => (j ? B : A)(+e.target.value)}
              >
                {p.designs.map((c, i) => (
                  <option key={i} value={i}>
                    {c.name}
                  </option>
                ))}
              </select>
              <div className="mini">
                <Model d={p.dims} c={c} view={view} v={j ? vb : va} />
              </div>
              {Object.keys(labels).map((k) => (
                <div className="row pair" key={k}>
                  <Swatch f={c.finishes[k]} />
                  {labels[k]}
                  <small>{c.finishes[k].name}</small>
                </div>
              ))}
              <button className="solid wide" onClick={() => choose(idx)}>
                Use {c.name}
              </button>
            </div>
          );
        })}
      </div>
    </>
  );
}
function App({ start }) {
  const [p, setP] = useState(start),
    [tab, T] = useState(0),
    [panel, P] = useState(0),
    [sel, S] = useState(null),
    [menu, M] = useState(""),
    [modal, D] = useState(""),
    [toast, N] = useState(""),
    [saved, save] = useState(!!db),
    [view, V] = useState("Entry"),
    [open, O] = useState(false),
    [full, F] = useState(false),
    [measure, R] = useState(false),
    [photo, I] = useState(0),
    [error, E] = useState(false);
  const [board, setBoard] = useState(null);
  const v = useRef(),
    history = useRef([]),
    redo = useRef([]),
    timer = useRef(),
    side = useRef(),
    page = useRef();
  const c = p.designs[p.active],
    d = p.dims,
    a = areas(d, c);
  const notify = (s) => {
    clearTimeout(timer.current);
    N(s);
    timer.current = setTimeout(() => N(""), 3500);
  };
  useEffect(() => {
    if (!db) return;
    try {
      const t = db.transaction("project", "readwrite");
      t.objectStore("project").put(p, "current");
      t.oncomplete = () => save(true);
      t.onabort = () => save(false);
    } catch {
      save(false);
    }
  }, [p]);
  useEffect(() => {
    if (side.current) side.current.scrollTop = 0;
  }, [panel, sel, tab]);
  useEffect(() => {
    if (page.current) page.current.scrollTop = 0;
  }, [tab]);
  useEffect(() => {
    function outside(e) {
      if (!e.target.closest(".pop")) M("");
    }
    function key(e) {
      if (e.key === "Escape") {
        if (menu) M("");
        else if (modal) D("");
        else if (full) F(false);
        else S(null);
      }
      if (
        (e.metaKey || e.ctrlKey) &&
        e.key === "z" &&
        !e.target.matches("input,textarea")
      ) {
        e.preventDefault();
        undo(e.shiftKey);
      }
      if (modal === "photo" && ["ArrowRight", "ArrowLeft"].includes(e.key))
        I((photo + (e.key === "ArrowRight" ? 1 : 9)) % 10);
    }
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", key);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("keydown", key);
    };
  });
  function patch(obj) {
    setP((prev) => {
      let next = { ...prev, ...obj };
      history.current = [...history.current.slice(-39), prev];
      redo.current = [];
      return next;
    });
  }
  function undo(forward = false) {
    const [from, to] = forward ? [redo, history] : [history, redo];
    if (from.current.length) {
      to.current.push(p);
      setP(from.current.pop());
      S(null);
    }
  }
  function update(obj) {
    patch({
      designs: p.designs.map((f, i) => (i === p.active ? { ...c, ...obj } : f)),
    });
  }
  function showPhoto(i) {
    I(i);
    D("photo");
  }
  function activate(i) {
    patch({ active: i });
    S(null);
    M("");
    D("");
  }
  function go(i) {
    T(i);
    M("");
    F(false);
    R(false);
    S(null);
    P(0);
  }
  function pickSurface(k) {
    if (k in labels) {
      P(0);
      S(k);
    } else {
      P(1);
      S(null);
    }
  }
  function modalOpen(k) {
    M("");
    D(k);
  }
  function print() {
    M("");
    window.print();
  }
  function csv() {
    M("");
    file(
      c.name + " estimate.csv",
      new Blob([csvData(estimate(d, c, p.extras), c)], { type: "text/csv" }),
    );
  }
  function backup() {
    M("");
    file(
      p.title + ".json",
      new Blob([JSON.stringify(p, null, 2)], { type: "application/json" }),
    );
  }
  async function restore(e) {
    try {
      let data = validate(JSON.parse(await e.target.files[0].text()));
      patch(data);
      go(0);
      notify("Project imported. Undo to return to your previous plan.");
    } catch {
      notify("Could not read this file. Choose a Forma project backup.");
    }
    e.target.value = "";
  }
  function preview() {
    if (!v.current) return;
    setBoard(v.current.capture());
    modalOpen("material");
  }
  function snapshot() {
    M("");
    if (!v.current) return;
    let el = document.createElement("a");
    el.href = v.current.capture();
    el.download = c.name + " – " + view + ".png";
    el.click();
  }
  const btn = (name, icon, fn, txt = "", cls = "", disabled = false) => (
    <Button
      title={name}
      icon={icon}
      onClick={fn}
      className={cls}
      disabled={disabled}
    >
      {txt}
    </Button>
  );
  const pop = (name, trigger, items, cls = "") => (
    <div className={"pop " + cls}>
      <button
        onClick={() => M(menu === name ? "" : name)}
        aria-expanded={menu === name}
        className={name}
      >
        {trigger}
        <ChevronDown className="arr" />
      </button>
      {menu === name && <div className="dropdown">{items}</div>}
    </div>
  );
  const editName = (e) => {
    e.preventDefault();
    let name = e.target.newname.value.trim();
    if (!name) return;
    if (modal === "project") patch({ title: name });
    if (modal === "rename") update({ name });
    if (modal === "copy")
      patch({
        active: p.designs.length,
        designs: [...p.designs, { ...c, name }],
      });
    D("");
  };
  const designPicker = pop(
    "concept",
    <>{c.name}</>,
    <>
      {p.designs.map((o, i) => (
        <button key={i} onClick={() => activate(i)}>
          <Swatch f={o.finishes.walls} />
          {o.name}
          {i === p.active && <Check />}
        </button>
      ))}
      <hr />
      {btn(
        "Rename concept",
        PenLine,
        () => modalOpen("rename"),
        "Rename concept",
      )}
      {btn("Duplicate", Copy, () => modalOpen("copy"), "Duplicate concept")}
      {p.designs.length > 1 &&
        btn(
          "Delete concept",
          Trash2,
          () => modalOpen("delete"),
          "Delete concept",
        )}
    </>,
  );
  return (
    <>
      <div id="app" className={full ? "full" : ""}>
        <nav>
          <div className="brand">
            <svg width="33" height="36" viewBox="0 0 34 36" fill="none">
              <path d="M2 10 17 1 32 10 17 19Z" fill="#43836a" />
              <path d="M2 13 15.5 21V35L2 27Z" fill="#144f40" />
              <path d="M18.5 21 32 13V20L18.5 28Z" fill="#24634f" />
            </svg>
            Forma
          </div>
          {pop(
            "name",
            <span>{p.title}</span>,
            <>
              {btn(
                "Rename project",
                PenLine,
                () => modalOpen("project"),
                "Rename project",
              )}
              {btn("Back up project", FileJson, backup, "Back up project")}
              <label className="upload">
                <FolderOpen />
                Import project
                <input hidden type="file" accept=".json" onChange={restore} />
              </label>
              {hasPhotos &&
                btn(
                  "Reference photos",
                  Image,
                  () => showPhoto(7),
                  "Site photos & sketches",
                )}
            </>,
          )}
          <div className="navtabs">
            {tabs.map((t, i) => (
              <Button
                key={t}
                icon={[Box, Scan, Calculator, FolderKanban][i]}
                onClick={() => go(i)}
                className={tab === i ? "current" : ""}
              >
                {t}
              </Button>
            ))}
          </div>
          <div className="actions">
            {btn(
              "Undo",
              Undo2,
              () => undo(false),
              "",
              "",
              !history.current.length,
            )}
            {btn("Redo", Redo2, () => undo(true), "", "", !redo.current.length)}
            {pop(
              "export",
              <>
                <Download />
                <span>Export</span>
              </>,
              <>
                {btn("Print plan", Printer, print, "Print plan / PDF")}
                {tab === 0 &&
                  btn("Concept sheet", Layers, preview, "Concept sheet / PDF")}
                {tab === 0 &&
                  btn("Save render", Camera, snapshot, "Save view as PNG")}
                {btn("Estimate CSV", FileSpreadsheet, csv, "Estimate as CSV")}
                {btn("Project file", FileJson, backup, "Project backup")}
              </>,
              "rightPop",
            )}
          </div>
        </nav>
        <main ref={page}>
          {tab < 2 ? (
            <>
              <div className={"stage " + (tab === 1 ? "plan" : "")}>
                {tab === 0 ? (
                  <>
                    {!error ? (
                      <Model
                        d={d}
                        c={c}
                        v={v}
                        choose={pickSurface}
                        view={view}
                        open={open}
                        fail={() => E(true)}
                      />
                    ) : (
                      <p className="error">
                        3D needs WebGL 2. Open the planner in Chrome or Safari
                        with hardware acceleration. The plan and estimates are
                        still available.
                      </p>
                    )}
                    <div className="toptools">
                      {pop(
                        "camera",
                        <>
                          <View />
                          {viewNames[views.indexOf(view)]}
                        </>,
                        views.map((o, i) => (
                          <button
                            key={o}
                            onClick={() => {
                              V(o);
                              v.current?.home(o);
                              M("");
                            }}
                          >
                            {viewNames[i]}
                            {view === o && <Check />}
                          </button>
                        )),
                      )}
                      {hasPhotos &&
                        btn(
                          "Site photos and sketches",
                          Image,
                          () => showPhoto(7),
                          "Photos",
                          "float photos",
                        )}
                    </div>
                    <div className="corner">
                      {btn(
                        full ? "Exit full screen" : "Full screen",
                        full ? Minimize : Maximize,
                        () => F(!full),
                        "",
                        "float",
                      )}
                    </div>
                    <div className="toolbar float">
                      {btn("Zoom out", Minus, () => v.current?.zoom(1.12))}
                      {btn("Zoom in", Plus, () => v.current?.zoom(0.89))}
                      {btn("Reset view", RotateCcw, () =>
                        v.current?.home(view),
                      )}
                      <i />
                      {btn(
                        open ? "Close shower door" : "Open shower door",
                        DoorOpen,
                        () => O(!open),
                        "",
                        open ? "on" : "",
                      )}
                      {btn("Save view as PNG", Camera, snapshot)}
                    </div>
                    <div className="hint">
                      <Mouse />
                      Drag to orbit &nbsp; · &nbsp; Scroll to zoom
                    </div>
                  </>
                ) : (
                  <>
                    <div className="toptools">
                      {btn(
                        "Measure",
                        Ruler,
                        () => R(!measure),
                        "Measure",
                        measure ? "solid" : "float",
                      )}
                      {btn("Print plan", Printer, print, "Print plan", "float")}
                    </div>
                    <Plan
                      key={JSON.stringify(d) + measure}
                      d={d}
                      c={c}
                      measure={measure}
                    />
                    <div className="planhint">
                      {measure
                        ? "Select two points for distance and rectangular area. Select again to start over."
                        : "Window at top  ·  Entry below  ·  Print at 100% for scale"}
                    </div>
                  </>
                )}
              </div>
              <aside>
                {tab === 0 ? (
                  <>
                    <div className="conceptHead row">
                      <div>
                        <div className="eyebrow">Active concept</div>
                        {designPicker}
                      </div>
                      {btn(
                        "Duplicate concept",
                        Copy,
                        () => modalOpen("copy"),
                        "",
                        "btn compact",
                      )}
                    </div>
                    <div className="seg">
                      {["Finishes", "Fixtures", "Dimensions"].map((t, i) => (
                        <button
                          className={panel === i ? "on" : ""}
                          onClick={() => {
                            P(i);
                            S(null);
                          }}
                          key={i}
                        >
                          {t}
                        </button>
                      ))}
                    </div>
                  </>
                ) : (
                  <div className="planHead">
                    <h2>Floor plan</h2>
                    <small>
                      {ft(a.room)} ft² overall &nbsp; · &nbsp; {c.name}
                    </small>
                  </div>
                )}
                <div className="scroll" ref={side}>
                  {tab === 1 || panel === 2 ? (
                    <Dimensions
                      d={d}
                      apply={(dims) => {
                        patch({ dims });
                        notify("Room and estimate updated");
                      }}
                      photo={showPhoto}
                    />
                  ) : panel === 1 ? (
                    <Fixtures c={c} update={update} />
                  ) : (
                    <Finishes
                      c={c}
                      update={update}
                      selected={sel}
                      select={S}
                      notify={notify}
                    />
                  )}
                </div>
                {tab === 0 && (
                  <footer>
                    {btn(
                      "Compare concepts",
                      Columns2,
                      () => modalOpen("compare"),
                      "Compare concepts",
                      "btn wide",
                    )}
                    <small className={saved ? "saved" : "error"}>
                      <CircleCheck />
                      {saved
                        ? "Saved locally"
                        : "Storage unavailable. Export a backup."}
                    </small>
                  </footer>
                )}
              </aside>
            </>
          ) : tab === 2 ? (
            <Estimate
              layout={() => modalOpen("layout")}
              p={p}
              patch={patch}
              c={c}
              update={update}
              download={csv}
            />
          ) : (
            <Project p={p} patch={patch} photo={showPhoto} restore={restore} />
          )}
        </main>
      </div>
      {modal && (
        <div
          className="shade"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) D("");
          }}
        >
          <div role="dialog" className={"dialog " + modal}>
            {btn("Close", X, () => D(""), "", "close")}
            {modal === "material" ? (
              <>
                <button
                  className="btn printboard"
                  onClick={() => window.print()}
                >
                  <Printer />
                  Print concept / PDF
                </button>
                <Board image={board} c={c} p={p} />
              </>
            ) : modal === "layout" ? (
              <Layout d={d} c={c} />
            ) : modal === "photo" ? (
              <Gallery index={photo} set={I} />
            ) : modal === "compare" ? (
              <Compare p={p} choose={activate} />
            ) : modal === "delete" ? (
              <>
                <h2>Delete {c.name}?</h2>
                <p>The other concepts will stay in your project.</p>
                <button
                  className="solid"
                  onClick={() => {
                    patch({
                      active: 0,
                      designs: p.designs.filter((_, i) => i !== p.active),
                    });
                    D("");
                  }}
                >
                  Delete concept
                </button>
              </>
            ) : (
              <form onSubmit={editName}>
                <h2>
                  {
                    {
                      copy: "Duplicate concept",
                      rename: "Rename concept",
                      project: "Rename project",
                    }[modal]
                  }
                </h2>
                <input
                  autoFocus
                  name="newname"
                  maxLength={50}
                  required
                  onFocus={(e) => e.target.select()}
                  defaultValue={
                    modal === "project"
                      ? p.title
                      : c.name + (modal === "copy" ? " copy" : "")
                  }
                />
                {modal === "copy" && (
                  <p>
                    Keep the current finishes, fixtures and prices in a new
                    design. Room dimensions and project tasks stay shared.
                  </p>
                )}
                <button className="solid wide">
                  {modal === "copy" ? "Create concept" : "Save name"}
                </button>
              </form>
            )}
          </div>
        </div>
      )}
      {toast && (
        <div className="toast" role="status">
          {toast}
        </div>
      )}
      {modal !== "material" && <Sheet project={p} c={c} />}
    </>
  );
}
read()
  .then(validate)
  .catch(() => {
    db = null;
    return initial;
  })
  .then((start) =>
    createRoot(document.getElementById("root")).render(<App start={start} />),
  );
