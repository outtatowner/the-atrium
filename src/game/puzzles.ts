import { computeMaxRadius, DEFAULT_ROTATION_ANGLES } from './math4d';
import { ColorChannel, Facet, PuzzleDefinition } from './types';

export const COLOR_CHANNELS: ColorChannel[] = [
  { id: 1, name: 'Covalent Blue', shortName: 'Blue', hex: '#00F0FF', frequency: 264.0 },
  { id: 2, name: 'Carbon Terra', shortName: 'Terra', hex: '#E07A5F', frequency: 316.8 },
  { id: 3, name: 'Silicon Green', shortName: 'Green', hex: '#00FF41', frequency: 396.0 },
  { id: 4, name: 'Banach Gold', shortName: 'Gold', hex: '#FFD700', frequency: 528.0 },
  { id: 5, name: 'Crisis Red', shortName: 'Red', hex: '#FF3131', frequency: 639.0 },
  { id: 6, name: 'Indigo Projection', shortName: 'Indigo', hex: '#818CF8', frequency: 741.0 },
  { id: 7, name: 'Trigono Rose', shortName: 'Rose', hex: '#EC4899', frequency: 852.0 },
  { id: 8, name: 'sNaN Purple', shortName: 'Purple', hex: '#A855F7', frequency: 963.0 },
];

export const COLOR_MAP: Record<number, ColorChannel> = Object.fromEntries(
  COLOR_CHANNELS.map((c) => [c.id, c])
);

function generateKleinResonator(): Facet[] {
  const facets: Facet[] = [];
  const layersCount = 15;
  const sectorsCount = 62;
  const colors = [3, 8, 6, 1];

  for (let l = 0; l < layersCount; l++) {
    const innerR = l * 45;
    const outerR = (l + 1) * 45;

    for (let s = 0; s < sectorsCount; s++) {
      const a1 = (s * 2 * Math.PI) / sectorsCount;
      const a2 = ((s + 1) * 2 * Math.PI) / sectorsCount;
      const u = (s + 0.5) * ((2 * Math.PI) / sectorsCount);

      const zInner = 30 * Math.cos(u);
      const wInner = 30 * Math.sin(u);
      const zOuter = 60.75 * Math.cos(u);
      const wOuter = 60.75 * Math.sin(u);

      facets.push({
        id: `kr_l${l}_s${s}`,
        colorId: colors[(s + l) % 4],
        vertices: [
          { x: innerR * Math.cos(a1), y: innerR * Math.sin(a1), z: zInner, w: wInner },
          { x: outerR * Math.cos(a1), y: outerR * Math.sin(a1), z: zOuter, w: wOuter },
          { x: outerR * Math.cos(a2), y: outerR * Math.sin(a2), z: zOuter, w: wOuter },
          { x: innerR * Math.cos(a2), y: innerR * Math.sin(a2), z: zInner, w: wInner },
        ],
      });
    }
  }
  return facets;
}

function generateHyperMandala(): Facet[] {
  const facets: Facet[] = [];
  const layers = [
    { radius: 25, sectors: 12, zOffset: -20, wOffset: 10, colorGroup: [4, 6] },
    { radius: 55, sectors: 24, zOffset: 10, wOffset: -30, colorGroup: [1, 3, 7] },
    { radius: 95, sectors: 36, zOffset: -40, wOffset: 50, colorGroup: [2, 5, 8] },
    { radius: 140, sectors: 48, zOffset: 60, wOffset: -20, colorGroup: [1, 2, 3, 4, 5, 6, 7, 8] },
    { radius: 190, sectors: 60, zOffset: -80, wOffset: 80, colorGroup: [1, 3, 4, 6, 7] },
  ];

  layers.forEach((layer, layerIdx) => {
    const innerR = layerIdx === 0 ? 0 : layers[layerIdx - 1].radius;
    const outerR = layer.radius;
    for (let i = 0; i < layer.sectors; i++) {
      const a1 = (i * 2 * Math.PI) / layer.sectors;
      const a2 = ((i + 1) * 2 * Math.PI) / layer.sectors;
      const colorId = layer.colorGroup[(i + layerIdx) % layer.colorGroup.length];
      facets.push({
        id: `hm_l${layerIdx}_s${i}`,
        colorId,
        vertices: [
          {
            x: innerR * Math.cos(a1),
            y: innerR * Math.sin(a1),
            z: layer.zOffset * 0.5,
            w: layer.wOffset * 0.3,
          },
          {
            x: outerR * Math.cos(a1),
            y: outerR * Math.sin(a1),
            z: layer.zOffset,
            w: layer.wOffset,
          },
          {
            x: outerR * Math.cos(a2),
            y: outerR * Math.sin(a2),
            z: layer.zOffset,
            w: layer.wOffset,
          },
          {
            x: innerR * Math.cos(a2),
            y: innerR * Math.sin(a2),
            z: layer.zOffset * 0.5,
            w: layer.wOffset * 0.3,
          },
        ],
      });
    }
  });

  const spikeCount = 36;
  for (let i = 0; i < spikeCount; i++) {
    const a = (i * 2 * Math.PI) / spikeCount;
    const aLeft = a - (Math.PI / spikeCount) * 0.7;
    const aRight = a + (Math.PI / spikeCount) * 0.7;
    facets.push({
      id: `hm_spike_${i}`,
      colorId: ((i * 3 + 1) % 8) + 1,
      vertices: [
        { x: 190 * Math.cos(aLeft), y: 190 * Math.sin(aLeft), z: -100, w: 50 },
        { x: 235 * Math.cos(a), y: 235 * Math.sin(a), z: 120, w: -80 },
        { x: 190 * Math.cos(aRight), y: 190 * Math.sin(aRight), z: -100, w: 50 },
      ],
    });
  }

  return facets;
}

