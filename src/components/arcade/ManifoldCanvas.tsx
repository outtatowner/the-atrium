import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';
import {
  computeAutoFitScale,
  hitTestFacet,
  ProjectedFacet,
  projectFacets,
  wrapAngle,
} from '../../game/math4d';
import { COLOR_MAP } from '../../game/puzzles';
import { ProjectionMode, PuzzleDefinition, RotationAngles } from '../../game/types';

export interface ManifoldCanvasHandle {
  resetCamera: () => void;
  setAngle: (plane: keyof RotationAngles, value: number) => void;
  zoomBy: (delta: number) => void;
  triggerFacetRipple: (facetId: string, hex: string) => void;
  triggerMismatchAt: (facetId: string) => void;
  triggerBurstIds: (facetIds: string[], hex: string) => void;
  getAngles: () => RotationAngles;
}

interface ManifoldCanvasProps {
  puzzle: PuzzleDefinition;
  aligned: Record<string, true>;
  selectedColorId: number;
  showNumbers: boolean;
  showAura: boolean;
  autoOrbit: boolean;
  isComplete: boolean;
  projection: ProjectionMode;
  onAttemptFacet: (facetId: string, isDragPaint: boolean) => 'matched' | 'mismatch' | 'already-aligned';
  onAnglesChange?: (angles: RotationAngles) => void;
}

interface Ripple {
  active: boolean;
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  alpha: number;
  hex: string;
  isError: boolean;
}

