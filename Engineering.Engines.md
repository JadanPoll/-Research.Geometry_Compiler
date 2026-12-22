# Engineering engines

Prioritize capabilities that support frequent practice and hackathon projects. Reuse existing engines where they already solve the problem. Develop the shared adapters and missing operations that make the workspace useful on an iPad.

## Active tracks

| Track | First useful capability | Candidate machinery |
|---|---|---|
| Mechanical CAD | Dimensioned sketches, constraints, features, solid operations, STEP/STL export | [Replicad](https://github.com/sgenoud/replicad), [JSketcher](https://github.com/xibyte/jsketcher), Open CASCADE |
| PCB design | Editable symbols, nets, footprints, placement, routing, rule checks and fabrication files | [tscircuit](https://github.com/tscircuit/tscircuit); [KiCanvas](https://github.com/theacodes/kicanvas) for read-only KiCad inspection |
| Manufacturing | Import and inspect meshes, slice a part, preview layers and toolpaths, export printer-specific G-code | [Kiri:Moto](https://github.com/GridSpace/grid-apps); investigate CNC and laser workflows after printing |
| Animation and game programming | Scene objects, transforms, keyframes, interpolation, timelines, shaders, particles, input and a game loop | [Babylon.js](https://github.com/BabylonJS/Babylon.js), [PlayCanvas](https://github.com/playcanvas/engine), [three.js](https://threejs.org/) |

The [solid and PCB engines](src/engines) now integrate Replicad/OpenCascade and tscircuit. The earlier mesh editor and PCB practice board remain available. The KiCanvas integration is read-only. Interactive sketch constraints, manual copper editing and full KiCad round trips remain open.

## Animation and games

Start with a small scene that can be edited and played. Support keyframes for position, rotation and scale, then add a particle emitter with lifetime, velocity, color and size curves. A shader and material interface opens a broad range of visual effects. Add input, object spawning and simple collision queries for playable examples.

Babylon.js documents GPU particles using WebGL 2 transform feedback, with feature limitations. Check the actual iPad browser and provide a lower-cost fallback. Compare existing engines on the same scene before choosing one. Procedural animation and AI-authored scene commands can use the same timeline. Generating video with a large model is outside the initial scope.

## Reuse existing specialist tools

| Capability | Decision |
|---|---|
| Circuit simulation | Use [Falstad/CircuitJS](https://github.com/pfalstad/circuitjs1) for standalone practice. Consider an adapter only if passing a design between tools becomes useful. |
| Digital logic | Use existing [DigitalJS](https://github.com/tilk/digitaljs) and [Yosys](https://github.com/YosysHQ/yosys) workflows. Revisit integration when a concrete FPGA exercise needs it. |
| Structural analysis | Keep [ONELAB](https://onelab.info/) and [KoFEM](https://github.com/mkofler96/KoFEM) as candidates. Add a solver when a design needs stress or deformation results. |
| General physics | Defer a standalone physics engine. Add collision and motion support within the game track as needed. |
| Specialized fields | Defer fluids, electromagnetics, thermal analysis and other specialized solvers until a project demands them. |

## Development order

1. **Mechanical CAD** — create and revise a dimensioned bracket with holes. Preserve editable parameters and export a printable mesh.
2. **PCB design** — create a small board from a schematic, route it and inspect fabrication outputs. Track unsupported features explicitly.
3. **Manufacturing** — slice the bracket for a selected printer profile, inspect the layers and export a toolpath. Verify the profile and preview before using machine instructions.
4. **Animation and games** — animate an object, emit particles, add input and build a small playable scene. Reuse a browser engine and measure interaction latency on iPad.

Develop these as independent capabilities. The order can change when a useful project exposes a better opportunity.

## Shared machinery

- Versioned project files with stable IDs, explicit units and coordinate frames.
- Operations callable without a UI, with undo and reviewable AI commands.
- On-demand engine loading, background jobs for expensive work and clear error reporting.
- Rendering and inspection for geometry, PCB layers, toolpaths and animation.
- Import/export that preserves source data and reports unsupported features.

Keep CAD solids, PCB connectivity and animation scene state separate. Link them through explicit references and transforms. Optimize only after measuring representative tasks on the target device.
