export const mountingPlate = {
  schema: 'geometry-compiler.cad.v1',
  parameters: { width: 60, depth: 36, thickness: 5, holeRadius: 2.2, inset: 6 },
  features: [
    { id: 'plate', op: 'box', width: '$width', depth: '$depth', height: '$thickness' },
    { id: 'hole', op: 'cylinder', radius: '$holeRadius', height: 20, origin: ['$inset','$inset',-5] },
    { id: 'hole2', op: 'translate', source: 'hole', vector: [{sub:[{sub:['$width','$inset']},'$inset']},0,0] },
    { id: 'hole3', op: 'translate', source: 'hole', vector: [0,{sub:[{sub:['$depth','$inset']},'$inset']},0] },
    { id: 'hole4', op: 'translate', source: 'hole', vector: [{sub:[{sub:['$width','$inset']},'$inset']},{sub:[{sub:['$depth','$inset']},'$inset']},0] },
    { id: 'pair1', op: 'subtract', a: 'plate', b: 'hole' },
    { id: 'pair2', op: 'subtract', a: 'pair1', b: 'hole2' },
    { id: 'pair3', op: 'subtract', a: 'pair2', b: 'hole3' },
    { id: 'finished', op: 'subtract', a: 'pair3', b: 'hole4' }
  ],
  output: 'finished'
};
export const roundBoss = {
  schema: 'geometry-compiler.cad.v1',
  parameters: { radius: 12, bore: 3, height: 18 },
  features: [
    { id: 'body', op: 'cylinder', radius: '$radius', height: '$height' },
    { id: 'bore', op: 'cylinder', radius: '$bore', height: '$height' },
    { id: 'finished', op: 'subtract', a: 'body', b: 'bore' }
  ], output: 'finished'
};