const MAX_RIPPLES = 64;

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const n = parseInt(clean, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

const COLOR_RGB: Record<number, [number, number, number]> = Object.fromEntries(
  Object.entries(COLOR_MAP).map(([id, c]) => [Number(id), hexToRgb(c.hex)])
);

function rgbAlpha(rgb: [number, number, number], a: number): string {
  return `rgba(${rgb[0]},${rgb[1]},${rgb[2]},${a.toFixed(3)})`;
}

function shadeRgb(rgb: [number, number, number], factor: number): string {
  const r = Math.min(255, Math.max(0, Math.round(rgb[0] * factor)));
  const g = Math.min(255, Math.max(0, Math.round(rgb[1] * factor)));
  const b = Math.min(255, Math.max(0, Math.round(rgb[2] * factor)));
  return `rgb(${r},${g},${b})`;
}

export const ManifoldCanvas = forwardRef<ManifoldCanvasHandle, ManifoldCanvasProps>(
  function ManifoldCanvas(
    {
      puzzle,
      aligned,
      selectedColorId,
      showNumbers,
      showAura,
      autoOrbit,
      isComplete,
      projection,
      onAttemptFacet,
      onAnglesChange,
    },
    ref
  ) {
    const containerRef = useRef<HTMLDivElement>(null);
    const canvasRef = useRef<HTMLCanvasElement>(null);

    const puzzleRef = useRef(puzzle);
    const alignedRef = useRef(aligned);
    const selectedColorRef = useRef(selectedColorId);
    const showNumbersRef = useRef(showNumbers);
    const showAuraRef = useRef(showAura);
    const autoOrbitRef = useRef(autoOrbit);
    const isCompleteRef = useRef(isComplete);
    const projectionRef = useRef(projection);
    const onAttemptFacetRef = useRef(onAttemptFacet);
    const onAnglesChangeRef = useRef(onAnglesChange);

    useEffect(() => {
      puzzleRef.current = puzzle;
    }, [puzzle]);
    useEffect(() => {
      alignedRef.current = aligned;
    }, [aligned]);
    useEffect(() => {
      selectedColorRef.current = selectedColorId;
    }, [selectedColorId]);
    useEffect(() => {
      showNumbersRef.current = showNumbers;
    }, [showNumbers]);
    useEffect(() => {
      showAuraRef.current = showAura;
    }, [showAura]);
    useEffect(() => {
      autoOrbitRef.current = autoOrbit;
    }, [autoOrbit]);
    useEffect(() => {
      isCompleteRef.current = isComplete;
    }, [isComplete]);
    useEffect(() => {
      projectionRef.current = projection;
    }, [projection]);
    useEffect(() => {
      onAttemptFacetRef.current = onAttemptFacet;
    }, [onAttemptFacet]);
    useEffect(() => {
      onAnglesChangeRef.current = onAnglesChange;
    }, [onAnglesChange]);

    const anglesRef = useRef<RotationAngles>({ ...puzzle.defaultAngles });
    const zoomRef = useRef<number>(1.0);
    const panRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
    const sizeRef = useRef<{ w: number; h: number; dpr: number }>({ w: 1280, h: 720, dpr: 1 });
    const projectedRef = useRef<ProjectedFacet[]>([]);
    const hoveredIdRef = useRef<string | null>(null);
    const pointerInsideRef = useRef<boolean>(false);
    const traumaRef = useRef<number>(0);
    const needsSyncAnglesRef = useRef<number>(0);

    const ripplePoolRef = useRef<Ripple[]>(
      Array.from({ length: MAX_RIPPLES }, () => ({
        active: false,
        x: 0,
        y: 0,
        radius: 0,
        maxRadius: 48,
        alpha: 0,
        hex: '#00F0FF',
        isError: false,
      }))
    );
    const rippleCursorRef = useRef(0);

    const dragRef = useRef<{
      active: boolean;
      pointerId: number;
      mode: 'pending' | 'orbit' | 'pan' | 'paint';
      startX: number;
      startY: number;
      lastX: number;
      lastY: number;
      pendingFacetId: string | null;
      paintedThisStroke: Set<string>;
    }>({
      active: false,
      pointerId: -1,
      mode: 'pending',
      startX: 0,
      startY: 0,
      lastX: 0,
      lastY: 0,
      pendingFacetId: null,
      paintedThisStroke: new Set(),
    });

    const spawnRipple = (x: number, y: number, hex: string, maxRadius = 56, isError = false) => {
      const pool = ripplePoolRef.current;
      const idx = rippleCursorRef.current % MAX_RIPPLES;
      rippleCursorRef.current = (idx + 1) % MAX_RIPPLES;
      const r = pool[idx];
      r.active = true;
      r.x = x;
      r.y = y;
      r.radius = 6;
      r.maxRadius = maxRadius;
      r.alpha = isError ? 0.92 : 0.85;
      r.hex = hex;
      r.isError = isError;
    };

    const spawnRippleForFacet = (facetId: string, hex: string, isError = false) => {
      const proj = projectedRef.current;
      for (let i = 0; i < proj.length; i++) {
        if (proj[i].id === facetId) {
          const maxR = Math.max(38, Math.min(96, Math.sqrt(proj[i].area) * 2.1));
          spawnRipple(proj[i].centroidX, proj[i].centroidY, hex, maxR, isError);
          return;
        }
      }
    };

    useEffect(() => {
      anglesRef.current = { ...puzzle.defaultAngles };
      zoomRef.current = 1.0;
      panRef.current = { x: 0, y: 0 };
      hoveredIdRef.current = null;
      for (const r of ripplePoolRef.current) r.active = false;
      onAnglesChangeRef.current?.({ ...anglesRef.current });
    }, [puzzle.id]);

    useImperativeHandle(ref, () => ({
      resetCamera: () => {
        anglesRef.current = { ...puzzleRef.current.defaultAngles };
        zoomRef.current = 1.0;
        panRef.current = { x: 0, y: 0 };
        onAnglesChangeRef.current?.({ ...anglesRef.current });
      },
      setAngle: (plane, value) => {
        anglesRef.current[plane] = wrapAngle(value);
      },
      zoomBy: (delta) => {
        zoomRef.current = Math.max(0.55, Math.min(3.8, zoomRef.current + delta));
      },
      triggerFacetRipple: (facetId, hex) => {
        spawnRippleForFacet(facetId, hex, false);
      },
      triggerMismatchAt: (facetId) => {
        spawnRippleForFacet(facetId, '#FF3131', true);
        traumaRef.current = Math.min(1, traumaRef.current + 0.55);
      },
      triggerBurstIds: (facetIds, hex) => {
        const cap = Math.min(facetIds.length, 28);
        const step = Math.max(1, Math.floor(facetIds.length / cap));
        for (let i = 0; i < facetIds.length; i += step) {
          spawnRippleForFacet(facetIds[i], hex, false);
        }
      },
      getAngles: () => ({ ...anglesRef.current }),
    }));

    useEffect(() => {
      const container = containerRef.current;
      const canvas = canvasRef.current;
      if (!container || !canvas) return;
      const ctx = canvas.getContext('2d', { alpha: false });
      if (!ctx) return;

      const bgCanvas = document.createElement('canvas');
      const bgCtx = bgCanvas.getContext('2d');

      const needsRedrawRef = { current: true };

      const updateSize = () => {
        const rect = container.getBoundingClientRect();
        const w = Math.max(200, Math.floor(rect.width));
        const h = Math.max(200, Math.floor(rect.height));
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        sizeRef.current = { w, h, dpr };
        canvas.width = Math.floor(w * dpr);
        canvas.height = Math.floor(h * dpr);
        canvas.style.width = `${w}px`;
        canvas.style.height = `${h}px`;

        bgCanvas.width = canvas.width;
        bgCanvas.height = canvas.height;
        if (bgCtx) {
          bgCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
          const bgGrad = bgCtx.createRadialGradient(
            w * 0.5,
            h * 0.5,
            Math.min(w, h) * 0.05,
            w * 0.5,
            h * 0.5,
            Math.max(w, h) * 0.72
          );
          bgGrad.addColorStop(0, '#0d1424');
          bgGrad.addColorStop(0.55, '#070b13');
          bgGrad.addColorStop(1, '#04060a');
          bgCtx.fillStyle = bgGrad;
          bgCtx.fillRect(0, 0, w, h);
        }
        needsRedrawRef.current = true;
      };

      updateSize();
      const ro = new ResizeObserver(updateSize);
      ro.observe(container);

      const handleWheel = (e: WheelEvent) => {
        e.preventDefault();
        const factor = e.deltaY < 0 ? 1.09 : 0.92;
        zoomRef.current = Math.max(0.55, Math.min(3.8, zoomRef.current * factor));
        needsRedrawRef.current = true;
      };
      canvas.addEventListener('wheel', handleWheel, { passive: false });

      const clearDragOnBlur = () => {
        dragRef.current.active = false;
        dragRef.current.pendingFacetId = null;
        dragRef.current.paintedThisStroke.clear();
        hoveredIdRef.current = null;
        needsRedrawRef.current = true;
      };
      window.addEventListener('blur', clearDragOnBlur);
      document.addEventListener('visibilitychange', clearDragOnBlur);

      const prefersReducedMotion =
        typeof window.matchMedia === 'function' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;

      let rafId = 0;
      let lastTime = performance.now();
      let lastRenderTime = 0;
      let prevStateSig = '';

      const draw = (now: number) => {
        rafId = requestAnimationFrame(draw);

        const rawDt = (now - lastTime) / 1000;
        lastTime = now;
        const dt = Math.min(Math.max(rawDt, 0.001), 0.05);

        const { w, h, dpr } = sizeRef.current;
        const puz = puzzleRef.current;
        const alignedMap = alignedRef.current;
        const selColor = selectedColorRef.current;
        const selRgb = COLOR_RGB[selColor] || [0, 240, 255];
        const selHex = COLOR_MAP[selColor]?.hex || '#00F0FF';
        const showNums = showNumbersRef.current;
        const aura = showAuraRef.current;
        const completed = isCompleteRef.current;
        const hoveredId = hoveredIdRef.current;
        const a = anglesRef.current;

        let hasActiveRipple = false;
        const pool = ripplePoolRef.current;
        for (let i = 0; i < MAX_RIPPLES; i++) {
          if (pool[i].active) {
            hasActiveRipple = true;
            break;
          }
        }

        const hoveringUncolored =
          hoveredId !== null && !alignedMap[hoveredId] && pointerInsideRef.current;
        const shouldDrift =
          (completed || autoOrbitRef.current) &&
          !dragRef.current.active &&
          !hoveringUncolored &&
          (!prefersReducedMotion || completed);

        const hasShake = traumaRef.current > 0.001;
        const stateSig = `${puz.id}|${selColor}|${showNums}|${aura}|${projectionRef.current}|${hoveredId}|${Object.keys(alignedMap).length}|${zoomRef.current.toFixed(3)}|${panRef.current.x.toFixed(1)}|${panRef.current.y.toFixed(1)}|${a.xy.toFixed(3)}|${a.xz.toFixed(3)}|${a.yz.toFixed(3)}|${a.xw.toFixed(3)}|${a.yw.toFixed(3)}|${a.zw.toFixed(3)}`;
        const stateChanged = stateSig !== prevStateSig || needsRedrawRef.current;

        if (!stateChanged && !hasActiveRipple && !hasShake && !shouldDrift) {
          return;
        }
        if (shouldDrift && !stateChanged && !hasActiveRipple && !hasShake && !dragRef.current.active) {
          if (now - lastRenderTime < 32) {
            return;
          }
        }
        lastRenderTime = now;
        needsRedrawRef.current = false;

        if (shouldDrift) {
          const speed = completed ? 0.14 : 0.032;
          a.xy = wrapAngle(a.xy + dt * speed);
          a.xz = wrapAngle(a.xz + dt * speed * 0.7);
          a.xw = wrapAngle(a.xw + dt * speed * 0.45);
          a.zw = wrapAngle(a.zw + dt * speed * 0.8);
          if (completed) {
            a.yz = wrapAngle(a.yz + dt * speed * 0.55);
            a.yw = wrapAngle(a.yw + dt * speed * 0.35);
          }

          needsSyncAnglesRef.current += dt;
          if (needsSyncAnglesRef.current > 0.35 && onAnglesChangeRef.current) {
            needsSyncAnglesRef.current = 0;
            onAnglesChangeRef.current({ ...a });
          }
        }
        prevStateSig = `${puz.id}|${selColor}|${showNums}|${aura}|${projectionRef.current}|${hoveredId}|${Object.keys(alignedMap).length}|${zoomRef.current.toFixed(3)}|${panRef.current.x.toFixed(1)}|${panRef.current.y.toFixed(1)}|${a.xy.toFixed(3)}|${a.xz.toFixed(3)}|${a.yz.toFixed(3)}|${a.xw.toFixed(3)}|${a.yw.toFixed(3)}|${a.zw.toFixed(3)}`;

        let shakeX = 0;
        let shakeY = 0;
        if (hasShake) {
          const s = traumaRef.current * traumaRef.current * 8;
          shakeX = (Math.random() * 2 - 1) * s;
          shakeY = (Math.random() * 2 - 1) * s;
          traumaRef.current = Math.max(0, traumaRef.current - dt * 3.8);
        }

        const autoFitScale = computeAutoFitScale(puz.maxRadius, w, h);
        const projected = projectFacets(puz.facets, puz.maxRadius, a, {
          width: w,
          height: h,
          zoom: zoomRef.current,
          panX: panRef.current.x + shakeX,
          panY: panRef.current.y + shakeY,
          projection: projectionRef.current,
          autoFitScale,
        });
        projectedRef.current = projected;

        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.drawImage(bgCanvas, 0, 0);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

        const cx = w * 0.5 + panRef.current.x + shakeX;
        const cy = h * 0.5 + panRef.current.y + shakeY;
        const guideR = Math.min(w, h) * 0.45 * zoomRef.current;
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.06)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(cx, cy, guideR, 0, Math.PI * 2);
        ctx.stroke();

        const minDepth = projected.length > 0 ? projected[0].depth : -100;
        const maxDepth = projected.length > 0 ? projected[projected.length - 1].depth : 100;
        const depthSpan = Math.max(1, maxDepth - minDepth);

        const tracePoly = (pts: ProjectedFacet['points']) => {
          ctx.beginPath();
          ctx.moveTo(pts[0].x, pts[0].y);
          for (let j = 1; j < pts.length; j++) {
            ctx.lineTo(pts[j].x, pts[j].y);
          }
          ctx.closePath();
        };

        ctx.lineJoin = 'round';
        const auraIndices: number[] = [];
        const labelQueue: ProjectedFacet[] = [];

        for (let i = 0; i < projected.length; i++) {
          const f = projected[i];
          const isFilled = Boolean(alignedMap[f.id]);
          const isMatch = !isFilled && f.colorId === selColor;
          const isHovered = f.id === hoveredId;
          const rgb = COLOR_RGB[f.colorId] || [200, 200, 210];

          if (isMatch && aura) {
            auraIndices.push(i);
            continue;
          }

          tracePoly(f.points);

          if (isFilled) {
            const depthNorm = (f.depth - minDepth) / depthSpan;
            const lightFactor = 0.78 + depthNorm * 0.28;
            ctx.fillStyle = shadeRgb(rgb, isHovered ? Math.min(1.22, lightFactor + 0.14) : lightFactor);
            ctx.fill();
            ctx.strokeStyle = isHovered ? 'rgba(255,255,255,0.65)' : 'rgba(6, 9, 14, 0.78)';
            ctx.lineWidth = isHovered ? 1.5 : f.area < 90 ? 0.55 : 1.0;
            ctx.stroke();
          } else {
            ctx.fillStyle = isHovered ? rgbAlpha(rgb, 0.24) : rgbAlpha(rgb, 0.065);
            ctx.fill();
            ctx.strokeStyle = isHovered ? 'rgba(255, 255, 255, 0.88)' : 'rgba(148, 163, 184, 0.20)';
            ctx.lineWidth = isHovered ? 1.6 : f.area < 90 ? 0.45 : 0.75;
            ctx.stroke();

            if (showNums && f.area >= 150 && f.minSpan >= 12) {
              labelQueue.push(f);
            }
          }
        }

        if (auraIndices.length > 0) {
          ctx.fillStyle = rgbAlpha(selRgb, 0.19);
          ctx.strokeStyle = selHex;
          for (let k = 0; k < auraIndices.length; k++) {
            const f = projected[auraIndices[k]];
            const isHovered = f.id === hoveredId;
            if (isHovered) {
              tracePoly(f.points);
              ctx.fillStyle = rgbAlpha(selRgb, 0.44);
              ctx.fill();
              ctx.strokeStyle = '#FFFFFF';
              ctx.lineWidth = 2.0;
              ctx.stroke();
              ctx.fillStyle = rgbAlpha(selRgb, 0.19);
              ctx.strokeStyle = selHex;
            } else {
              tracePoly(f.points);
              ctx.fill();
              ctx.lineWidth = f.area < 90 ? 0.55 : f.area < 160 ? 0.9 : 1.3;
              ctx.stroke();
            }

            if (showNums && f.area >= 130 && f.minSpan >= 11) {
              labelQueue.push(f);
            }
          }
        }

        if (showNums && labelQueue.length > 0) {
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          let lastFont = '';
          let lastFill = '';
          for (let i = 0; i < labelQueue.length; i++) {
            const f = labelQueue[i];
            const isMatch = f.colorId === selColor;
            const isHovered = f.id === hoveredId;
            const fontSize = Math.max(8, Math.min(12, Math.floor(Math.sqrt(f.area) * 0.34)));
            const fontStr = `${isMatch ? 700 : 600} ${fontSize}px "IBM Plex Mono", ui-monospace, monospace`;
            if (fontStr !== lastFont) {
              ctx.font = fontStr;
              lastFont = fontStr;
            }

            const fillStr =
              isMatch && aura
                ? isHovered
                  ? '#FFFFFF'
                  : '#F8FAFC'
                : isHovered
                  ? '#FFFFFF'
                  : 'rgba(203, 213, 225, 0.62)';
            if (fillStr !== lastFill) {
              ctx.fillStyle = fillStr;
              lastFill = fillStr;
            }
            ctx.fillText(String(f.colorId), f.centroidX, f.centroidY + 0.5);
          }
        }

        if (hasActiveRipple) {
          for (let i = 0; i < MAX_RIPPLES; i++) {
            const r = pool[i];
            if (!r.active) continue;
            r.radius += (r.maxRadius - r.radius) * Math.min(1, dt * 7.5);
            r.alpha -= dt * (r.isError ? 2.2 : 1.55);
            if (r.alpha <= 0.015) {
              r.active = false;
              continue;
            }
            ctx.globalAlpha = r.alpha;
            ctx.strokeStyle = r.hex;
            ctx.lineWidth = r.isError ? 2.6 : 2.1;
            ctx.beginPath();
            ctx.arc(r.x, r.y, r.radius, 0, Math.PI * 2);
            ctx.stroke();
          }
          ctx.globalAlpha = 1;
        }
      };

      rafId = requestAnimationFrame(draw);
      return () => {
        cancelAnimationFrame(rafId);
        ro.disconnect();
        canvas.removeEventListener('wheel', handleWheel);
        window.removeEventListener('blur', clearDragOnBlur);
        document.removeEventListener('visibilitychange', clearDragOnBlur);
      };
    }, []);

    const getCanvasPos = (clientX: number, clientY: number) => {
      const rect = canvasRef.current?.getBoundingClientRect();
      if (!rect) return { x: 0, y: 0 };
      return { x: clientX - rect.left, y: clientY - rect.top };
    };

    const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
      const { x, y } = getCanvasPos(e.clientX, e.clientY);
      const isPanModifier = e.shiftKey || e.button === 1 || e.button === 2;
      const hit = hitTestFacet(x, y, projectedRef.current);

      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        // Ignore capture failure on synthetic events
      }

      const d = dragRef.current;
      d.active = true;
      d.pointerId = e.pointerId;
      d.startX = x;
      d.startY = y;
      d.lastX = x;
      d.lastY = y;
      d.paintedThisStroke.clear();
      d.pendingFacetId = null;

      if (isPanModifier) {
        d.mode = 'pan';
        return;
      }

      if (hit && !alignedRef.current[hit.id]) {
        if (hit.colorId === selectedColorRef.current) {
          d.mode = 'paint';
          d.paintedThisStroke.add(hit.id);
          const result = onAttemptFacetRef.current(hit.id, false);
          if (result === 'matched') {
            spawnRipple(
              hit.centroidX,
              hit.centroidY,
              COLOR_MAP[hit.colorId]?.hex || '#00F0FF',
              Math.max(42, Math.min(92, Math.sqrt(hit.area) * 2.1)),
              false
            );
          }
          return;
        }
        d.mode = 'pending';
        d.pendingFacetId = hit.id;
        return;
      }

      d.mode = 'orbit';
    };

    const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
      const { x, y } = getCanvasPos(e.clientX, e.clientY);
      pointerInsideRef.current = true;
      const d = dragRef.current;

      if (!d.active) {
        const hit = hitTestFacet(x, y, projectedRef.current);
        hoveredIdRef.current = hit ? hit.id : null;
        return;
      }

      const dx = x - d.lastX;
      const dy = y - d.lastY;
      d.lastX = x;
      d.lastY = y;

      if (d.mode === 'pending') {
        const dist = Math.hypot(x - d.startX, y - d.startY);
        if (dist > 5) {
          d.mode = 'orbit';
          d.pendingFacetId = null;
        }
        return;
      }

      if (d.mode === 'pan') {
        panRef.current.x += dx;
        panRef.current.y += dy;
        return;
      }

      if (d.mode === 'orbit') {
        anglesRef.current.xz = wrapAngle(anglesRef.current.xz + dx * 0.007);
        anglesRef.current.xy = wrapAngle(anglesRef.current.xy - dy * 0.007);
        return;
      }

      if (d.mode === 'paint') {
        const hit = hitTestFacet(x, y, projectedRef.current);
        hoveredIdRef.current = hit ? hit.id : null;
        if (hit && !alignedRef.current[hit.id] && !d.paintedThisStroke.has(hit.id)) {
          if (hit.colorId === selectedColorRef.current) {
            d.paintedThisStroke.add(hit.id);
            const result = onAttemptFacetRef.current(hit.id, true);
            if (result === 'matched') {
              spawnRipple(
                hit.centroidX,
                hit.centroidY,
                COLOR_MAP[hit.colorId]?.hex || '#00F0FF',
                Math.max(40, Math.min(84, Math.sqrt(hit.area) * 2)),
                false
              );
            }
          }
        }
      }
    };

    const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
      const d = dragRef.current;
      if (!d.active) return;

      if (d.mode === 'pending' && d.pendingFacetId) {
        const result = onAttemptFacetRef.current(d.pendingFacetId, false);
        if (result === 'mismatch') {
          spawnRippleForFacet(d.pendingFacetId, '#FF3131', true);
          traumaRef.current = Math.min(1, traumaRef.current + 0.55);
        }
      } else if (d.mode === 'orbit') {
        onAnglesChangeRef.current?.({ ...anglesRef.current });
      }

      d.active = false;
      d.pendingFacetId = null;
      d.paintedThisStroke.clear();
      try {
        e.currentTarget.releasePointerCapture(e.pointerId);
      } catch {
        // Ignore release errors
      }
    };

    const handlePointerLeave = () => {
      pointerInsideRef.current = false;
      if (!dragRef.current.active) {
        hoveredIdRef.current = null;
      }
    };

    return (
      <div
        ref={containerRef}
        className="relative w-full h-full overflow-hidden touch-none"
        onContextMenu={(e) => e.preventDefault()}
      >
        <canvas
          ref={canvasRef}
          data-testid="manifold-canvas"
          aria-label={`${puzzle.name} interactive 4D puzzle manifold`}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          onPointerLeave={handlePointerLeave}
          className="block w-full h-full cursor-crosshair focus:outline-none touch-none"
        />
      </div>
    );
  }
);
