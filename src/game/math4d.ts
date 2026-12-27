import { Facet, Point2D, Point4D, ProjectionMode, RotationAngles } from './types';

export interface ProjectedFacet {
  id: string;
  colorId: number;
  points: Point2D[];
  centroidX: number;
  centroidY: number;
  depth: number;
  area: number;
  minSpan: number;
}

export interface CameraParams {
  width: number;
  height: number;
  zoom: number;
  panX: number;
  panY: number;
  projection: ProjectionMode;
  autoFitScale: number;
}

export const DEFAULT_ROTATION_ANGLES: RotationAngles = {
  xy: 0.6,
  xz: 0.4,
  yz: 0.3,
  xw: 0.5,
  yw: 0.2,
  zw: 0.7,
};

export interface TrigCache {
  cXY: number;
  sXY: number;
  cXZ: number;
  sXZ: number;
  cYZ: number;
  sYZ: number;
  cXW: number;
  sXW: number;
  cYW: number;
  sYW: number;
  cZW: number;
  sZW: number;
}

export function buildTrigCache(angles: RotationAngles): TrigCache {
  return {
    cXY: Math.cos(angles.xy),
    sXY: Math.sin(angles.xy),
    cXZ: Math.cos(angles.xz),
    sXZ: Math.sin(angles.xz),
    cYZ: Math.cos(angles.yz),
    sYZ: Math.sin(angles.yz),
    cXW: Math.cos(angles.xw),
    sXW: Math.sin(angles.xw),
    cYW: Math.cos(angles.yw),
    sYW: Math.sin(angles.yw),
    cZW: Math.cos(angles.zw),
    sZW: Math.sin(angles.zw),
  };
}

/**
 * Applies full 6-plane 4D hyper-rotation (XY, XZ, YZ, XW, YW, ZW).
 */
export function rotate4D(v: Point4D, t: TrigCache): [number, number, number, number] {
  const x1 = v.x * t.cXY - v.y * t.sXY;
  const y1 = v.x * t.sXY + v.y * t.cXY;

  const x2 = x1 * t.cXZ - v.z * t.sXZ;
  const z2 = x1 * t.sXZ + v.z * t.cXZ;

  const y3 = y1 * t.cYZ - z2 * t.sYZ;
  const z3 = y1 * t.sYZ + z2 * t.cYZ;

  const x4 = x2 * t.cXW - v.w * t.sXW;
  const w4 = x2 * t.sXW + v.w * t.cXW;

  const y5 = y3 * t.cYW - w4 * t.sYW;
  const w5 = y3 * t.sYW + w4 * t.cYW;

  const z6 = z3 * t.cZW - w5 * t.sZW;
  const w6 = z3 * t.sZW + w5 * t.cZW;

  return [x4, y5, z6, w6];
}

export function computeMaxRadius(facets: Facet[]): number {
  let maxSq = 1;
  for (let i = 0; i < facets.length; i++) {
    const verts = facets[i].vertices;
    for (let j = 0; j < verts.length; j++) {
      const v = verts[j];
      const dSq = v.x * v.x + v.y * v.y + v.z * v.z + v.w * v.w;
      if (dSq > maxSq) maxSq = dSq;
    }
  }
  return Math.sqrt(maxSq);
}

/**
 * Computes a scale factor so the rotated 4D manifold comfortably fills
 * roughly 76% of the smaller canvas dimension across any viewport size.
 */
export function computeAutoFitScale(maxRadius: number, width: number, height: number): number {
  const safeRadius = Math.max(1, maxRadius);
  const minDim = Math.max(120, Math.min(width, height));
  return (minDim * 0.43) / safeRadius;
}

export function projectPoint(
  rx: number,
  ry: number,
  rz: number,
  rw: number,
  maxRadius: number,
  camera: CameraParams
): Point2D {
  const cx = camera.width * 0.5 + camera.panX;
  const cy = camera.height * 0.5 + camera.panY;
  const s = camera.autoFitScale * camera.zoom;

  if (camera.projection === 'perspective') {
    const wNorm = rw / Math.max(1, maxRadius);
    const factor = Math.max(0.45, Math.min(1.65, 1 + wNorm * 0.28));
    return {
      x: cx + rx * factor * s,
      y: cy + ry * factor * s,
    };
  }

  return {
    x: cx + (rx - ry * 0.5) * s,
    y: cy + (rz + (rx + ry) * 0.25) * s,
  };
}

export function polygonArea(points: Point2D[]): number {
  let sum = 0;
  const n = points.length;
  for (let i = 0; i < n; i++) {
    const a = points[i];
    const b = points[(i + 1) % n];
    sum += a.x * b.y - b.x * a.y;
  }
  return Math.abs(sum) * 0.5;
}

export function projectFacets(
  facets: Facet[],
  maxRadius: number,
  angles: RotationAngles,
  camera: CameraParams
): ProjectedFacet[] {
  const trig = buildTrigCache(angles);
  const result: ProjectedFacet[] = new Array(facets.length);

  for (let i = 0; i < facets.length; i++) {
    const facet = facets[i];
    const verts = facet.vertices;
    const count = verts.length;
    const points: Point2D[] = new Array(count);

    let sumX = 0;
    let sumY = 0;
    let sumDepth = 0;
    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;

    for (let j = 0; j < count; j++) {
      const [rx, ry, rz, rw] = rotate4D(verts[j], trig);
      const pt = projectPoint(rx, ry, rz, rw, maxRadius, camera);
      points[j] = pt;
      sumX += pt.x;
      sumY += pt.y;
      sumDepth += rz + rw * 0.5;
      if (pt.x < minX) minX = pt.x;
      if (pt.x > maxX) maxX = pt.x;
      if (pt.y < minY) minY = pt.y;
      if (pt.y > maxY) maxY = pt.y;
    }

    result[i] = {
      id: facet.id,
      colorId: facet.colorId,
      points,
      centroidX: sumX / count,
      centroidY: sumY / count,
      depth: sumDepth / count,
      area: polygonArea(points),
      minSpan: Math.min(maxX - minX, maxY - minY),
    };
  }

  // Painter's algorithm: draw farthest facets first so front facets occlude cleanly
  result.sort((a, b) => a.depth - b.depth);
  return result;
}

/**
 * Ray-casting point-in-polygon check.
 */
export function pointInPolygon(x: number, y: number, points: Point2D[]): boolean {
  let inside = false;
  const n = points.length;
  for (let i = 0, j = n - 1; i < n; j = i++) {
    const xi = points[i].x;
    const yi = points[i].y;
    const xj = points[j].x;
    const yj = points[j].y;

    const intersect =
      yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi + 1e-9) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

/**
 * Finds the front-most projected facet under screen coordinate (x, y).
 * Expects `projected` sorted back-to-front (painter's order).
 */
export function hitTestFacet(
  x: number,
  y: number,
  projected: ProjectedFacet[]
): ProjectedFacet | null {
  for (let i = projected.length - 1; i >= 0; i--) {
    const f = projected[i];
    if (f.area < 4) continue;
    if (pointInPolygon(x, y, f.points)) {
      return f;
    }
  }
  return null;
}

export function wrapAngle(rad: number): number {
  const tau = Math.PI * 2;
  let r = rad % tau;
  if (r < 0) r += tau;
  return r;
}
