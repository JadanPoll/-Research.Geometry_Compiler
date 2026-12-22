# Engineering engines

The workspace should let a learner perform useful engineering operations across familiar interfaces. Build engines around the data and behavior each discipline needs. Add UI adapters once a representative operation works through a programmatic interface.

## Current baseline

| Area | Implemented | Gap |
|---|---|---|
| Mesh CAD | Triangle and polygon meshes, transforms, face extrusion, STL I/O | Parametric sketches, constraints, solid booleans, feature history, STEP |
| PCB | Two-pin parts, straight pad-to-pad traces, limited clearance/connectivity checks | Schematic/netlist editing, footprints, vias, layers, routing, full DRC, fabrication files |
| KiCad | Read-only KiCanvas viewer | Import into editable model and round-trip export |
| AI | Review packets and validated commands | Richer design intent and solver results in review packets |

## Main engines

| Engine | Operations and outputs | Candidate machinery | Priority |
|---|---|---|---|
| Geometry and CAD | Sketch constraints, features, solids, tessellation, measurements; editable model, STEP/STL | [Open CASCADE](https://dev.opencascade.org/), [Replicad](https://github.com/sgenoud/replicad), [JSketcher](https://github.com/xibyte/jsketcher) | First |
| Electronic design | Symbols, nets, footprints, placement, routing, rule checks; board and fabrication data | [tscircuit](https://github.com/tscircuit/tscircuit), [KiCanvas](https://github.com/theacodes/kicanvas) for viewing | First |
| Circuit simulation | DC operating point, AC and transient analysis from a netlist; voltages and currents | [ngspice](https://ngspice.sourceforge.io/docs.html), [WebSpice](https://github.com/jwt625/WebSpice) as a browser example | First |
| Digital logic | Events, clocks, state, RTL simulation and waveforms; traces and synthesized netlists | [DigitalJS](https://github.com/tilk/digitaljs), [Yosys](https://github.com/YosysHQ/yosys), [Yosys WASM](https://github.com/YosysHQ/yosysjs) | First for FPGA practice |
| Rigid-body dynamics | Bodies, joints, contacts, gravity and time steps; trajectories and contact data | [MuJoCo WASM](https://github.com/google-deepmind/mujoco/tree/main/wasm), [Rapier](https://www.rapier.rs/) | First for robotics or Unity-style scenes |
| Structural analysis | Mesh generation, materials, loads and boundary conditions; displacement and stress | [ONELAB](https://onelab.info/), [KoFEM](https://github.com/mkofler96/KoFEM) | Next |
| Manufacturing | Slicing, toolpaths, stock removal and machine-specific postprocessing; preview and output files | [Kiri:Moto](https://github.com/GridSpace/grid-apps), [jscut](https://github.com/tbfleming/jscut) | Next for maker-space work |
| Robotics and control | Forward/inverse kinematics, trajectories, feedback and state-space models; joint commands and response curves | [Orocos KDL](https://github.com/orocos/orocos_kinematics_dynamics), MuJoCo for dynamics | Next for robotics |
| FPGA implementation | RTL synthesis, technology mapping, placement, routing and timing; device-specific outputs | [Yosys](https://github.com/YosysHQ/yosys), [nextpnr](https://github.com/YosysHQ/nextpnr) | Extend digital logic when needed |
| Thermal, fluids and electromagnetics | Field models, material properties and boundary conditions; field distributions | [ONELAB](https://onelab.info/) with Gmsh/GetDP for suitable formulations | Specialized |

Candidate projects are research starting points. Browser builds, licenses, performance and supported formats need verification before integration. A desktop solver being open source does not guarantee a usable browser build.

## Shared infrastructure

- **Project and units** — stable entity IDs, explicit units, coordinate frames, references between board and enclosure, versioned serialization.
- **Numerics** — vectors, matrices, transforms, linear solves and time integration as needed. Reuse tested numerical libraries.
- **Execution** — asynchronous jobs, progress, cancellation and errors. Workers keep long calculations off the input thread. Load WASM modules on demand.
- **Rendering and inspection** — mesh, layers, selection, plots and waveforms. Rendering displays results and does not replace a solver.
- **Interchange** — preserve source artifacts and report unsupported features. STL lacks feature history and units; STEP, KiCad and HDL each carry different semantics.
- **Validation** — known-answer cases and representative exports. Record assumptions, solver version, tolerances and limits with results.

Keep domain models distinct. A PCB netlist, CAD boundary representation and rigid-body state can reference one another without sharing a universal geometry format.

## Development order

1. **CAD and PCB** — replace the initial practice models with useful editable designs. Demonstrate a dimensioned bracket and a routed board with independent export checks.
2. **Circuit simulation** — run a resistor divider and RC transient with a real solver. Compare against analytical results and expose invalid or missing models.
3. **Digital logic** — simulate a counter and a finite-state machine, then compare behavior with a synthesized netlist. Keep simulation and synthesis separate.
4. **Mechanical dynamics** — simulate a hinged assembly and a contact event. Add a robot arm trajectory when joint control is needed.
5. **Manufacturing and structural analysis** — slice a bracket and run a simple loaded beam with documented material properties, boundary conditions and mesh sensitivity.
6. **Specialized solvers** — add thermal, fluid, electromagnetic or device-specific FPGA flows when a project needs them.

Each engine should have a small programmatic example, inspectable inputs and outputs, a correctness check and an iPad latency/memory measurement before investing in a software-specific interface. Use established engine APIs where they fit. Avoid building every solver from scratch.

## Cross-domain demonstration

Design a small motorized mechanism. Model its bracket, place the controller PCB, check connector clearance, simulate the power circuit and joint motion, then export fabrication files. Record which steps require a more capable external tool. This exercise reveals gaps between engines early.
