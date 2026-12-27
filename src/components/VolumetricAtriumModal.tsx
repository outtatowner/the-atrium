import {
  ArrowLeft,
  BookOpen,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Compass,
  Footprints,
  Gamepad2,
  Pause,
  Play,
  RotateCcw,
  Shield,
  Sparkles,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { buildVolumetricAtriumScene } from '../lib/atrium3dScene';
import {
  HWA_WALL_ARTWORKS,
  OUTER_5D_CEILING_ELEMENT,
  getAllInspectableIds,
  resolveInspectableElement,
} from '../lib/hwaArtCatalog';
import { LAB_DESTINATIONS, LENS_OPTIONS, LabDestination, LensId } from '../lib/labCatalog';
import {
  CAMERA_PRESETS,
  EYE_HEIGHT,
  HWA_CONCEPT_NODES,
  evaluateVolumetricSlice,
  findNearestHwaNode,
  stepWalkerPosition,
} from '../lib/volumetricAtrium';

interface VolumetricAtriumModalProps {
  open: boolean;
  lens: LensId;
  initialNodeId?: string;
  onChangeLens: (lens: LensId) => void;
  onClose: () => void;
  onInspectRoom: (dest: LabDestination) => void;
  onLaunchArcade: (game: 'signal' | 'quorum' | 'covalent' | 'untopia') => void;
  onOpenCaretaker?: () => void;
}

const _dampTargetPos = new THREE.Vector3();
const _dampTargetLook = new THREE.Vector3();
const _rayMouse = new THREE.Vector2();

export function VolumetricAtriumModal({
  open,
  lens,
  initialNodeId,
  onChangeLens,
  onClose,
  onInspectRoom,
  onLaunchArcade,
  onOpenCaretaker,
}: VolumetricAtriumModalProps) {
  const mountRef = useRef<HTMLDivElement>(null);

  const [mode, setMode] = useState<'orbit' | 'walk'>('orbit');
  const [activePreset, setActivePreset] = useState<string>('overview');
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(initialNodeId ?? 'quadbit-core');
  const [nearNodeId, setNearNodeId] = useState<string | null>(null);
  const [tValue, setTValue] = useState<number>(0.8);
  const [isPlaying, setIsPlaying] = useState<boolean>(true);
  const [dockOpen, setDockOpen] = useState<boolean>(true);
  const [detailOpen, setDetailOpen] = useState<boolean>(false);
  const [webglError, setWebglError] = useState<string | null>(null);

  // Refs synced with React state so the WebGL loop never tears down
  const modeRef = useRef(mode);
  modeRef.current = mode;
  const selectedRef = useRef(selectedNodeId);
  selectedRef.current = selectedNodeId;
  const detailOpenRef = useRef(detailOpen);
  detailOpenRef.current = detailOpen;
  const tRef = useRef(tValue);
  tRef.current = tValue;
  const playingRef = useRef(isPlaying);
  playingRef.current = isPlaying;

  // Imperative bridge for camera transitions
  const transitionRef = useRef<{
    active: boolean;
    pos: THREE.Vector3;
    look: THREE.Vector3;
  }>({
    active: false,
    pos: new THREE.Vector3(0, 12.2, 24.5),
    look: new THREE.Vector3(0, 2.2, -0.8),
  });
  const walkPoseRef = useRef({
    x: 0,
    z: 12.6,
    yaw: 0,
    pitch: 0.04,
  });

  useEffect(() => {
    if (!open) return;
    setMode('orbit');
    setActivePreset('overview');
    setDetailOpen(false);
    setSelectedNodeId(initialNodeId ?? 'quadbit-core');
  }, [open, initialNodeId]);

  // Global keyboard shortcuts (H toggles dock, Esc closes detail modal first then Atrium)
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (detailOpenRef.current) setDetailOpen(false);
        else onClose();
      } else if (e.key.toLowerCase() === 'h' && document.activeElement?.tagName !== 'INPUT') {
        setDockOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const sliceInfo = useMemo(() => evaluateVolumetricSlice(tValue), [tValue]);
  const activeElement = useMemo(
    () => resolveInspectableElement(selectedNodeId ?? nearNodeId),
    [selectedNodeId, nearNodeId]
  );
  const allInspectableIds = useMemo(() => getAllInspectableIds(), []);

  // Main Three.js lifecycle (mounts once per open)
  useEffect(() => {
    if (!open) return;
    const container = mountRef.current;
    if (!container) return;

    setWebglError(null);

    const isSoftwareGl = (() => {
      const probe = document.createElement('canvas');
      const gl = probe.getContext('webgl2') || probe.getContext('webgl');
      if (!gl) return true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglError('WebGL is not available in this browser context.');
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.88;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const width = Math.max(300, container.clientWidth || window.innerWidth);
    const height = Math.max(240, container.clientHeight || window.innerHeight);
    renderer.setSize(width, height);
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#0D1526');
    scene.fog = new THREE.FogExp2('#0F182B', 0.0082);

    const camera = new THREE.PerspectiveCamera(52, width / height, 0.15, 160);
    camera.position.set(0, 12.2, 24.5);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmrem.dispose();

    // Balanced warm sunlit gallery interior floating inside the cool 5D space field
    const hemi = new THREE.HemisphereLight('#A9CEF8', '#C4B08E', 0.62);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight('#FFF1D6', 1.48);
    keyLight.position.set(14, 24, 16);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.left = -22;
    keyLight.shadow.camera.right = 22;
    keyLight.shadow.camera.top = 20;
    keyLight.shadow.camera.bottom = -20;
    keyLight.shadow.camera.near = 2;
    keyLight.shadow.camera.far = 65;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.025;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight('#88B8F2', 0.50);
    rimLight.position.set(-16, 12, -18);
    scene.add(rimLight);

    const maxAnisotropy = renderer.capabilities.getMaxAnisotropy();
    const atriumHandle = buildVolumetricAtriumScene(scene, maxAnisotropy, isSoftwareGl);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    // Allow looking upward into the 5D ceiling while preventing clipping under the floor
    controls.maxPolarAngle = Math.PI * 0.68;
    controls.minPolarAngle = 0.10;
    controls.minDistance = 4.2;
    controls.maxDistance = 40;
    controls.target.set(0, 2.2, -0.8);
    controls.update();

    controls.addEventListener('start', () => {
      transitionRef.current.active = false;
    });

    // If launched targeting a specific wing HWA pavilion or the BE-1.0.0 caretaker, frame immediately
    if (initialNodeId === 'be100-caretaker') {
      const cp = atriumHandle.caretaker.group.position;
      camera.position.set(cp.x + 1.8, cp.y + 1.5, cp.z + 4.4);
      controls.target.set(cp.x - 0.5, cp.y - 0.1, cp.z - 0.4);
      controls.update();
    } else if (initialNodeId && initialNodeId !== 'quadbit-core') {
      const targetNode = HWA_CONCEPT_NODES.find((n) => n.id === initialNodeId);
      if (targetNode) {
        const offsetDist = 5.8;
        camera.position.set(
          targetNode.position.x + offsetDist * 0.55,
          3.4,
          targetNode.position.z + offsetDist
        );
        controls.target.set(targetNode.position.x, 2.2, targetNode.position.z);
        controls.update();
      }
    }

    // Raycaster locked to Layer 1 covering all 21 elements (9 monuments + 10 wall murals + 5D sky + BE-1.0.0 caretaker)
    const raycaster = new THREE.Raycaster();
    raycaster.layers.set(1);
    const proxyMeshes = atriumHandle.hitProxies;

    // Input state for Walk Mode (WASD/Arrows + Drag-to-Look)
    const keys = new Set<string>();
    const onKeyDown = (e: KeyboardEvent) => {
      if (document.activeElement?.tagName === 'INPUT') return;
      keys.add(e.code);
    };
    const onKeyUp = (e: KeyboardEvent) => {
      keys.delete(e.code);
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);

    let dragActive = false;
    let pointerDownPos = { x: 0, y: 0 };
    let lastDrag = { x: 0, y: 0 };
    let lastHoverTime = 0;

    const onPointerDown = (e: PointerEvent) => {
      pointerDownPos = { x: e.clientX, y: e.clientY };
      lastDrag = { x: e.clientX, y: e.clientY };
      if (modeRef.current === 'walk') {
        dragActive = true;
        transitionRef.current.active = false;
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      if (modeRef.current === 'walk' && dragActive) {
        const dx = e.clientX - lastDrag.x;
        const dy = e.clientY - lastDrag.y;
        lastDrag = { x: e.clientX, y: e.clientY };
        walkPoseRef.current.yaw -= dx * 0.0045;
        walkPoseRef.current.pitch = Math.max(
          -0.55,
          Math.min(0.95, walkPoseRef.current.pitch - dy * 0.0038)
        );
        return;
      }
      // Throttled hover cursor feedback
      const now = performance.now();
      if (now - lastHoverTime < 80) return;
      lastHoverTime = now;
      const rect = renderer.domElement.getBoundingClientRect();
      _rayMouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      _rayMouse.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(_rayMouse, camera);
      const hits = raycaster.intersectObjects(proxyMeshes, false);
      renderer.domElement.style.cursor = hits.length > 0 ? 'pointer' : 'grab';
    };

    const onPointerUp = (e: PointerEvent) => {
      dragActive = false;
      const moveDist = Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y);
      if (moveDist < 6) {
        const rect = renderer.domElement.getBoundingClientRect();
        _rayMouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        _rayMouse.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
        raycaster.setFromCamera(_rayMouse, camera);
        const hits = raycaster.intersectObjects(proxyMeshes, false);
        if (hits.length > 0) {
          const hitId = hits[0].object.userData.hwaNodeId as string | undefined;
          if (hitId) {
            const resolved = resolveInspectableElement(hitId);
            if (resolved) {
              setSelectedNodeId(resolved.id);
              setDockOpen(true);
              setDetailOpen(true);
              if (modeRef.current === 'orbit') {
                if (resolved.kind === 'monument') {
                  const node = HWA_CONCEPT_NODES.find((n) => n.id === resolved.id);
                  if (node) {
                    const dist = node.id === 'quadbit-core' ? 8.2 : 5.8;
                    transitionRef.current = {
                      active: true,
                      pos: new THREE.Vector3(
                        node.position.x + (node.position.x >= 0 ? -dist * 0.45 : dist * 0.45),
                        3.3,
                        node.position.z + dist
                      ),
                      look: new THREE.Vector3(node.position.x, 2.2, node.position.z),
                    };
                  }
                } else if (resolved.kind === 'artwork') {
                  const art = HWA_WALL_ARTWORKS.find((a) => a.id === resolved.id);
                  if (art) {
                    const nx = Math.sin(art.rotationY) * 7.8;
                    const nz = Math.cos(art.rotationY) * 7.8;
                    transitionRef.current = {
                      active: true,
                      pos: new THREE.Vector3(art.position.x + nx, art.position.y - 0.15, art.position.z + nz),
                      look: new THREE.Vector3(art.position.x, art.position.y - 1.35, art.position.z),
                    };
                  }
                } else if (resolved.kind === 'ceiling') {
                  transitionRef.current = {
                    active: true,
                    pos: new THREE.Vector3(0, 3.0, 14.0),
                    look: new THREE.Vector3(0, 13.8, -2.0),
                  };
                  setActivePreset('ceiling5d');
                } else if (resolved.kind === 'caretaker') {
                  const cp = atriumHandle.caretaker.group.position;
                  transitionRef.current = {
                    active: true,
                    pos: new THREE.Vector3(cp.x + 2.8, cp.y + 1.1, cp.z + 5.6),
                    look: new THREE.Vector3(cp.x, cp.y - 0.35, cp.z),
                  };
                }
              }
            }
          }
        }
      }
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);

    const onResize = () => {
      const w = Math.max(300, container.clientWidth || window.innerWidth);
      const h = Math.max(240, container.clientHeight || window.innerHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    const ro = new ResizeObserver(onResize);
    ro.observe(container);

    // Safe read-only debug handle on window for headless verification
    (window as unknown as { __atrium3d?: unknown }).__atrium3d = {
      getState: () => ({
        mode: modeRef.current,
        selectedNodeId: selectedRef.current,
        selectedKind: resolveInspectableElement(selectedRef.current)?.kind ?? null,
        detailOpen: detailOpenRef.current,
        t: Number(tRef.current.toFixed(2)),
        cameraPos: [
          Number(camera.position.x.toFixed(2)),
          Number(camera.position.y.toFixed(2)),
          Number(camera.position.z.toFixed(2)),
        ],
        nodeCount: HWA_CONCEPT_NODES.length,
        artworkCount: HWA_WALL_ARTWORKS.length,
        inspectableCount: getAllInspectableIds().length,
        penteractVertices: atriumHandle.penteract5D.vertices5D.length,
        penteractEdges: atriumHandle.penteract5D.edges5D.length,
        isSoftwareGl,
      }),
      getElementScreenPos: (id: string) => {
        const anchor = atriumHandle.elementAnchors.get(id);
        if (!anchor) return null;
        const proj = anchor.clone().project(camera);
        const rect = renderer.domElement.getBoundingClientRect();
        return {
          x: Math.round(rect.left + ((proj.x + 1) / 2) * rect.width),
          y: Math.round(rect.top + ((-proj.y + 1) / 2) * rect.height),
          visible: proj.z >= -1 && proj.z <= 1,
        };
      },
    };

    // Frame pacing loop (uses afterDraw on software WebGL per threejs skill!)
    let frameId = 0;
    let disposed = false;
    let lastTime = performance.now();
    let elapsed = 0;
    let lastUiSync = 0;
    let lastNearSent: string | null = null;

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const status = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (status === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function tick() {
      if (disposed) return;
      const now = performance.now();
      const dt = Math.min(Math.max((now - lastTime) / 1000, 0.001), 0.1);
      lastTime = now;
      elapsed += dt;

      // Advance 4D+t clock softly when playing
      if (playingRef.current) {
        tRef.current = (tRef.current + dt * 0.24) % 5;
        if (now - lastUiSync > 220) {
          lastUiSync = now;
          setTValue(Number(tRef.current.toFixed(2)));
        }
      }

      const slice = evaluateVolumetricSlice(tRef.current);

      if (modeRef.current === 'walk') {
        controls.enabled = false;
        const fwd =
          (keys.has('KeyW') || keys.has('ArrowUp') ? 1 : 0) -
          (keys.has('KeyS') || keys.has('ArrowDown') ? 1 : 0);
        const str =
          (keys.has('KeyD') || keys.has('ArrowRight') ? 1 : 0) -
          (keys.has('KeyA') || keys.has('ArrowLeft') ? 1 : 0);

        const nextPose = stepWalkerPosition(
          { x: walkPoseRef.current.x, y: EYE_HEIGHT, z: walkPoseRef.current.z },
          fwd,
          str,
          walkPoseRef.current.yaw,
          dt
        );
        walkPoseRef.current.x = nextPose.x;
        walkPoseRef.current.z = nextPose.z;

        const isMoving = fwd !== 0 || str !== 0;
        const bob = isMoving ? Math.sin(elapsed * 8.5) * 0.055 : 0;
        camera.position.set(nextPose.x, EYE_HEIGHT + bob, nextPose.z);

        const cosP = Math.cos(walkPoseRef.current.pitch);
        _dampTargetLook.set(
          nextPose.x - Math.sin(walkPoseRef.current.yaw) * cosP * 8,
          EYE_HEIGHT + Math.sin(walkPoseRef.current.pitch) * 8 + bob * 0.4,
          nextPose.z - Math.cos(walkPoseRef.current.yaw) * cosP * 8
        );
        camera.lookAt(_dampTargetLook);

        const nearest = findNearestHwaNode(nextPose, 4.9);
        const nextNearId = nearest?.node.id ?? null;
        if (nextNearId !== lastNearSent) {
          lastNearSent = nextNearId;
          setNearNodeId(nextNearId);
        }
      } else {
        controls.enabled = true;
        if (transitionRef.current.active) {
          const factor = 1 - Math.exp(-5.0 * dt);
          camera.position.lerp(transitionRef.current.pos, factor);
          controls.target.lerp(transitionRef.current.look, factor);
          _dampTargetPos.subVectors(camera.position, transitionRef.current.pos);
          if (_dampTargetPos.length() < 0.08) {
            transitionRef.current.active = false;
          }
        }
        controls.update();
      }

      atriumHandle.updateDynamic(slice, elapsed, selectedRef.current, lastNearSent, camera.position);
      renderer.render(scene, camera);

      if (isSoftwareGl) afterDraw(tick);
      else frameId = requestAnimationFrame(tick);
    }

    // Immediate first frame draw
    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      ro.disconnect();
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      controls.dispose();
      atriumHandle.dispose();
      envTex.dispose();
      renderer.dispose();
      delete (window as unknown as { __atrium3d?: unknown }).__atrium3d;
    };
  }, [open, initialNodeId]);

  if (!open) return null;

  function applyPreset(presetId: string) {
    const preset = CAMERA_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    setActivePreset(preset.id);
    if (preset.id === 'ceiling5d') {
      setSelectedNodeId(OUTER_5D_CEILING_ELEMENT.id);
    }
    if (preset.mode === 'walk') {
      setMode('walk');
      walkPoseRef.current = { x: preset.pos.x, z: preset.pos.z, yaw: 0, pitch: 0.04 };
      transitionRef.current.active = false;
    } else {
      setMode('orbit');
      transitionRef.current = {
        active: true,
        pos: new THREE.Vector3(preset.pos.x, preset.pos.y, preset.pos.z),
        look: new THREE.Vector3(preset.target.x, preset.target.y, preset.target.z),
      };
    }
  }

  function stepSelectedElement(delta: number) {
    const currentIdx = Math.max(0, allInspectableIds.indexOf(selectedNodeId ?? 'quadbit-core'));
    const nextId = allInspectableIds[(currentIdx + delta + allInspectableIds.length) % allInspectableIds.length];
    const resolved = resolveInspectableElement(nextId);
    if (!resolved) return;
    setSelectedNodeId(resolved.id);
    setDetailOpen(true);
    if (resolved.kind === 'ceiling') {
      applyPreset('ceiling5d');
    } else if (resolved.kind === 'caretaker') {
      setMode('orbit');
      transitionRef.current = {
        active: true,
        pos: new THREE.Vector3(6.8, 4.1, 7.6),
        look: new THREE.Vector3(3.4, 2.4, 1.8),
      };
    } else if (resolved.kind === 'artwork') {
      const art = HWA_WALL_ARTWORKS.find((a) => a.id === resolved.id);
      if (art) {
        setMode('orbit');
        const nx = Math.sin(art.rotationY) * 7.8;
        const nz = Math.cos(art.rotationY) * 7.8;
        transitionRef.current = {
          active: true,
          pos: new THREE.Vector3(art.position.x + nx, art.position.y - 0.15, art.position.z + nz),
          look: new THREE.Vector3(art.position.x, art.position.y - 1.35, art.position.z),
        };
      }
    } else {
      const node = HWA_CONCEPT_NODES.find((n) => n.id === resolved.id);
      if (node) {
        setMode('orbit');
        const dist = node.id === 'quadbit-core' ? 8.2 : 5.8;
        transitionRef.current = {
          active: true,
          pos: new THREE.Vector3(
            node.position.x + (node.position.x >= 0 ? -dist * 0.45 : dist * 0.45),
            3.3,
            node.position.z + dist
          ),
          look: new THREE.Vector3(node.position.x, 2.2, node.position.z),
        };
      }
    }
  }

  function walkBesideActiveElement() {
    if (!activeElement) return;
    if (activeElement.kind === 'ceiling') {
      setMode('walk');
      setActivePreset('walk');
      walkPoseRef.current = { x: 0, z: 9.2, yaw: 0, pitch: 0.78 };
      return;
    }
    const target = activeElement.walkTarget;
    if (!target) return;
    setMode('walk');
    setActivePreset('walk');
    if (activeElement.kind === 'artwork') {
      const art = HWA_WALL_ARTWORKS.find((a) => a.id === activeElement.id);
      if (art) {
        const yaw = Math.atan2(-(art.position.x - target.x), -(art.position.z - target.z));
        walkPoseRef.current = { x: target.x, z: target.z, yaw, pitch: 0.25 };
        return;
      }
    }
    const node = HWA_CONCEPT_NODES.find((n) => n.id === activeElement.id);
    const lookX = node?.position.x ?? 0;
    const lookZ = node?.position.z ?? 0;
    const yaw = Math.atan2(-(lookX - target.x), -(lookZ - target.z));
    walkPoseRef.current = { x: target.x, z: target.z, yaw, pitch: 0.08 };
  }

  function handleInspectActiveRoom() {
    if (!activeElement?.roomId) return;
    const dest = LAB_DESTINATIONS.find((d) => d.id === activeElement.roomId);
    if (dest) {
      onClose();
      onInspectRoom(dest);
    }
  }

  const quorumPaused = sliceInfo.quorumHonest < 3;
  const kindLabel =
    activeElement?.kind === 'artwork'
      ? 'HWA Wall Plate'
      : activeElement?.kind === 'ceiling'
        ? '5D Space Ceiling'
        : activeElement?.kind === 'caretaker'
          ? 'Caretaker · 4dOS'
          : '3D Concept Pavilion';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="3D+t Volumetric Atrium"
      className="fixed inset-0 z-50 h-[100dvh] w-[100dvw] overflow-hidden bg-[#0D1526] text-[#181A1F] select-none"
    >
      {/* Dedicated isolated WebGL canvas mount — NO sibling blur filters */}
      <div ref={mountRef} className="absolute inset-0 w-full h-full" />

      {webglError && (
        <div className="absolute inset-0 flex items-center justify-center bg-[#F6F4EF] p-6 text-center">
          <div className="max-w-md space-y-3">
            <p className="font-display text-2xl font-medium">3D Atrium unavailable</p>
            <p className="text-sm text-[#52565F]">{webglError}</p>
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2.5 rounded-md bg-[#181A1F] text-white text-xs font-semibold cursor-pointer"
            >
              Return to Atrium
            </button>
          </div>
        </div>
      )}

      {/* Minimal Top Bar (solid rgba, zero backdrop-filter over WebGL) */}
      <header className="pointer-events-none absolute top-0 inset-x-0 z-20 p-3 sm:p-4 flex flex-wrap items-center justify-between gap-2">
        <div className="pointer-events-auto flex items-center gap-2.5 px-3 py-2 rounded-lg bg-[#F8F6F1]/96 border border-[#181A1F]/12 shadow-sm">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#181A1F] hover:text-[#1B4D89] cursor-pointer pr-2.5 border-r border-[#181A1F]/12"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Atrium
          </button>
          <div className="leading-tight">
            <p className="font-display text-sm font-medium text-[#181A1F]">
              3D+t Atrium · 5D Sky Vault
            </p>
            <p className="font-mono text-[10px] text-[#52565F] tabular-nums">
              {sliceInfo.sliceLabel}
            </p>
          </div>
        </div>

        <div className="pointer-events-auto flex items-center gap-2">
          {/* Static Honesty & Quorum Readout */}
          <div className="hidden md:flex items-center gap-2.5 px-3 py-2 rounded-lg bg-[#F8F6F1]/96 border border-[#181A1F]/12 font-mono text-[10px] tabular-nums shadow-sm">
            <span className="text-[#1B4D89] font-semibold">WM={sliceInfo.watermark}</span>
            <span aria-hidden="true" className="text-[#181A1F]/25">|</span>
            <span className={quorumPaused ? 'text-[#B45309] font-semibold' : 'text-[#1B6B56] font-semibold'}>
              Q={sliceInfo.quorumHonest}/4 {quorumPaused ? 'PAUSE' : 'ACCEPT'}
            </span>
            <span aria-hidden="true" className="text-[#181A1F]/25">|</span>
            <span className="text-[#52565F]">H = 0</span>
          </div>

          {onOpenCaretaker && (
            <button
              type="button"
              onClick={onOpenCaretaker}
              className="inline-flex items-center gap-1.5 px-2.5 py-2 rounded-lg bg-[#F8F6F1]/96 border border-[#C59A3F]/50 text-xs font-mono font-semibold text-[#181A1F] hover:bg-[#EFE9DA] shadow-sm cursor-pointer whitespace-nowrap"
            >
              <Shield className="w-3.5 h-3.5 text-[#8A6820]" />
              BE 1.0.0
            </button>
          )}

          {/* Reading lens compact switcher */}
          <label className="sr-only" htmlFor="volumetric-lens-select">
            Reading lens
          </label>
          <select
            id="volumetric-lens-select"
            value={lens}
            onChange={(e) => onChangeLens(e.target.value as LensId)}
            className="px-2.5 py-2 rounded-lg bg-[#F8F6F1]/96 border border-[#181A1F]/12 text-xs font-medium text-[#181A1F] shadow-sm cursor-pointer focus-visible:outline-2 focus-visible:outline-[#1B4D89]"
          >
            {LENS_OPTIONS.map((opt) => (
              <option key={opt.id} value={opt.id}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>
      </header>

      {/* Collapsible Unified Bottom Dock + Expandable Full-Text Element Modal */}
      <div className="pointer-events-none fixed bottom-3 inset-x-0 z-20 flex flex-col items-center px-3 sm:px-4">
        <button
          type="button"
          onClick={() => setDockOpen((prev) => !prev)}
          aria-expanded={dockOpen}
          className="pointer-events-auto inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-t-lg bg-[#F8F6F1]/96 border border-b-0 border-[#181A1F]/14 text-[11px] font-medium text-[#3F444E] hover:text-[#181A1F] cursor-pointer shadow-sm"
        >
          {dockOpen ? (
            <>
              <ChevronDown className="w-3.5 h-3.5" />
              Hide Controls
            </>
          ) : (
            <>
              <ChevronUp className="w-3.5 h-3.5" />
              Show Controls
            </>
          )}
        </button>

        {dockOpen && (
          <div className="pointer-events-auto w-full max-w-[960px] rounded-xl bg-[#F8F6F1]/98 border border-[#181A1F]/14 shadow-2xl p-3 sm:p-4 space-y-3">
            {/* Expanded Full-Text Detail Modal (appears when clicking any element or Full Details) */}
            {activeElement && detailOpen ? (
              <section
                aria-label={`Full details for ${activeElement.title}`}
                className="max-h-[40dvh] overflow-y-auto pr-1 pb-2.5 border-b border-[#181A1F]/12 space-y-2.5 select-text"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2 text-[10px] font-mono">
                      <span className="px-1.5 py-0.5 rounded bg-[#181A1F] text-[#FAF8F4] font-semibold">
                        {kindLabel}
                      </span>
                      <span
                        className="font-bold tracking-wide"
                        style={{ color: activeElement.accentHex }}
                      >
                        {activeElement.code}
                      </span>
                      <span aria-hidden="true" className="text-[#181A1F]/25">·</span>
                      <span className="text-[#52565F]">{activeElement.invariant}</span>
                    </div>
                    <h3 className="font-display text-lg sm:text-xl font-medium text-[#181A1F] leading-snug">
                      {activeElement.title}
                    </h3>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => stepSelectedElement(-1)}
                      aria-label="Previous Atrium element"
                      className="w-7 h-7 rounded-md bg-[#ECE8E0] hover:bg-[#DFD9CE] text-[#181A1F] flex items-center justify-center cursor-pointer"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => stepSelectedElement(1)}
                      aria-label="Next Atrium element"
                      className="w-7 h-7 rounded-md bg-[#ECE8E0] hover:bg-[#DFD9CE] text-[#181A1F] flex items-center justify-center cursor-pointer"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDetailOpen(false)}
                      aria-label="Close full details"
                      className="w-7 h-7 rounded-md bg-[#181A1F] hover:bg-[#2C303A] text-white flex items-center justify-center cursor-pointer ml-1"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Adaptive voice summary + full deep explanation */}
                <div className="space-y-1.5">
                  <p className="text-xs font-medium text-[#1B4D89]">
                    {LENS_OPTIONS.find((l) => l.id === lens)?.label ?? 'Student'} Lens:{' '}
                    <span className="text-[#181A1F] font-normal">
                      {activeElement.summaryByLens[lens]}
                    </span>
                  </p>
                  <p className="text-[13px] leading-[1.6] text-[#3F444E]">
                    {activeElement.deepExplanation}
                  </p>
                </div>

                {/* Sub-concepts & real-world use-cases */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div className="rounded-lg bg-white/90 border border-[#181A1F]/10 p-3 space-y-2">
                    <p className="font-mono text-[10px] font-bold tracking-[0.1em] text-[#1B4D89] uppercase">
                      Sub-Concepts
                    </p>
                    <ul className="space-y-1.5">
                      {activeElement.subConcepts.map((sc) => (
                        <li key={sc.name} className="text-xs leading-[1.45]">
                          <strong className="text-[#181A1F]">{sc.name}:</strong>{' '}
                          <span className="text-[#52565F]">{sc.detail}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="rounded-lg bg-white/90 border border-[#181A1F]/10 p-3 space-y-2">
                    <p className="font-mono text-[10px] font-bold tracking-[0.1em] text-[#1B6B56] uppercase">
                      Real-World Use-Cases
                    </p>
                    <ul className="space-y-1.5">
                      {activeElement.useCases.map((uc) => (
                        <li key={uc.domain} className="text-xs leading-[1.45]">
                          <strong className="text-[#181A1F]">{uc.domain}:</strong>{' '}
                          <span className="text-[#52565F]">{uc.example}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                {/* Footer boundary note + quick actions */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-1">
                  <p className="font-mono text-[10px] text-[#666B75]">
                    {activeElement.labNote} · self_certified = 0 · H = 0
                  </p>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={walkBesideActiveElement}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-[#ECE8E0] hover:bg-[#DFD9CE] text-[11px] font-medium text-[#181A1F] cursor-pointer whitespace-nowrap"
                    >
                      <Footprints className="w-3 h-3" />
                      {activeElement.kind === 'ceiling' ? 'Look Up From Floor' : 'Walk Here'}
                    </button>
                    {activeElement.kind === 'caretaker' && onOpenCaretaker && (
                      <button
                        type="button"
                        onClick={onOpenCaretaker}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-[#8A6820] hover:bg-[#735619] text-[11px] font-semibold text-white cursor-pointer whitespace-nowrap"
                      >
                        <Shield className="w-3 h-3" />
                        Open Caretaker Console
                      </button>
                    )}
                    {activeElement.roomId && (
                      <button
                        type="button"
                        onClick={handleInspectActiveRoom}
                        className="px-2.5 py-1.5 rounded-md bg-[#1B4D89] hover:bg-[#153D6E] text-[11px] font-medium text-white cursor-pointer whitespace-nowrap"
                      >
                        Inspect Room
                      </button>
                    )}
                    {activeElement.arcadeGame && (
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onLaunchArcade(activeElement.arcadeGame!);
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-[#1B6B56] hover:bg-[#145242] text-[11px] font-medium text-white cursor-pointer whitespace-nowrap"
                      >
                        <Gamepad2 className="w-3 h-3" />
                        Play
                      </button>
                    )}
                  </div>
                </div>
              </section>
            ) : activeElement ? (
              /* Compact Preview Strip (keeps 3D viewport wide open until clicked) */
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pb-3 border-b border-[#181A1F]/10">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2 text-[10px] font-mono">
                    <span
                      className="font-bold tracking-wide"
                      style={{ color: activeElement.accentHex }}
                    >
                      {activeElement.code}
                    </span>
                    <span aria-hidden="true" className="text-[#181A1F]/25">·</span>
                    <span className="text-[#52565F]">{activeElement.invariant}</span>
                  </div>
                  <p className="font-display text-base font-medium text-[#181A1F] truncate">
                    {activeElement.title}
                  </p>
                  <p className="text-xs text-[#52565F] leading-[1.45] line-clamp-1">
                    {activeElement.summaryByLens[lens]}
                  </p>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => setDetailOpen(true)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-[#181A1F] hover:bg-[#2C303A] text-[11px] font-semibold text-white cursor-pointer whitespace-nowrap"
                  >
                    <BookOpen className="w-3 h-3" />
                    Full Details
                  </button>
                  <button
                    type="button"
                    onClick={walkBesideActiveElement}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-[#ECE8E0] hover:bg-[#DFD9CE] text-[11px] font-medium text-[#181A1F] cursor-pointer whitespace-nowrap"
                  >
                    <Footprints className="w-3 h-3" />
                    Walk Here
                  </button>
                  {activeElement.kind === 'caretaker' && onOpenCaretaker && (
                    <button
                      type="button"
                      onClick={onOpenCaretaker}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-[#8A6820] hover:bg-[#735619] text-[11px] font-semibold text-white cursor-pointer whitespace-nowrap"
                    >
                      <Shield className="w-3 h-3" />
                      Console
                    </button>
                  )}
                  {activeElement.arcadeGame && (
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onLaunchArcade(activeElement.arcadeGame!);
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-[#1B6B56] hover:bg-[#145242] text-[11px] font-medium text-white cursor-pointer whitespace-nowrap"
                    >
                      <Gamepad2 className="w-3 h-3" />
                      Play
                    </button>
                  )}
                </div>
              </div>
            ) : null}

            {/* Unified Controls Row: Presets + Mode + t-Time Dimension Slider */}
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-1.5">
                {CAMERA_PRESETS.map((preset) => {
                  const isActive = activePreset === preset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => applyPreset(preset.id)}
                      className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                        isActive
                          ? 'bg-[#181A1F] text-white'
                          : preset.id === 'ceiling5d'
                            ? 'bg-[#1E3A5F] text-[#DBEAFE] hover:bg-[#264B7A]'
                            : 'bg-[#ECE8E0]/85 text-[#3F444E] hover:bg-[#DFD9CE] hover:text-[#181A1F]'
                      }`}
                    >
                      {preset.mode === 'walk' ? (
                        <Footprints className="w-3 h-3" />
                      ) : preset.id === 'ceiling5d' ? (
                        <Sparkles className="w-3 h-3" />
                      ) : (
                        <Compass className="w-3 h-3" />
                      )}
                      {preset.label}
                    </button>
                  );
                })}
                {mode === 'walk' && (
                  <span className="ml-1 font-mono text-[10px] text-[#8F5414] whitespace-nowrap">
                    WASD / Drag
                  </span>
                )}
              </div>

              <div className="flex items-center gap-2 shrink-0 lg:w-[290px]">
                <button
                  type="button"
                  onClick={() => setIsPlaying((p) => !p)}
                  aria-label={isPlaying ? 'Pause 4D time axis' : 'Play 4D time axis'}
                  className="w-8 h-8 rounded-md bg-[#181A1F] hover:bg-[#2C303A] text-white flex items-center justify-center shrink-0 cursor-pointer"
                >
                  {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5 fill-current" />}
                </button>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2 font-mono text-[10px] text-[#52565F] tabular-nums mb-0.5 whitespace-nowrap">
                    <label htmlFor="volumetric-t-slider">4D/5D Axis (+t)</label>
                    <span>t = {tValue.toFixed(1)} / 5.0</span>
                  </div>
                  <input
                    id="volumetric-t-slider"
                    type="range"
                    min={0}
                    max={5}
                    step={0.1}
                    value={tValue}
                    onChange={(e) => {
                      setIsPlaying(false);
                      setTValue(Number(e.target.value));
                    }}
                    className="w-full accent-[#1B4D89] cursor-pointer"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setTValue(0);
                    setIsPlaying(false);
                    setDetailOpen(false);
                    applyPreset('overview');
                  }}
                  aria-label="Reset view and time axis"
                  className="w-8 h-8 rounded-md bg-[#ECE8E0] hover:bg-[#DFD9CE] text-[#181A1F] flex items-center justify-center shrink-0 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
