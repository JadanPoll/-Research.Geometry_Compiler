# Minimum useful engineering workspace

The goal is to open a design, make a meaningful change, inspect it, and carry it into a real tool. The browser workspace currently generates solid feature documents and automatically routed PCB designs.

## In this revision

- [Examples](examples) are editable CAD and PCB JSON documents. The gallery opens and generates a design, and each example has a link using `#example=<id>`. The LED indicator enclosure pack connects a PCB and an enclosure as one practice project.
- [Command registry](src/controls/commands.js) defines operations independently of toolbar labels and key bindings. Blender and Fusion workspaces expose a subset of commands through distinct layouts. Navigation and custom toolbar/keymap settings are saved locally.
- The Shop floor is a spatial practice scene with lightweight 3D machine models, tap-to-approach navigation, floor waypoints, and tactile control panels for a bandsaw, assembly bench, Voron-style printer, and enclosed laser. Its controls teach recognition and setup sequence; they do not connect to hardware or generate machine output.
- Two-finger drag pans and pinch zooms. Trackpad scrolling pans. Choose mouse-wheel mode for wheel zoom. In the 3D view, one-finger drag orbits. The PCB and schematic views support pan and zoom.
- Solid move, rotate and uniform scale append editable features. Rotation and scale use the generated model's bounding-box center. Document edits support undo and redo through the command layer.
- Standard 3D views and perspective/orthographic projection are available under Views.

## Current interaction tools

Fusion supports interactive XY profiles and extrusion previews. Blender supports vertex, edge and face selection, box selection, modal transforms, extrusion, inset and limited bevel on a mesh copy. The KiCad-style workspace supports component placement and net editing.

## Remaining priorities

| Priority | Capability | Why it matters |
|---|---|---|
| 1 | Interactive sketching and dimensions | Extend the current XY sketch tools with geometric constraints and sketches on selected faces. |
| 1 | Geometry selection and direct editing | Extend direct mesh editing with more topology operations and selected-edge solid fillets or chamfers. |
| 1 | PCB editing and verification | Move parts, route and edit copper, manage layers and inspect electrical and design-rule violations. Current generation relies on automatic routing. |
| 1 | Interoperability | Preserve editable design intent where possible. STEP and STL export geometry, while KiCad import/export needs a real editable board and schematic path. |
| 2 | Expanded UI adapters | Extend the existing Blender and Fusion layouts with richer selection modes, modal previews and contextual toolbars. |
| 2 | Reliable touch selection | Add selection handles, clearer hit targets and an explicit selection mode before adding complex gestures. |
| 1 | Fabrication workflow engine | Connect project artifacts to real slicer/CAM outputs, machine profiles and inspectable job states. The current Shop floor is a spatial mock; it has no G-code, laser toolpath, machine physics or hardware connection. |
| 1 | Cross-domain project packs | Model links, fit assumptions and revision relationships between CAD, PCB, fabrication and shop operations instead of opening unrelated documents. |
| 2 | Project recovery | Persist named projects and revisions locally, with import/export and clear handling when browser storage is evicted. |

Keep the engine, selection state, command semantics and UI adapters separate. A new interface can expose existing operations immediately; a missing operation still requires engine work.
