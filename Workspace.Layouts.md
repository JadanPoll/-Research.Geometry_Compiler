# Blender, Fusion and KiCad workspaces

The workspace switcher changes the layout and controls while sharing the CAD and PCB documents. Switching between CAD and PCB restores the last document for that mode during the session.

## Blender

The dark workspace has a viewport header, tool shelf, axis navigator, Outliner, Properties and a frame timeline. Press Tab or choose Edit Mesh Copy to edit a tessellated copy. Use 1, 2 and 3 for vertex, edge and face selection. Shift adds to the selection, B selects a box, and A selects all. G, R and S move, rotate and scale. Use X, Y or Z to constrain transforms, type a value and press Enter to confirm, or press Escape to cancel. E extrudes faces, I insets a face, and Ctrl+B bevels an edge.

The editor joins adjacent coplanar triangles when their boundary forms a single loop. Inset supports a convex planar face and bevel supports one manifold edge where a planar cut will not remove unrelated geometry. Mesh edits export as STL. Generate restores the solid document. Timeline keyframes are session-only previews.

## Fusion

The light workspace has a ribbon, Browser, orientation cube, navigation bar and Design History. Sketch on the XY plane with rectangles, circles or closed line profiles. Snap to the grid and existing points, enter dimensions, or pan and zoom the sketch. Finish Sketch, choose Extrude, and drag the handle or enter a distance. New body, Join and Cut use the solid engine. Double-click an extrusion in Design History to edit its sketch.

The sketch workspace supports numeric dimensions and snapping. It has no general geometric constraint solver. Sketches on arbitrary faces and assembly joints remain future work.

## KiCad

The workspace follows the [KiCad schematic editor](https://docs.kicad.org/en/eeschema/eeschema.html) and [PCB editor](https://docs.kicad.org/en/pcbnew/pcbnew.html) organization. Switch between Schematic Editor and PCB Editor, select components or nets in the Design Manager, and edit placement, values, footprints or connections in Properties. Board Setup changes board dimensions. Engine checks show issues returned by the PCB engine.

The PCB engine uses automatic routing. Manual track routing, layer editing, a complete electrical/design-rule checker and KiCad file round trips remain future work. Review fabrication outputs independently before ordering a board.

## Practice

Open Examples and choose the angle bracket. In Fusion, redraw its L profile with Line, finish the sketch and extrude it. Double-click the extrusion in Design History to revise the profile. In Blender, enter mesh editing and practice selecting and modifying the resulting geometry. The example guide is also available in the Examples panel.
