# Browser engine study

## Purpose

At a maker space, an unfamiliar Blender interface interrupted a task with an STL. The first goal is to open a file anywhere, practice transferable controls and preserve edits. Later software modes can reuse operations where their semantics match.

## Working implementations to inspect

| Source | Evidence and next question |
|---|---|
| [KiCanvas development](https://kicanvas.org/development/) | Its documented separation of KiCad models, graphics, painters and viewers makes it a strong example of UI-independent viewing. It uses Canvas/WebGL and has no runtime dependencies. Which draw operations are cached during pan and zoom? |
| [KiCanvas embedding](https://kicanvas.org/embedding/) | The documented custom elements accept inline sources. The bundled viewer is loaded on demand here. The API is described as alpha. |
| [Cascade Studio](https://github.com/zalo/CascadeStudio) | Documents a reusable CAD engine, worker initialization and an agent API. Compare exact solid modeling with the mesh editing needed for Blender-style tasks. |
| [tscircuit](https://github.com/tscircuit/tscircuit) | A candidate for real schematic and PCB generation and fabrication exports. Investigate its circuit representation and browser execution before replacing the practice board. |
| [Blender keymaps](https://docs.blender.org/manual/en/latest/interface/keymap/index.html) | Keymaps vary. Check the chosen version and mode before adding bindings. |

These are documented capabilities. This project has not benchmarked the upstream engines against one another.

## AI Pill investigation

Use [AI Pill](https://github.com/JadanPoll/Frontier.Intelligence_OS/blob/main/Userscript.AI_Pill.user.js) on a public demo or documentation page. Inspect sources and resources first. This plan is for the KiCanvas documentation origin and does not establish how its separate demo renders.

```json
{
  "origin": "https://kicanvas.org",
  "description": "Locate browser viewer resources before studying rendering",
  "operations": [
    {"op":"sources"},
    {"op":"resources"}
  ]
}
```

On the actual viewer, record a pan and zoom interaction with a bounded recording. Use the observed origin in the plan. Snapshot eligible source only if the question needs it, then search the retained index for rendering and buffer operations. Source hits alone do not prove those operations execute during the gesture. Browser CORS and the tool's source permissions still apply.

For public source repositories, read the relevant source directly. Record the commit, file, function, observed behavior and unresolved questions in [FKEN.REA_CaseStudies](https://github.com/JadanPoll/FKEN.REA_CaseStudies) when a concrete investigation warrants a case study.

## Current runtime decisions

- Render only after an edit or camera change. Coalesce requests with requestAnimationFrame.
- Upload geometry after edits. Camera movement updates uniforms and reuses GPU buffers.
- Keep the selected face in a separate small buffer. Selection avoids rebuilding the entire mesh.
- Cap device pixel ratio at 2 to bound the viewport's pixel workload.
- Load KiCanvas only when a KiCad file is opened. Its original license is included.
- Keep operations independent of input bindings so an AI command and a keyboard command can share the same implementation.

## Next measurements

Compare input-to-present latency, memory and frame times on an actual iPad with small and large STL files. The current CPU metrics exclude GPU execution and display latency. Check whether picking, mesh rebuilds or rendering dominates before adding workers or WASM. Compare browser behavior with Blender for a representative face extrusion and numeric transform. Record differences in selection and topology.