function generateMobiusSpiral(): Facet[] {
  const facets: Facet[] = [];
  const coils = 120;
  const carbonColors = [2, 5, 7];
  const siliconColors = [1, 3, 8];

  for (let i = 0; i < coils; i++) {
    const t = (i * 4 * Math.PI) / coils;
    const r = 130 + 40 * Math.sin(t * 3.5);
    const nextT = ((i + 1) * 4 * Math.PI) / coils;
    const nextR = 130 + 40 * Math.sin(nextT * 3.5);

    facets.push({
      id: `ms_c_${i}`,
      colorId: carbonColors[i % carbonColors.length],
      vertices: [
        { x: r * Math.cos(t), y: r * Math.sin(t), z: 60 * Math.cos(t * 2), w: 40 * Math.sin(t) },
        {
          x: (r + 28) * Math.cos(t),
          y: (r + 28) * Math.sin(t),
          z: 75 * Math.cos(t * 2 + 0.5),
          w: 50 * Math.sin(t + 0.3),
        },
        {
          x: (nextR + 28) * Math.cos(nextT),
          y: (nextR + 28) * Math.sin(nextT),
          z: 75 * Math.cos(nextT * 2 + 0.5),
          w: 50 * Math.sin(nextT + 0.3),
        },
        {
          x: nextR * Math.cos(nextT),
          y: nextR * Math.sin(nextT),
          z: 60 * Math.cos(nextT * 2),
          w: 40 * Math.sin(nextT),
        },
      ],
    });
  }

  for (let i = 0; i < coils; i++) {
    const t = (i * 4 * Math.PI) / coils + Math.PI;
    const r = 130 + 40 * Math.sin(t * 3.5);
    const nextT = ((i + 1) * 4 * Math.PI) / coils + Math.PI;
    const nextR = 130 + 40 * Math.sin(nextT * 3.5);

    facets.push({
      id: `ms_si_${i}`,
      colorId: siliconColors[i % siliconColors.length],
      vertices: [
        { x: r * Math.cos(t), y: r * Math.sin(t), z: 60 * Math.cos(t * 2), w: -40 * Math.sin(t) },
        {
          x: (r + 28) * Math.cos(t),
          y: (r + 28) * Math.sin(t),
          z: 75 * Math.cos(t * 2 + 0.5),
          w: -50 * Math.sin(t + 0.3),
        },
        {
          x: (nextR + 28) * Math.cos(nextT),
          y: (nextR + 28) * Math.sin(nextT),
          z: 75 * Math.cos(nextT * 2 + 0.5),
          w: -50 * Math.sin(nextT + 0.3),
        },
        {
          x: nextR * Math.cos(nextT),
          y: nextR * Math.sin(nextT),
          z: 60 * Math.cos(nextT * 2),
          w: -40 * Math.sin(nextT),
        },
      ],
    });
  }

  return facets;
}

function generateTesseractField(): Facet[] {
  const facets: Facet[] = [];
  const scales = [40, 85, 135, 195];
  const faces = 6;
  const sectors = 10;

  scales.forEach((sc, scaleIdx) => {
    for (let f = 0; f < faces; f++) {
      const zVal = (scaleIdx - 1.5) * 60;
      const wVal = (f - 2.5) * 40;
      for (let s = 0; s < sectors; s++) {
        const a1 = (s * 2 * Math.PI) / sectors;
        const a2 = ((s + 1) * 2 * Math.PI) / sectors;
        facets.push({
          id: `tf_sc${scaleIdx}_f${f}_s${s}`,
          colorId: ((scaleIdx * 3 + f * 2 + s) % 8) + 1,
          vertices: [
            { x: sc * Math.cos(a1), y: sc * Math.sin(a1), z: zVal, w: wVal },
            {
              x: (sc + 25) * Math.cos(a1),
              y: (sc + 25) * Math.sin(a1),
              z: zVal * 1.2,
              w: wVal * 1.3,
            },
            {
              x: (sc + 25) * Math.cos(a2),
              y: (sc + 25) * Math.sin(a2),
              z: zVal * 1.2,
              w: wVal * 1.3,
            },
            { x: sc * Math.cos(a2), y: sc * Math.sin(a2), z: zVal, w: wVal },
          ],
        });
      }
    }
  });

  return facets;
}

