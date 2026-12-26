# Forma · Primary Bathroom

Forma is a local bathroom remodel planner with an interactive 3D room, a dimensioned floor plan, tile layouts and a materials estimate. It runs without a server or account.

## Build and run

With Node.js 22 installed, run the following commands in the project folder.

```sh
npm ci
npm run build
```

Open the generated **index.html** in Chrome or Safari with WebGL 2 enabled. The standalone file works offline.

## Starting finishes

**Walnut & Honey** pairs handleless dark walnut slab fronts with toasted limestone, cream shower walls, mushroom quartz, warm parchment paint and matte black fixtures. Choose **Compare concepts** to see the lighter **Walnut & Sand** floor alongside it. The oak entry and linen closet doors, door casings, window trim and baseboards remain independent of the palette. Choose **Room overview → Entry & closet** to see both doors from the window. Their stain is an approximation from the photos.

Choose **Finishes → Vanity → Existing oak** to match the modeled doors and trim. The slab drawers have horizontal grain.

In **3D Studio → Fixtures → Vanity hardware**, switch between No handles, Bar pulls and Knobs. This only changes the vanity. Both new concepts start with frosted shower glass. Older saved projects keep their existing concepts with bar pulls alongside the two new designs.

## First session

1. Open **Room overview → Dollhouse** to inspect the full-height plumbing wall and linen closet. Choose **Walk-in shower** for the controls on the toilet-side partition. Use the door icon to open the glass. Drag to orbit, right-drag to pan and scroll to move closer. The circular arrow restores a view.
2. Check **Floor Plan → Dimensions**. Enter finished sizes in decimal inches, then click **Apply dimensions**. The shell and measurements are shared by all designs. The ruler accepts two points and reports a straight-line distance and the area of the rectangle they define. It snaps to nearby edges and otherwise rounds to a quarter inch.
3. In **3D Studio**, duplicate the current concept before experimenting. Try the other palettes from the concept name menu. Select a surface, choose a finish, enter a hex color or load a JPG, PNG or WebP sample. For tile, crop the image to one face without grout. Set its actual face dimensions and grout joint separately. For a mosaic, use the dimensions of one chip and the supplier’s box coverage. Screen colors and reflections are illustrative.
4. In **Estimate**, check **Tile layout** for cuts. Set waste and carton coverage per material. Prices for tiles are per square foot purchased in full cartons. Tile equivalents use face area, and the layout counts tile positions before reusing offcuts. Neither calculation optimizes the cutting sequence. The countertop uses a gross rectangle. Add backsplash, shelf, trim, waterproofing, labor, tax and delivery quotes as needed. Custom costs and the budget apply to all designs. Products, prices for built-in items and order status are tracked per concept.
5. Use **Project** for the checklist, notes and any locally included photos and sketches. Edits to text and number fields commit on leaving the field. The planner saves in this browser profile. Use **Export → Project backup** after important changes, particularly before moving files, clearing site data or changing browsers. Import the JSON file from Project. Undo and redo history only lasts for the session.
6. Print the floor plan on US Letter at 100% with headers and footers off. At the default 1:24 scale the 2 ft bar measures 1 inch. Export a concept sheet from the current 3D angle, a PNG, or the estimate as a CSV.

## Basis of the model

The room is 100″ from entry to window and 107″ from the shower wall to the vanity wall. The ceiling and starting tile height are 96″. The existing linen closet and full-height plumbing partition stay in place. The proposed shower uses the former tub alcove, with an illustrative linear drain at the plumbing end.

- The 58.75″ length is the midpoint of the 58.5–59″ sketch range. At 35.5″ deep with a 22.5″ vanity, the finished aisle calculates to 49″. Recheck the conflicting 55″ note.
- The light stone curb starts at 3.5″ high by 4″ wide inside the shower footprint. Change both values in **Dimensions → Walk-in shower**. The starting pan is 31.5″ × 58.75″ and 78″ glass sits on the curb. The estimate counts the curb top and both long faces separately from the pan. Wall tile uses gross wall area.
- The plumbing wall is assumed to be 4.5″ thick from finished face to finished face. With the 58.75″ shower this leaves a 36.75″ toilet bay, compared with 33″ on the sketch. The toilet is shown centered for illustration. Verify the bay, wall thickness including tile, and drain position. A 37″ linen bay beside a 60″ vanity leaves 3″ for the separate closet divider. The 25″ closet depth includes the front.
- The starting window, door, glass, register, fixture forms, heights and locations are estimates. Check the actual window and jamb offsets, plumbing centers, threshold, wall plumb, finished glass opening, clearances and product specifications with the installer. The drawing is for concept development.
- The main floor calculation includes the vanity footprint by default, excludes the closet, shower and full partition footprints, and makes no deduction for the toilet or register. The estimate has independent switches for the closet and vanity.

## Development

The app source lives in `src/`. The generated wood and stone textures are in `assets/grain.json`. Run `node grain.mjs` to regenerate them.

- `npm test` builds the app and runs smoke tests in an isolated Chrome profile.
- `npm run print` builds the app and generates floor plan and concept PDFs with Chrome.
- `node checks/verify.mjs` checks an existing build offline and exports the starter estimate.

## Optional local photos

The repository omits personal photos and sketches. The gallery appears when you include all ten local references. The import helper expects eight room photos named `IMG_6514.JPG` through `IMG_6521.JPG` followed by two sketches named `IMG_6522.JPG` and `IMG_6523.JPG`.

```sh
node prepare.mjs "/path/to/reference-folder"
npm run build
```

The resulting `assets/photos.json` and `index.html` both contain the images. Git ignores these files. Keep them private when using personal references.
