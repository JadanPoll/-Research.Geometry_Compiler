import doc0 from "../../examples/cad/mounting-plate.json";
import doc1 from "../../examples/cad/bored-boss.json";
import doc2 from "../../examples/cad/angle-bracket.json";
import doc3 from "../../examples/cad/open-enclosure.json";
import doc4 from "../../examples/cad/stepped-shaft.json";
import doc5 from "../../examples/cad/extruded-profile.json";
import doc6 from "../../examples/pcb/led-indicator.json";
import doc7 from "../../examples/pcb/voltage-divider.json";
import doc8 from "../../examples/pcb/rc-low-pass.json";
export const catalog = [
  { ...{"id":"cad-mounting-plate","kind":"cad","title":"Mounting plate","description":"Boolean operations and parameterized hole spacing.","file":"examples/cad/mounting-plate.json"}, document: doc0 },
  { ...{"id":"cad-bored-boss","kind":"cad","title":"Bored boss","description":"A cylindrical part with a through bore.","file":"examples/cad/bored-boss.json"}, document: doc1 },
  { ...{"id":"cad-angle-bracket","kind":"cad","title":"Angle bracket","description":"Join two overlapping solids into an L bracket.","file":"examples/cad/angle-bracket.json"}, document: doc2 },
  { ...{"id":"cad-open-enclosure","kind":"cad","title":"Open enclosure","description":"Cut a cavity into a solid to form a box.","file":"examples/cad/open-enclosure.json"}, document: doc3 },
  { ...{"id":"cad-stepped-shaft","kind":"cad","title":"Stepped shaft","description":"Combine coaxial cylinders with different diameters.","file":"examples/cad/stepped-shaft.json"}, document: doc4 },
  { ...{"id":"cad-extruded-profile","kind":"cad","title":"Extruded profile","description":"Turn a closed polygon sketch into a solid.","file":"examples/cad/extruded-profile.json"}, document: doc5 },
  { ...{"id":"pcb-led-indicator","kind":"pcb","title":"LED indicator","description":"A header, resistor and LED connected in series.","file":"examples/pcb/led-indicator.json"}, document: doc6 },
  { ...{"id":"pcb-voltage-divider","kind":"pcb","title":"Voltage divider","description":"Two resistors and input/output headers.","file":"examples/pcb/voltage-divider.json"}, document: doc7 },
  { ...{"id":"pcb-rc-low-pass","kind":"pcb","title":"RC low-pass","description":"A resistor and capacitor form a first-order filter.","file":"examples/pcb/rc-low-pass.json"}, document: doc8 },
];
