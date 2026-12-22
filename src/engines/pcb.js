import { Circuit } from '@tscircuit/core';
import { createElement } from 'react';
import { convertCircuitJsonToPcbSvg, convertCircuitJsonToSchematicSvg } from 'circuit-to-svg';

const kinds = new Set(['resistor', 'capacitor', 'inductor', 'led', 'diode', 'chip', 'pinheader']);
const identifier = s => typeof s === 'string' && /^[A-Za-z][A-Za-z0-9_]*$/.test(s);
const finite = n => typeof n === 'number' && Number.isFinite(n) && Math.abs(n) <= 1e5;
const mm = n => n + 'mm';

/** Build a circuit locally. Coordinates are board-centred millimetres. */
export async function evaluatePcb(document) {
  if (document?.schema !== 'geometry-compiler.pcb.v1' || !Array.isArray(document.parts) || !Array.isArray(document.nets))
    throw new Error('Expected a PCB design document.');
  if (document.parts.length > 150 || document.nets.length > 300) throw new Error('Board exceeds workspace size limits.');
  const { width, height } = document;
  if (!finite(width) || !finite(height) || width <= 0 || height <= 0) throw new Error('Invalid board size.');
  const names = new Set();
  const components = document.parts.map((p, i) => {
    if (!identifier(p.id) || names.has(p.id) || !kinds.has(p.type)) throw new Error('Invalid or duplicate part: ' + p.id);
    names.add(p.id);
    if (!finite(p.x) || !finite(p.y) || !finite(p.rotation ?? 0) || typeof p.footprint !== 'string' || !p.footprint)
      throw new Error('Invalid placement or footprint: ' + p.id);
    const props = {
      key: p.id, name: p.id, footprint: p.footprint, pcbX: mm(p.x), pcbY: mm(p.y),
      pcbRotation: (p.rotation ?? 0) + 'deg', schX: p.schX ?? (i % 4) * 4, schY: p.schY ?? -Math.floor(i / 4) * 3
    };
    if (p.type === 'resistor') props.resistance = p.value ?? '1k';
    if (p.type === 'capacitor') props.capacitance = p.value ?? '100nF';
    if (p.type === 'inductor') props.inductance = p.value ?? '1uH';
    if (p.type === 'chip') props.pinLabels = p.pinLabels || {};
    if (p.type === 'pinheader') { props.pinCount = p.pinCount ?? 2; props.rows = p.rows ?? 1; }
    return createElement(p.type, props);
  });
  const usedPins = new Set();
  const traces = [];
  const netNames = new Set();
  for (const net of document.nets) {
    if (!identifier(net.name) || netNames.has(net.name) || !Array.isArray(net.pins) || !net.pins.length)
      throw new Error('Invalid net.');
    netNames.add(net.name);
    for (const pin of net.pins) {
      if (typeof pin !== 'string' || !/^[A-Za-z][A-Za-z0-9_]*\.[A-Za-z][A-Za-z0-9_]*$/.test(pin) ||
          !names.has(pin.split('.')[0]) || usedPins.has(pin)) throw new Error('Invalid or repeated pin: ' + pin);
      usedPins.add(pin);
      traces.push(createElement('trace', { key: net.name + ':' + pin, from: pin, to: 'net.' + net.name }));
    }
  }
  const circuit = new Circuit();
  circuit.add(createElement('board', { width: mm(width), height: mm(height), autorouter: 'auto-local' }, ...components, ...traces));
  await circuit.renderUntilSettled();
  const circuitJson = circuit.getCircuitJson();
  const issues = circuitJson.filter(e => typeof e.type === 'string' && e.type.endsWith('_error'));
  return {
    circuitJson, issues,
    pcbSvg: convertCircuitJsonToPcbSvg(circuitJson),
    schematicSvg: convertCircuitJsonToSchematicSvg(circuitJson)
  };
}

/** Export the resolved Circuit JSON using the upstream Gerber converter. */
export async function exportGerbers(circuitJson) {
  const [{ convertCircuitJsonToGerberFiles }, { zipSync, strToU8 }] = await Promise.all([
    import('circuit-json-to-gerber'), import('fflate')
  ]);
  const files = convertCircuitJsonToGerberFiles(circuitJson);
  const archive = {};
  for (const [name, data] of Object.entries(files)) archive[name] = typeof data === 'string' ? strToU8(data) : data;
  return new Blob([zipSync(archive)], { type: 'application/zip' });
}
