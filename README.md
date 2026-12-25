# Geometry Compiler

A browser engineering workspace for practicing mechanical CAD and PCB design on an iPad or desktop. The solid CAD and PCB engines are reusable independently of the interface.

## Source of truth

The browser entrypoints are generated from the source files. Edit the shell, workspace, and interaction modules; then run `npm run package:portable` to regenerate `portable.html` and the `engines.html` compatibility entry. The build keeps the interaction list, version badge, and launch path together and fails if a required shell insertion point is missing. Do not hand-edit the generated HTML.

## Start in the browser

Open [portable.html](portable.html) through [GitHub HTML Preview](https://htmlpreview.github.io/?https://github.com/JadanPoll/Frontier.Engineers_Workshop/blob/main/portable.html). This third-party preview service fetches the public HTML and runs it in your browser. Alternatively, download `portable.html` from GitHub and open it in a browser, or serve the repository through GitHub Pages. GitHub's normal file view displays HTML source.

No Node.js, npm, desktop or local installation is required to use the portable page. The first CAD or PCB generation downloads its engine on demand. Internet access is required for the runtime assets unless the HTML and `portable/runtime/` are served together. Current browsers need WebGL, WebAssembly, module workers and gzip decompression support. Local-file and preview-service restrictions vary by browser; GitHub Pages over HTTPS is the most reliable option.

For GitHub Pages, set the repository's Pages source to **Deploy from a branch**, **main**, **/(root)**. The page will then be at `https://jadanpoll.github.io/Frontier.Engineers_Workshop/portable.html`. The optional build workflow also supports deployment to an already configured Pages site.

## Workspaces

The portable page opens a Blender-style workspace with a dark viewport, tool shelf, Outliner, Properties and frame timeline. Switch to Fusion for the light ribbon, Browser, ViewCube, navigation bar and feature history. The switch preserves the current design. **Shop floor** opens a separate low-poly 3D workroom: tap a machine to move toward it, tap floor points to walk across the room, and manipulate physical-style controls from the sidebar. The sidebar mirrors live readouts onto the selected machine's panel, so its on-device interface changes with your inputs. The shop floor uses lightweight native meshes: the printer, bandsaw, laser cutter and bench show working mechanical details, with the bandsaw fence and printer carriage moving from their practice controls. The printer also offers an on-demand interactive VORON Trident assembly viewer.

[Workspace layouts](Workspace.Layouts.md) describes the implemented workflows, visual references and limits. The layouts share the CAD engine and command layer. Blender mesh editing works on an STL copy. Fusion sketching currently supports XY rectangles and circles.

## Examples and controls

Expand **Examples** to open one of nine CAD and PCB designs. The gallery links to editable [JSON files](examples/README.md) and supports links such as `portable.html#example=cad-mounting-plate` on a hosted page.

Use the workspace switcher to change the layout. Open **Preferences** to choose Blender- or Fusion-style controls, switch between trackpad and mouse-wheel navigation, customize toolbar labels and keyboard bindings, or enable the opt-in **Precision touch pointer**. It moves a visible cursor at adjustable relative speed; tap to pick and enable drag lock for a precise drag. Two-finger pan and pinch remain unchanged. The workspace version badge checks the current `main` release and opens the latest portable page when it detects a newer version. The command registry is in [src/controls/commands.js](src/controls/commands.js).

The presets cover a subset of those applications. See [Minimum useful engineering workspace](Minimal.Serious.md) for the remaining engine and interface work.

## Open files from GitHub

Expand **GitHub repository** and paste a public repository, folder or file URL. Browse directories, inspect source, preview STL, open supported CAD/PCB JSON and STEP files, or download a file. HTML can be rendered explicitly in a sandboxed frame. Repository content is read at a resolved commit. The browser does not modify repositories or run source files automatically.

A hosted portable page also accepts `?repo=` followed by a URL-encoded GitHub URL. For ambiguous branch names, add `?ref=branch` to the GitHub URL. GitHub API rate limits apply. Private repositories and files larger than 20 MB are outside the current browser workflow.

Use **Open file** for local STL, STEP or supported JSON. STL is a mesh preview; STEP and feature documents use the solid engine. Save downloads locally or commit them through GitHub's own interface.

## Portable runtime

The launcher embeds its interface and loads content-addressed, gzip-compressed runtime parts from [portable/runtime](portable/runtime). It verifies size and, where Web Crypto is available, SHA-256. The runtime is versioned with the source and can be hosted alongside the page. Keep older content-addressed parts if existing downloaded launchers must keep working.

The architecture follows the GitHub-backed asset loading used in [Frontier.FPGAS_and_ASICs](https://github.com/JadanPoll/Frontier.FPGAS_and_ASICs/blob/main/FINAL/index.html). Related approaches include [GitHub HTML Preview](https://github.com/htmlpreview/htmlpreview.github.com) and the [GitHub repository contents API](https://docs.github.com/en/rest/repos/contents). Third-party licenses are in [portable/THIRD_PARTY_NOTICES.md](portable/THIRD_PARTY_NOTICES.md).

## Maintainer build

The optional build uses Node.js 22+ and npm. To regenerate the portable runtime after changing an engine:

```sh
npm ci
npm run build
npm run package:portable
```

Commit the updated `portable.html` and `portable/runtime/` alongside source changes. For interface-only changes, run `node src/portable/build.mjs` after installing maintainer dependencies. The regular Vite build copies the committed portable files into `dist/`.

## Solid CAD

The engine uses Replicad and OpenCascade WASM in a worker. Edit a feature document, choose Generate and inspect the result. Export STEP or STL. STEP import creates an editable feature document containing the imported shape.

Features include boxes, cylinders, spheres, polygon/rectangle/circle sketch extrusion and revolution, union, subtraction, intersection, translation, rotation, scaling, fillets and chamfers. Feature IDs reference earlier features. Dimensions are millimetres and angles are degrees. A value such as `"$width"` references a parameter. `{"sub":["$width","$inset"]}` subtracts two values. Sketch profiles support explicit geometry and parameters. Interactive XY sketches support rectangles, circles, closed line profiles, dimensions, snapping and extrusion. A general geometric constraint solver remains future work.

## PCB design

The engine uses tscircuit to resolve components, nets, placement and local autorouting. Edit the board document to change component values, footprints, positions, rotations and connections. The workspace displays schematic and board SVGs and reports errors from Circuit JSON. Export Circuit JSON or a Gerber/Excellon ZIP after reviewing the design. Gerber export is disabled when the engine reports errors.

Supported component kinds are resistor, capacitor, inductor, LED, diode, chip and pin header. Use tscircuit footprint names and pin names. Chip documents may supply `pinLabels`. Routing is currently automatic. Interactive copper editing and KiCad round-trip editing remain future work. Inspect all fabrication layers, drill files and component specifications before ordering.

## Engine interfaces

| Module | Interface |
|---|---|
| [CAD](src/engines/cad.js) | `await evaluateCad(initializedReplicad, document)` returns mesh data, STEP and STL blobs, and statistics |
| [PCB](src/engines/pcb.js) | `await evaluatePcb(document)` returns Circuit JSON, SVGs and reported issues |
| [PCB export](src/engines/pcb.js) | `await exportGerbers(circuitJson)` returns a ZIP blob |
| [Worker client](src/engines/client.js) | `new EngineClient('cad' \| 'pcb')`; call `request(document)` or `stop()` |

Example documents live in [examples](examples), with the gallery catalog in [src/examples](src/examples). Workers load the engines on demand. The CAD worker retains the OpenCascade runtime; the PCB worker retains the most recently generated board for export. A worker can be stopped to cancel work and release its memory.

## Earlier workspace

The original [mesh workspace](index.html) remains available for STL inspection, basic mesh edits, PCB practice, KiCad viewing and AI command review. Its mesh edits and the new solid feature documents are separate representations. [KiCanvas](vendor/kicanvas/NOTICE.md) remains a read-only viewer.

The project began with a maker-space STL task where prior modeling experience did not transfer immediately to Blender's controls. Future application-specific interfaces can invoke these engines and provide familiar controls.

## Workspace controls

See [Blender, Fusion and KiCad workspaces](Workspace.Layouts.md) for selection, shortcuts, sketch editing and the bracket exercise. The KiCad-style workspace supports component and net editing. Routing remains automatic.

## Further reading

- [Engineering engine roadmap](Engineering.Engines.md)
- [Browser engine study](Browser.Engine_Study.md)
- [Geometry research](Research.md)
