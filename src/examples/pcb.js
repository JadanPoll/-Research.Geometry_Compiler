export const ledBoard = {
  schema: 'geometry-compiler.pcb.v1',
  width: 40, height: 25,
  parts: [
    { id: 'J1', type: 'pinheader', footprint: 'pinrow2', pinCount: 2, x: -14, y: 0, schX: -4, schY: 0 },
    { id: 'R1', type: 'resistor', value: '330', footprint: '0805', x: 0, y: 4, schX: 0, schY: 2 },
    { id: 'D1', type: 'led', footprint: '0603', x: 10, y: 0, schX: 4, schY: 0 }
  ],
  nets: [
    { name: 'VCC', pins: ['J1.pin1', 'R1.pin1'] },
    { name: 'LED', pins: ['R1.pin2', 'D1.anode'] },
    { name: 'GND', pins: ['D1.cathode', 'J1.pin2'] }
  ]
};