function generateReflectionLotus(): Facet[] {
  const facets: Facet[] = [];
  const blades = 8;
  const bladeLayers = [35, 75, 125, 185];
  const paletteOrder = [7, 4, 1, 2, 6, 3, 8, 5];

  bladeLayers.forEach((sc, layerIdx) => {
    for (let b = 0; b < blades; b++) {
      const baseAngle = (b * 2 * Math.PI) / blades;
      const nextBaseAngle = ((b + 1) * 2 * Math.PI) / blades;
      const sectors = 7;

      for (let s = 0; s < sectors; s++) {
        const t1 = baseAngle + (s * (nextBaseAngle - baseAngle)) / sectors;
        const t2 = baseAngle + ((s + 1) * (nextBaseAngle - baseAngle)) / sectors;

        const r1 = sc * (0.65 + 0.35 * Math.sin(blades * t1 * 0.5));
        const r2 = sc * (0.65 + 0.35 * Math.sin(blades * t2 * 0.5));
        const innerR1 =
          layerIdx === 0 ? 0 : bladeLayers[layerIdx - 1] * (0.65 + 0.35 * Math.sin(blades * t1 * 0.5));
        const innerR2 =
          layerIdx === 0 ? 0 : bladeLayers[layerIdx - 1] * (0.65 + 0.35 * Math.sin(blades * t2 * 0.5));

        const zVal = 45 * Math.cos(t1 * 3) * (layerIdx + 1);
        const wVal = 35 * Math.sin(t2 * 3) * (layerIdx + 1);

        facets.push({
          id: `rl_l${layerIdx}_b${b}_s${s}`,
          colorId: paletteOrder[(layerIdx * 3 + b + s) % paletteOrder.length],
          vertices: [
            { x: innerR1 * Math.cos(t1), y: innerR1 * Math.sin(t1), z: zVal * 0.5, w: wVal * 0.5 },
            { x: r1 * Math.cos(t1), y: r1 * Math.sin(t1), z: zVal, w: wVal },
            { x: r2 * Math.cos(t2), y: r2 * Math.sin(t2), z: zVal, w: wVal },
            { x: innerR2 * Math.cos(t2), y: innerR2 * Math.sin(t2), z: zVal * 0.5, w: wVal * 0.5 },
          ],
        });
      }
    }
  });

  return facets;
}

function buildPuzzle(
  id: string,
  name: string,
  shortName: string,
  facets: Facet[],
  cadence: number[],
  defaultAngles = DEFAULT_ROTATION_ANGLES
): PuzzleDefinition {
  return {
    id,
    name,
    shortName,
    facets,
    defaultAngles,
    cadence,
    maxRadius: computeMaxRadius(facets),
  };
}

export const PUZZLES: PuzzleDefinition[] = [
  buildPuzzle(
    'klein_resonator',
    'Recursive Klein Resonator',
    'Klein',
    generateKleinResonator(),
    [264, 316.8, 396, 528, 639],
    { xy: 0.25, xz: 0.18, yz: 0.12, xw: 0.35, yw: 0.15, zw: 0.45 }
  ),
  buildPuzzle(
    'hyper_mandala',
    'Hyper-Mandala',
    'Mandala',
    generateHyperMandala(),
    [264, 316.8, 396, 528, 639],
    { xy: 0.3, xz: 0.22, yz: 0.14, xw: 0.28, yw: 0.12, zw: 0.4 }
  ),
  buildPuzzle(
    'mobius_spiral',
    'Möbius Spiral',
    'Spiral',
    generateMobiusSpiral(),
    [396, 417, 528, 639, 741],
    { xy: 0.55, xz: 0.45, yz: 0.25, xw: 0.4, yw: 0.2, zw: 0.5 }
  ),
  buildPuzzle(
    'tesseract_field',
    'Tesseract Field',
    'Tesseract',
    generateTesseractField(),
    [528, 639, 852, 963, 1024],
    { xy: 0.6, xz: 0.42, yz: 0.32, xw: 0.52, yw: 0.24, zw: 0.65 }
  ),
  buildPuzzle(
    'reflection_lotus',
    'Reflection Lotus',
    'Lotus',
    generateReflectionLotus(),
    [432, 528, 852],
    { xy: 0.08, xz: 0.14, yz: 0.1, xw: 0.12, yw: 0.08, zw: 0.16 }
  ),
];

export function getPuzzleById(id: string): PuzzleDefinition {
  return PUZZLES.find((p) => p.id === id) ?? PUZZLES[0];
}
