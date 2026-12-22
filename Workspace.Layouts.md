# Blender and Fusion workspaces

The workspace switcher changes the actual screen layout and interaction model. Both layouts operate on the same CAD document and viewport.

## Blender

The dark workspace has a viewport header, tool shelf, axis navigator, Outliner, Properties and a frame timeline. Use the mode menu or Tab to edit a mesh copy. Face selection, numeric transforms and extrusion operate on that copy. Export STL to keep mesh edits. The original solid feature document remains available through Generate. Timeline keyframes are session-only geometry previews and are not exported as animation.

## Fusion

The light workspace has a tabbed ribbon, grouped commands, Browser, orientation cube, navigation bar and design history. Sketch opens an XY rectangle/circle editor with numeric dimensions. Finish Sketch, then Extrude to create a solid feature. Browser and timeline entries select features for parameter editing. Box and cylinder can create, join or cut a body.

## References and scope

Visual organization follows the [Blender viewport regions](https://docs.blender.org/manual/en/latest/interface/window_system/regions.html) and [Autodesk Fusion interface guide](https://help.autodesk.com/cloudhelp/ENU/Fusion-GetStarted/files/GS-THE-FUSION-INTERFACE.htm). The [Fusion modeling walkthrough](https://help.autodesk.com/cloudhelp/ENU/Fusion-GetStarted/files/GS-WALKTHROUGH-DESIGN.htm) illustrates the Browser, ViewCube and timeline workflow.

This is an independently implemented subset. Blender's full mesh topology tools, animation export and modifier system, and Fusion's constraint solver, multi-body assemblies and full sketch history remain to be implemented. Fillet and chamfer currently apply to the whole solid.
