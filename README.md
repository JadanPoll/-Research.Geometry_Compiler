# Geometry Compiler

A browser engineering workspace for practicing mechanical CAD and PCB design on an iPad or desktop. The solid CAD and PCB engines are reusable independently of the interface.

## Start

Use Node.js 22 or newer.

```sh
npm ci
npm run dev
```

Open the address printed by Vite. On the same network, use its network address from an iPad. Open **Solid CAD / PCB engines** from the landing page.

To produce a static site, run `npm run build` and serve `dist/` over HTTP or HTTPS. The manual **Build CAD and PCB workspace** GitHub Actions workflow produces a downloadable site artifact. Its optional publish input deploys to an already configured GitHub Pages site.

## Solid CAD

The engine uses Replicad and OpenCascade WASM in a worker. Edit a feature document, choose Generate and inspect the result. Export STEP or STL. STEP import creates an editable feature document containing the imported shape.

Features include boxes, cylinders, spheres, polygon/rectangle/circle sketch extrusion and revolution, union, subtraction, intersection, translation, rotation, scaling, fillets and chamfers. Feature IDs reference earlier features. Dimensions are millimetres and angles are degrees. A value such as `"$width"` references a parameter. `{"sub":["$width","$inset"]}` subtracts two values. Sketch profiles support explicit geometry and parameters. A general geometric constraint solver and interactive sketch editing remain future work.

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

Examples live in [src/examples](src/examples). Workers load the engines on demand. The CAD worker retains the OpenCascade runtime; the PCB worker retains the most recently generated board for export. A worker can be stopped to cancel work and release its memory.

## Earlier workspace

The original [mesh workspace](index.html) remains available for STL inspection, basic mesh edits, PCB practice, KiCad viewing and AI command review. Its mesh edits and the new solid feature documents are separate representations. [KiCanvas](vendor/kicanvas/NOTICE.md) remains a read-only viewer.

The project began with a maker-space STL task where prior modeling experience did not transfer immediately to Blender's controls. Future application-specific interfaces can invoke these engines and provide familiar controls.

## Further reading

- [Engineering engine roadmap](Engineering.Engines.md)
- [Browser engine study](Browser.Engine_Study.md)
- [Geometry research](Research.md)
