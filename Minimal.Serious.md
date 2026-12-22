# Minimum useful engineering workspace

The goal is to open a design, make a meaningful change, inspect it, and carry it into a real tool. The browser workspace currently generates solid feature documents and automatically routed PCB designs.

## In this revision

- [Examples](examples) are editable CAD and PCB JSON documents. The gallery opens and generates a design, and each example has a link using `#example=<id>`.
- [Command registry](src/controls/commands.js) defines operations independently of toolbar labels and key bindings. Blender- and Fusion-inspired presets expose a subset of commands. Navigation and custom toolbar/keymap settings are saved locally.
- Two-finger drag pans and pinch zooms. Trackpad scrolling pans. Choose mouse-wheel mode for wheel zoom. In the 3D view, one-finger drag orbits. The PCB and schematic views support pan and zoom.
- Solid move, rotate and uniform scale append editable features. Rotation and scale use the generated model's bounding-box center. Document edits support undo and redo through the command layer.
- Standard 3D views and perspective/orthographic projection are available under Views.

## Remaining priorities

| Priority | Capability | Why it matters |
|---|---|---|
| 1 | Interactive sketching and dimensions | Draw profiles, constrain them, and edit dimensions without editing JSON. Begin with lines, circles, rectangles and coincident/horizontal/vertical constraints. |
| 1 | Geometry selection and direct editing | Select faces and edges, then extrude, fillet or chamfer the selection. Current solid transforms affect the entire output. |
| 1 | PCB editing and verification | Move parts, route and edit copper, manage layers and inspect electrical and design-rule violations. Current generation relies on automatic routing. |
| 1 | Interoperability | Preserve editable design intent where possible. STEP and STL export geometry, while KiCad import/export needs a real editable board and schematic path. |
| 2 | Integrated UI adapters | Bind richer Blender or Fusion interaction sequences to the same commands, including selection modes, modal previews and contextual toolbars. Current presets cover only the implemented commands. |
| 2 | Reliable touch selection | Add selection handles, clearer hit targets and an explicit selection mode before adding complex gestures. |
| 2 | Project recovery | Persist named projects and revisions locally, with import/export and clear handling when browser storage is evicted. |

Keep the engine, selection state, command semantics and UI adapters separate. A new interface can expose existing operations immediately; a missing operation still requires engine work.
