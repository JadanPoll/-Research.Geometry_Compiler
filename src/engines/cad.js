/**
 * Parametric CAD feature evaluation. Dimensions are in mm, angles in degrees.
 * The caller supplies an initialized Replicad instance.
 */
export async function evaluateCad(rep, document) {
  if (document?.schema !== 'geometry-compiler.cad.v1' || !Array.isArray(document.features))
    throw new Error('Expected a CAD feature document.');
  if (document.features.length > 200) throw new Error('Too many features.');
  const values = document.parameters || {};
  const objects = new Map();
  const n = v => {
    if (v && typeof v === 'object' && Array.isArray(v.sub) && v.sub.length === 2) return n(v.sub[0]) - n(v.sub[1]);
    if (typeof v === 'string' && v.startsWith('$')) v = values[v.slice(1)];
    if (typeof v !== 'number' || !Number.isFinite(v) || Math.abs(v) > 1e6)
      throw new Error('Invalid dimension: ' + String(v));
    return v;
  };
  const positive = v => { const x = n(v); if (x <= 0) throw new Error('Dimension must be positive.'); return x; };
  const point = (p, size = 3) => {
    if (!Array.isArray(p) || p.length !== size) throw new Error('Invalid point.');
    return p.map(n);
  };
  const get = id => {
    if (!objects.has(id)) throw new Error('Unknown feature: ' + id);
    return objects.get(id);
  };
  const plane = f => f.plane || 'XY';
  const sketch = f => {
    const p = plane(f);
    if (!['XY', 'XZ', 'YZ', 'YX', 'ZX', 'ZY'].includes(p)) throw new Error('Invalid sketch plane.');
    const z = n(f.offset ?? 0);
    if (f.profile === 'rectangle') return rep.drawRectangle(positive(f.width), positive(f.height)).sketchOnPlane(p, z);
    if (f.profile === 'circle') return rep.drawCircle(positive(f.radius)).sketchOnPlane(p, z);
    if (f.profile === 'polygon') {
      if (!Array.isArray(f.points) || f.points.length < 3 || f.points.length > 2000) throw new Error('Invalid polygon.');
      const pts = f.points.map(q => point(q, 2));
      let pen = rep.draw(pts[0]);
      for (const q of pts.slice(1)) pen = pen.lineTo(q);
      return pen.close().sketchOnPlane(p, z);
    }
    throw new Error('Unknown profile.');
  };
  try {
  for (const f of document.features) {
    if (!f || typeof f.id !== 'string' || !/^[A-Za-z][\w-]*$/.test(f.id) || objects.has(f.id))
      throw new Error('Feature IDs must be unique.');
    try {
      let shape;
      switch (f.op) {
        case 'box': {
          const p = point(f.origin || [0, 0, 0]);
          shape = rep.makeBox(p, [p[0] + positive(f.width), p[1] + positive(f.depth), p[2] + positive(f.height)]);
          break;
        }
        case 'cylinder': shape = rep.makeCylinder(positive(f.radius), positive(f.height), point(f.origin || [0,0,0]), point(f.direction || [0,0,1])); break;
        case 'importStep': {
          if (typeof f.base64 !== 'string' || f.base64.length > 28000000) throw new Error('Invalid STEP data.');
          const bytes = Uint8Array.from(atob(f.base64), c => c.charCodeAt(0));
          shape = await rep.importSTEP(new Blob([bytes])); break;
        }
        case 'sphere': shape = rep.makeSphere(positive(f.radius)); break;
        case 'extrude': shape = sketch(f).extrude(n(f.distance)); break;
        case 'revolve': shape = sketch(f).revolve(point(f.axis || [0,1,0]), { angle: n(f.angle ?? 360), origin: point(f.origin || [0,0,0]) }); break;
        case 'union': shape = get(f.a).fuse(get(f.b)); break;
        case 'subtract': shape = get(f.a).cut(get(f.b)); break;
        case 'intersect': shape = get(f.a).intersect(get(f.b)); break;
        case 'translate': shape = get(f.source).translate(point(f.vector)); break;
        case 'rotate': shape = get(f.source).rotate(n(f.angle), point(f.origin || [0,0,0]), point(f.axis || [0,0,1])); break;
        case 'scale': shape = get(f.source).scale(positive(f.factor), point(f.origin || [0,0,0])); break;
        case 'fillet': shape = get(f.source).fillet(positive(f.radius)); break;
        case 'chamfer': shape = get(f.source).chamfer(positive(f.distance)); break;
        default: throw new Error('Unknown operation: ' + f.op);
      }
      objects.set(f.id, shape);
    } catch (error) { throw new Error(f.id + ': ' + (error.message || String(error))); }
  }
  const result = get(document.output || document.features.at(-1)?.id);
    const mesh = result.mesh({ tolerance: 0.15, angularTolerance: 0.25 });
    return {
      mesh: { vertices: mesh.vertices, triangles: mesh.triangles },
      step: result.blobSTEP(),
      stl: result.blobSTL({ binary: true }),
      statistics: { vertices: mesh.vertices.length / 3, triangles: mesh.triangles.length / 3 }
    };
  } finally {
    // Replicad wraps OpenCascade allocations. Release feature shapes after export.
    for (const shape of new Set(objects.values())) { try { shape.delete(); } catch {} }
  }
}
