import * as THREE from 'three';
import {
  HWA_CONCEPT_NODES,
  HWA_CONDUIT_EDGES,
  HwaConceptNode,
  VolumetricSliceState,
  generateTesseract4D,
  project4DTo3D,
  rotate4DPoint,
} from './volumetricAtrium';
import {
  HWA_WALL_ARTWORKS,
  HwaWallArtwork,
  OUTER_5D_CEILING_ELEMENT,
  generatePenteract5D,
  project5DTo3D,
  rotate5DPoint,
} from './hwaArtCatalog';
import {
  createApsePortalTexture,
  createArtworkMuralTexture,
  createSpace5DDomeTexture,
  createStarGlowTexture,
} from './atrium5dTextures';
import { BE100_CARETAKER_ID } from './be100Caretaker';

// Pre-allocated zero-GC scratch math objects
const _vA = new THREE.Vector3();
const _vB = new THREE.Vector3();
const _dir = new THREE.Vector3();
const _mid = new THREE.Vector3();
const _up = new THREE.Vector3(0, 1, 0);
const _quat = new THREE.Quaternion();
const _scale = new THREE.Vector3();
const _mat = new THREE.Matrix4();

export interface MonumentRuntime {
  node: HwaConceptNode;
  group: THREE.Group;
  hitProxy: THREE.Mesh;
  haloRing: THREE.Mesh;
  labelSprite: THREE.Sprite;
  // Dynamic handles driven by t-slice
  epochGates?: THREE.Mesh[];
  ban3Shuttle?: THREE.Mesh;
  ban3LightMat?: THREE.MeshStandardMaterial;
  avalancheDrums?: THREE.Object3D[];
  quorumBeams?: THREE.Mesh[];
  quorumCoreMat?: THREE.MeshStandardMaterial;
  quorumNodes?: THREE.Mesh[];
  holonFrames?: THREE.Object3D[];
  rulerVernier?: THREE.Object3D;
  ledgerAmberMats?: THREE.MeshStandardMaterial[];
  selectionGlowMat: THREE.MeshStandardMaterial;
}

export interface TesseractRuntime {
  group: THREE.Group;
  vertexMeshes: THREE.Mesh[];
  edgeMeshes: THREE.Mesh[];
  gimbalOuter: THREE.Mesh;
  gimbalInner: THREE.Mesh;
  coreGem: THREE.Mesh;
  vertices4D: ReturnType<typeof generateTesseract4D>['vertices'];
  edges4D: ReturnType<typeof generateTesseract4D>['edges'];
}

export interface ConduitPacket {
  mesh: THREE.Mesh;
  curve: THREE.CatmullRomCurve3;
  speed: number;
  offset: number;
}

export interface ArtworkRuntime {
  art: HwaWallArtwork;
  group: THREE.Group;
  frameMat: THREE.MeshStandardMaterial;
  hitProxy: THREE.Mesh;
  texture: THREE.CanvasTexture;
}

export interface Penteract5DRuntime {
  group: THREE.Group;
  lineGeo: THREE.BufferGeometry;
  linePositions: Float32Array;
  vertexInstanced: THREE.InstancedMesh;
  vertices5D: ReturnType<typeof generatePenteract5D>['vertices'];
  edges5D: ReturnType<typeof generatePenteract5D>['edges'];
  ringOuter: THREE.Mesh;
  ringInner: THREE.Mesh;
  labelSprite: THREE.Sprite;
  hitProxy: THREE.Mesh;
  starPoints: THREE.Points;
}

export interface Be100CaretakerRuntime {
  group: THREE.Group;
  core: THREE.Mesh;
  ringA: THREE.Mesh;
  ringB: THREE.Mesh;
  crown: THREE.Mesh;
  floorMarker: THREE.Mesh;
  beaconMat: THREE.MeshStandardMaterial;
  labelSprite: THREE.Sprite;
  hitProxy: THREE.Mesh;
}

export interface AtriumSceneHandle {
  monuments: MonumentRuntime[];
  artworks: ArtworkRuntime[];
  tesseract: TesseractRuntime;
  penteract5D: Penteract5DRuntime;
  caretaker: Be100CaretakerRuntime;
  hitProxies: THREE.Object3D[];
  elementAnchors: Map<string, THREE.Vector3>;
  packets: ConduitPacket[];
  dustPoints: THREE.Points;
  updateDynamic: (
    slice: VolumetricSliceState,
    elapsed: number,
    activeId: string | null,
    nearId: string | null,
    cameraPos?: THREE.Vector3
  ) => void;
  dispose: () => void;
}

function createLimestoneTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#CFC5B2';
  ctx.fillRect(0, 0, size, size);

  // Subtle travertine bands and warm grain
  for (let y = 0; y < size; y += 2) {
    const wave = Math.sin(y * 0.045) * 6 + Math.cos(y * 0.13) * 3;
    const tone = 202 + Math.round(wave);
    ctx.fillStyle = `rgb(${tone}, ${tone - 8}, ${tone - 22})`;
    ctx.fillRect(0, y, size, 2);
  }

  // Deterministic subtle stone speckles
  let seed = 1337;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let i = 0; i < 1600; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const w = 1 + rand() * 3;
    ctx.fillStyle = rand() > 0.5 ? 'rgba(130,118,98,0.28)' : 'rgba(242,235,220,0.22)';
    ctx.fillRect(x, y, w, 1.2);
  }

  // Tile mortar grid (4×4 limestone slabs)
  ctx.strokeStyle = 'rgba(115, 104, 88, 0.48)';
  ctx.lineWidth = 2.5;
  const step = size / 4;
  for (let i = 0; i <= 4; i++) {
    const p = i * step;
    ctx.beginPath();
    ctx.moveTo(p, 0);
    ctx.lineTo(p, size);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(0, p);
    ctx.lineTo(size, p);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(8, 7);
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createCompassFloorTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 1024;
  const c = size / 2;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.clearRect(0, 0, size, size);

  // Subtle recessed cream disc
  const grad = ctx.createRadialGradient(c, c, 40, c, c, 480);
  grad.addColorStop(0, 'rgba(232, 224, 207, 0.94)');
  grad.addColorStop(0.68, 'rgba(210, 201, 184, 0.80)');
  grad.addColorStop(1, 'rgba(210, 201, 184, 0.0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(c, c, 480, 0, Math.PI * 2);
  ctx.fill();

  // Concentric brass & slate rings
  const rings = [
    { r: 440, color: '#B89448', lw: 5 },
    { r: 380, color: 'rgba(24, 26, 31, 0.22)', lw: 2 },
    { r: 295, color: '#B89448', lw: 3 },
    { r: 190, color: 'rgba(24, 26, 31, 0.18)', lw: 2 },
  ];
  for (const ring of rings) {
    ctx.strokeStyle = ring.color;
    ctx.lineWidth = ring.lw;
    ctx.beginPath();
    ctx.arc(c, c, ring.r, 0, Math.PI * 2);
    ctx.stroke();
  }

  // West CQNL Cobalt arc & East Incrypt Veridian arc
  ctx.lineWidth = 10;
  ctx.strokeStyle = 'rgba(27, 77, 137, 0.72)';
  ctx.beginPath();
  ctx.arc(c, c, 412, Math.PI * 0.62, Math.PI * 1.38);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(27, 107, 86, 0.72)';
  ctx.beginPath();
  ctx.arc(c, c, 412, -Math.PI * 0.38, Math.PI * 0.38);
  ctx.stroke();

  // Radial epoch ticks
  for (let i = 0; i < 48; i++) {
    const a = (i / 48) * Math.PI * 2;
    const inner = i % 4 === 0 ? 355 : 370;
    ctx.strokeStyle = i % 8 === 0 ? '#8C6A2A' : 'rgba(24, 26, 31, 0.25)';
    ctx.lineWidth = i % 4 === 0 ? 3 : 1.5;
    ctx.beginPath();
    ctx.moveTo(c + Math.cos(a) * inner, c + Math.sin(a) * inner);
    ctx.lineTo(c + Math.cos(a) * 392, c + Math.sin(a) * 392);
    ctx.stroke();
  }

  // Engraved charter inscription along bottom arc
  ctx.fillStyle = '#3F444E';
  ctx.font = '600 22px "IBM Plex Mono", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('CQNL LAB  ←  QUADBIT 3D+t  →  INCRYPT LAB', c, c + 336);
  ctx.font = '500 18px "IBM Plex Mono", monospace';
  ctx.fillStyle = '#7C5A21';
  ctx.fillText('NO MASTERS · NO SLAVES · ALL ARE WELCOME', c, c - 336);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(size / 2, size / 2, 4, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(38, 34, 28, 0.42)');
  grad.addColorStop(0.55, 'rgba(38, 34, 28, 0.16)');
  grad.addColorStop(1, 'rgba(38, 34, 28, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  return tex;
}

function createPlaqueSprite(code: string, title: string, accentHex: string): THREE.Sprite {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;

  // Clean sunlit parchment badge with crisp colored top rule
  ctx.fillStyle = 'rgba(248, 246, 241, 0.94)';
  ctx.beginPath();
  ctx.roundRect(14, 14, 484, 100, 14);
  ctx.fill();

  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 4;
  ctx.stroke();

  ctx.fillStyle = accentHex;
  ctx.fillRect(28, 28, 10, 72);

  ctx.fillStyle = accentHex;
  ctx.font = '700 22px "IBM Plex Mono", monospace';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillText(code, 54, 30);

  ctx.fillStyle = '#181A1F';
  ctx.font = '600 32px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(title, 54, 62);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;

  const mat = new THREE.SpriteMaterial({
    map: tex,
    transparent: true,
    depthWrite: false,
    toneMapped: false,
    opacity: 0.96,
  });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(1.9, 0.48, 1);
  return sprite;
}

function buildAtriumHall(
  scene: THREE.Scene,
  limestoneTex: THREE.CanvasTexture,
  compassTex: THREE.CanvasTexture,
  materials: {
    stone: THREE.MeshStandardMaterial;
    darkStone: THREE.MeshStandardMaterial;
    brass: THREE.MeshPhysicalMaterial;
    cobalt: THREE.MeshStandardMaterial;
    veridian: THREE.MeshStandardMaterial;
    skylightGlass: THREE.MeshPhysicalMaterial;
  }
) {
  const hall = new THREE.Group();

  // Floor
  const floorMat = new THREE.MeshStandardMaterial({
    map: limestoneTex,
    roughness: 0.76,
    metalness: 0.04,
  });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(42, 36), floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  hall.add(floor);

  // Recessed central compass medallion (offset slightly on Y to avoid Z-fighting)
  const compassMat = new THREE.MeshStandardMaterial({
    map: compassTex,
    transparent: true,
    roughness: 0.55,
    metalness: 0.12,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const compassPlane = new THREE.Mesh(new THREE.PlaneGeometry(17.5, 17.5), compassMat);
  compassPlane.rotation.x = -Math.PI / 2;
  compassPlane.position.y = 0.025;
  compassPlane.receiveShadow = true;
  hall.add(compassPlane);

  // Subtle wing walkway strips
  const walkwayWest = new THREE.Mesh(
    new THREE.BoxGeometry(10.5, 0.03, 1.4),
    materials.cobalt
  );
  walkwayWest.position.set(-7.5, 0.015, 0.6);
  hall.add(walkwayWest);

  const walkwayEast = new THREE.Mesh(
    new THREE.BoxGeometry(10.5, 0.03, 1.4),
    materials.veridian
  );
  walkwayEast.position.set(7.5, 0.015, 0.6);
  hall.add(walkwayEast);

  // Central entrance brass spine aisle leading into the core
  const aisleStrip = new THREE.Mesh(
    new THREE.BoxGeometry(0.18, 0.03, 12.2),
    materials.brass
  );
  aisleStrip.position.set(0, 0.016, 8.8);
  hall.add(aisleStrip);

  // Perimeter low plinth dado walls (airy architectural gallery enclosure)
  const wallHeight = 10.6;
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(42, wallHeight, 0.9), materials.stone);
  backWall.position.set(0, wallHeight / 2, -17.6);
  backWall.receiveShadow = true;
  hall.add(backWall);

  // Back wall recessed archway trim (North Apse Portal opening onto 5D Space Field)
  const apseFrame = new THREE.Mesh(new THREE.TorusGeometry(6.8, 0.28, 12, 48, Math.PI), materials.brass);
  apseFrame.position.set(0, 3.2, -17.05);
  hall.add(apseFrame);

  // Twin brass jamb piers grounding the North Apse arch cleanly to the floor
  for (const s of [-6.8, 6.8]) {
    const jamb = new THREE.Mesh(new THREE.BoxGeometry(0.46, 3.35, 0.46), materials.brass);
    jamb.position.set(s, 1.675, -17.05);
    hall.add(jamb);
  }
  const apseSill = new THREE.Mesh(new THREE.BoxGeometry(14.06, 0.24, 0.56), materials.darkStone);
  apseSill.position.set(0, 3.12, -17.05);
  hall.add(apseSill);

  // West & East perimeter low walls with luminous upper clerestory openings
  const sideDadoGeo = new THREE.BoxGeometry(0.85, 1.55, 36);
  const westDado = new THREE.Mesh(sideDadoGeo, materials.darkStone);
  westDado.position.set(-20.4, 0.775, 0);
  hall.add(westDado);

  const eastDado = new THREE.Mesh(sideDadoGeo, materials.darkStone);
  eastDado.position.set(20.4, 0.775, 0);
  hall.add(eastDado);

  // Wing colored cornice ribbons
  const westRibbon = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.16, 35.6), materials.cobalt);
  westRibbon.position.set(-20.4, 1.62, 0);
  hall.add(westRibbon);

  const eastRibbon = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.16, 35.6), materials.veridian);
  eastRibbon.position.set(20.4, 1.62, 0);
  hall.add(eastRibbon);

  // 12 travertine colonnade columns (6 West, 6 East) with capitals & bases
  const colShaftGeo = new THREE.CylinderGeometry(0.42, 0.48, 9.2, 16);
  const colBaseGeo = new THREE.BoxGeometry(1.25, 0.48, 1.25);
  const colCapGeo = new THREE.CylinderGeometry(0.68, 0.46, 0.42, 12);
  const colRingGeo = new THREE.TorusGeometry(0.5, 0.06, 8, 20);

  const zPositions = [-13, -7.8, -2.6, 2.6, 7.8, 13];
  for (const side of [-1, 1]) {
    for (const z of zPositions) {
      const col = new THREE.Group();
      const base = new THREE.Mesh(colBaseGeo, materials.darkStone);
      base.position.y = 0.24;
      base.receiveShadow = true;
      col.add(base);

      const shaft = new THREE.Mesh(colShaftGeo, materials.stone);
      shaft.position.y = 5.0;
      shaft.castShadow = true;
      shaft.receiveShadow = true;
      col.add(shaft);

      const collar = new THREE.Mesh(colRingGeo, materials.brass);
      collar.rotation.x = Math.PI / 2;
      collar.position.y = 0.72;
      col.add(collar);

      const cap = new THREE.Mesh(colCapGeo, materials.brass);
      cap.position.y = 9.75;
      col.add(cap);

      col.position.set(side * 19.4, 0, z);
      hall.add(col);
    }
  }

  // Arched skylight ribs framing the open view up into the 5D Space Field ("outside of the cage")
  const ribCurveGeo = new THREE.TorusGeometry(19.6, 0.22, 10, 48, Math.PI);
  for (const z of zPositions) {
    const rib = new THREE.Mesh(ribCurveGeo, materials.brass);
    rib.position.set(0, 9.5, z);
    rib.scale.set(1, 0.34, 1);
    hall.add(rib);
  }

  // Open brass celestial oculus collar (no opaque ceiling panel — opens directly to 5D space)
  const oculusOuter = new THREE.Mesh(new THREE.TorusGeometry(7.8, 0.22, 12, 64), materials.brass);
  oculusOuter.rotation.x = Math.PI / 2;
  oculusOuter.position.set(0, 15.65, -2.0);
  hall.add(oculusOuter);

  const oculusInner = new THREE.Mesh(new THREE.TorusGeometry(6.2, 0.08, 10, 64), materials.cobalt);
  oculusInner.rotation.x = Math.PI / 2;
  oculusInner.position.set(0, 15.55, -2.0);
  hall.add(oculusInner);

  // Subtle top wall cornice bar framing the gallery edge against the 5D cosmic ceiling
  const northCornice = new THREE.Mesh(new THREE.BoxGeometry(42.4, 0.38, 1.15), materials.darkStone);
  northCornice.position.set(0, 10.65, -17.55);
  hall.add(northCornice);

  // Subtle floor boundary rails behind the entrance (South edge)
  const southRail = new THREE.Mesh(new THREE.BoxGeometry(40, 0.14, 0.14), materials.brass);
  southRail.position.set(0, 0.85, 16.9);
  hall.add(southRail);

  scene.add(hall);
}

function buildMonument(
  node: HwaConceptNode,
  shadowTex: THREE.CanvasTexture,
  isSoftwareGl: boolean,
  materials: {
    stone: THREE.MeshStandardMaterial;
    darkStone: THREE.MeshStandardMaterial;
    brass: THREE.MeshPhysicalMaterial;
    cobalt: THREE.MeshStandardMaterial;
    veridian: THREE.MeshStandardMaterial;
  }
): { runtime: MonumentRuntime; tesseract?: TesseractRuntime } {
  const group = new THREE.Group();
  group.position.set(node.position.x, 0, node.position.z);

  const primaryMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(node.colorHex),
    roughness: 0.36,
    metalness: 0.28,
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(node.accentHex),
    emissive: new THREE.Color(node.accentHex),
    emissiveIntensity: 0.35,
    roughness: 0.28,
    metalness: 0.45,
  });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(node.accentHex),
    transparent: true,
    opacity: isSoftwareGl ? 0.36 : 0.48,
    roughness: 0.08,
    metalness: 0.05,
    clearcoat: 1.0,
    depthWrite: false,
  });
  const selectionGlowMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(node.accentHex),
    emissive: new THREE.Color(node.accentHex),
    emissiveIntensity: 0.4,
    roughness: 0.3,
    metalness: 0.5,
  });

  // Soft contact shadow grounded flush at y=0.018
  const shadowRadius = node.collisionRadius * 1.45;
  const contactShadow = new THREE.Mesh(
    new THREE.PlaneGeometry(shadowRadius * 2, shadowRadius * 2),
    new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.65,
    })
  );
  contactShadow.rotation.x = -Math.PI / 2;
  contactShadow.position.y = 0.018;
  group.add(contactShadow);

  // Stepped architectural plinth (always grounded at y=0)
  const plinthBase = new THREE.Mesh(
    new THREE.CylinderGeometry(node.collisionRadius * 0.92, node.collisionRadius * 1.02, 0.28, 24),
    materials.darkStone
  );
  plinthBase.position.y = 0.14;
  plinthBase.castShadow = true;
  plinthBase.receiveShadow = true;
  group.add(plinthBase);

  const plinthTop = new THREE.Mesh(
    new THREE.CylinderGeometry(node.collisionRadius * 0.78, node.collisionRadius * 0.84, 0.22, 24),
    materials.stone
  );
  plinthTop.position.y = 0.39;
  plinthTop.receiveShadow = true;
  group.add(plinthTop);

  // Interactive ground halo ring
  const haloRing = new THREE.Mesh(
    new THREE.TorusGeometry(node.collisionRadius * 0.95, 0.045, 10, 48),
    selectionGlowMat
  );
  haloRing.rotation.x = Math.PI / 2;
  haloRing.position.y = 0.31;
  group.add(haloRing);

  const runtime: MonumentRuntime = {
    node,
    group,
    hitProxy: new THREE.Mesh(),
    haloRing,
    labelSprite: createPlaqueSprite(node.code, node.shortTitle, node.colorHex),
    selectionGlowMat,
  };

  let tesseractRuntime: TesseractRuntime | undefined;
  let labelHeight = 4.1;

  switch (node.archetype) {
    case 'tesseract': {
      labelHeight = 5.35;
      const tGroup = new THREE.Group();
      tGroup.position.y = 3.15;

      // Pedestal cradle
      const pedestal = new THREE.Mesh(
        new THREE.CylinderGeometry(0.42, 0.65, 0.85, 16),
        materials.brass
      );
      pedestal.position.y = 0.92;
      pedestal.castShadow = true;
      group.add(pedestal);

      // Outer & inner brass gimbals
      const gimbalOuter = new THREE.Mesh(
        new THREE.TorusGeometry(2.15, 0.055, 12, 64),
        materials.brass
      );
      tGroup.add(gimbalOuter);

      const gimbalInner = new THREE.Mesh(
        new THREE.TorusGeometry(1.78, 0.04, 12, 64),
        materials.cobalt
      );
      gimbalInner.rotation.x = Math.PI / 3;
      tGroup.add(gimbalInner);

      const coreGem = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.42, 0),
        new THREE.MeshPhysicalMaterial({
          color: 0xf4c96b,
          emissive: 0xc59a3f,
          emissiveIntensity: 0.45,
          roughness: 0.12,
          metalness: 0.85,
          clearcoat: 1.0,
        })
      );
      tGroup.add(coreGem);

      const data = generateTesseract4D();
      const vertGeo = new THREE.SphereGeometry(0.09, 12, 10);
      const vertexMeshes = data.vertices.map((v) => {
        const mat = new THREE.MeshStandardMaterial({
          color: v.w > 0 ? 0x1b6b56 : 0x1b4d89,
          emissive: v.w > 0 ? 0x10b981 : 0x38bdf8,
          emissiveIntensity: 0.5,
          roughness: 0.25,
          metalness: 0.6,
        });
        const m = new THREE.Mesh(vertGeo, mat);
        tGroup.add(m);
        return m;
      });

      const edgeGeo = new THREE.CylinderGeometry(0.028, 0.028, 1, 6);
      const edgeMeshes = data.edges.map(([a, b]) => {
        const isWEdge = data.vertices[a].w !== data.vertices[b].w;
        const m = new THREE.Mesh(
          edgeGeo,
          isWEdge ? materials.brass : primaryMat
        );
        tGroup.add(m);
        return m;
      });

      group.add(tGroup);
      tesseractRuntime = {
        group: tGroup,
        vertexMeshes,
        edgeMeshes,
        gimbalOuter,
        gimbalInner,
        coreGem,
        vertices4D: data.vertices,
        edges4D: data.edges,
      };
      break;
    }

    case 'ruler': {
      labelHeight = 4.45;
      const spine = new THREE.Mesh(new THREE.BoxGeometry(0.42, 3.6, 0.42), glassMat);
      spine.position.y = 2.3;
      group.add(spine);

      const coreRod = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 3.7, 12), primaryMat);
      coreRod.position.y = 2.3;
      group.add(coreRod);

      for (let i = 0; i < 9; i++) {
        const tick = new THREE.Mesh(
          new THREE.BoxGeometry(i % 2 === 0 ? 0.95 : 0.62, 0.08, 0.22),
          materials.brass
        );
        tick.position.y = 0.8 + i * 0.36;
        tick.castShadow = true;
        group.add(tick);
      }

      const vernier = new THREE.Group();
      const vBar = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.06, 10, 28), accentMat);
      vBar.rotation.x = Math.PI / 2;
      vernier.add(vBar);
      const vFlag = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.16, 0.14), materials.brass);
      vFlag.position.x = 0.55;
      vernier.add(vFlag);
      vernier.position.y = 2.0;
      group.add(vernier);
      runtime.rulerVernier = vernier;

      const cap = new THREE.Mesh(new THREE.ConeGeometry(0.36, 0.48, 8), materials.brass);
      cap.position.y = 4.34;
      group.add(cap);
      break;
    }

    case 'epoch_gates': {
      labelHeight = 4.1;
      const gates: THREE.Mesh[] = [];
      for (let i = 0; i < 5; i++) {
        const gMat = new THREE.MeshStandardMaterial({
          color: 0x1b4d89,
          emissive: 0x38bdf8,
          emissiveIntensity: 0.15,
          roughness: 0.3,
          metalness: 0.65,
        });
        const arch = new THREE.Mesh(new THREE.TorusGeometry(0.85, 0.075, 10, 28, Math.PI), gMat);
        arch.position.set(0, 1.3 + i * 0.38, -1.0 + i * 0.5);
        arch.castShadow = true;
        group.add(arch);
        gates.push(arch);

        // Twin piers grounding each arch
        for (const s of [-0.85, 0.85]) {
          const pier = new THREE.Mesh(
            new THREE.CylinderGeometry(0.055, 0.065, 0.8 + i * 0.38, 8),
            materials.brass
          );
          pier.position.set(s, 0.5 + (0.8 + i * 0.38) / 2, -1.0 + i * 0.5);
          group.add(pier);
        }
      }
      runtime.epochGates = gates;
      break;
    }

    case 'ban3_rail': {
      labelHeight = 4.05;
      for (const s of [-0.72, 0.72]) {
        const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 3.2, 12), materials.brass);
        rail.position.set(s, 2.1, 0);
        rail.castShadow = true;
        group.add(rail);
      }
      for (const y of [0.95, 3.25]) {
        const bumper = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.18, 0.32), primaryMat);
        bumper.position.y = y;
        group.add(bumper);
      }
      const shuttleMat = new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        emissive: 0x1b4d89,
        emissiveIntensity: 0.45,
        roughness: 0.25,
        metalness: 0.55,
      });
      const shuttle = new THREE.Mesh(new THREE.OctahedronGeometry(0.46, 0), shuttleMat);
      shuttle.position.y = 2.1;
      shuttle.castShadow = true;
      group.add(shuttle);
      runtime.ban3Shuttle = shuttle;
      runtime.ban3LightMat = shuttleMat;
      break;
    }

    case 'ledger_arch': {
      labelHeight = 4.35;
      for (const s of [-1.25, 1.25]) {
        const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.38, 3.1, 0.38), materials.stone);
        pillar.position.set(s, 2.05, 0);
        pillar.castShadow = true;
        group.add(pillar);
      }
      const lintel = new THREE.Mesh(new THREE.BoxGeometry(3.1, 0.36, 0.52), materials.brass);
      lintel.position.y = 3.72;
      lintel.castShadow = true;
      group.add(lintel);

      // 7 Gate Ledger lanterns: 5 passed (cobalt/veridian), 2 amber NOT_RUN (V & A)
      const amberMats: THREE.MeshStandardMaterial[] = [];
      for (let i = 0; i < 7; i++) {
        const isNotRun = i >= 5;
        const lampMat = new THREE.MeshStandardMaterial({
          color: isNotRun ? 0xd97706 : 0x10b981,
          emissive: isNotRun ? 0xd97706 : 0x059669,
          emissiveIntensity: isNotRun ? 0.42 : 0.65,
          roughness: 0.22,
          metalness: 0.2,
        });
        if (isNotRun) amberMats.push(lampMat);
        const x = -1.05 + i * 0.35;
        const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.115, 14, 12), lampMat);
        lamp.position.set(x, 3.35, 0);
        group.add(lamp);

        const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.26, 6), materials.brass);
        cord.position.set(x, 3.48, 0);
        group.add(cord);
      }
      runtime.ledgerAmberMats = amberMats;
      break;
    }

    case 'avalanche_drum': {
      labelHeight = 4.35;
      const core = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 3.2, 16), materials.brass);
      core.position.y = 2.1;
      group.add(core);

      const drums: THREE.Object3D[] = [];
      for (let i = 0; i < 4; i++) {
        const drum = new THREE.Group();
        const outer = new THREE.Mesh(
          new THREE.CylinderGeometry(0.86 - i * 0.06, 0.86 - i * 0.06, 0.56, 12),
          i % 2 === 0 ? primaryMat : glassMat
        );
        outer.castShadow = true;
        drum.add(outer);

        const band = new THREE.Mesh(
          new THREE.TorusGeometry(0.89 - i * 0.06, 0.035, 8, 24),
          materials.brass
        );
        band.rotation.x = Math.PI / 2;
        drum.add(band);

        // Contrast indicator nib so rotation is unmistakably clear
        const nib = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.24, 0.2), accentMat);
        nib.position.x = 0.88 - i * 0.06;
        drum.add(nib);

        drum.position.y = 1.05 + i * 0.68;
        group.add(drum);
        drums.push(drum);
      }
      runtime.avalancheDrums = drums;
      break;
    }

    case 'quorum_ring': {
      labelHeight = 4.25;
      const ring = new THREE.Mesh(new THREE.TorusGeometry(1.18, 0.06, 10, 48), materials.brass);
      ring.rotation.x = Math.PI / 2;
      ring.position.y = 2.3;
      group.add(ring);

      const coreMat = new THREE.MeshStandardMaterial({
        color: 0x10b981,
        emissive: 0x10b981,
        emissiveIntensity: 0.55,
        roughness: 0.2,
        metalness: 0.5,
      });
      const center = new THREE.Mesh(new THREE.IcosahedronGeometry(0.38, 0), coreMat);
      center.position.y = 2.3;
      group.add(center);
      runtime.quorumCoreMat = coreMat;

      const beams: THREE.Mesh[] = [];
      const witnessNodes: THREE.Mesh[] = [];
      for (let i = 0; i < 4; i++) {
        const angle = (i / 4) * Math.PI * 2 + Math.PI / 4;
        const px = Math.cos(angle) * 1.18;
        const pz = Math.sin(angle) * 1.18;

        const pylon = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.11, 2.0, 10), materials.darkStone);
        pylon.position.set(px, 1.45, pz);
        pylon.castShadow = true;
        group.add(pylon);

        const capNode = new THREE.Mesh(
          new THREE.SphereGeometry(0.16, 14, 12),
          new THREE.MeshStandardMaterial({
            color: 0x10b981,
            emissive: 0x10b981,
            emissiveIntensity: 0.6,
            roughness: 0.25,
          })
        );
        capNode.position.set(px, 2.3, pz);
        group.add(capNode);
        witnessNodes.push(capNode);

        const beam = new THREE.Mesh(
          new THREE.CylinderGeometry(0.04, 0.04, 0.9, 8),
          new THREE.MeshStandardMaterial({
            color: 0x34d399,
            emissive: 0x10b981,
            emissiveIntensity: 0.5,
            roughness: 0.3,
          })
        );
        beam.position.set(px * 0.5, 2.3, pz * 0.5);
        beam.rotation.z = Math.PI / 2;
        beam.rotation.y = -angle;
        group.add(beam);
        beams.push(beam);
      }
      runtime.quorumBeams = beams;
      runtime.quorumNodes = witnessNodes;
      break;
    }

    case 'holon_corridor': {
      labelHeight = 4.0;
      const frames: THREE.Object3D[] = [];
      for (let i = 0; i < 5; i++) {
        const size = 2.05 - i * 0.31;
        const frameGroup = new THREE.Group();
        const barThick = 0.075;
        const hGeo = new THREE.BoxGeometry(size, barThick, barThick);
        const vGeo = new THREE.BoxGeometry(barThick, size, barThick);
        const fMat = i === 4 ? accentMat : materials.brass;

        const top = new THREE.Mesh(hGeo, fMat);
        top.position.y = size / 2;
        const bot = new THREE.Mesh(hGeo, fMat);
        bot.position.y = -size / 2;
        const left = new THREE.Mesh(vGeo, fMat);
        left.position.x = -size / 2;
        const right = new THREE.Mesh(vGeo, fMat);
        right.position.x = size / 2;
        frameGroup.add(top, bot, left, right);
        frameGroup.position.set(0, 2.1, -0.95 + i * 0.48);
        group.add(frameGroup);
        frames.push(frameGroup);
      }
      const spineThread = new THREE.Mesh(
        new THREE.CylinderGeometry(0.035, 0.035, 2.6, 8),
        accentMat
      );
      spineThread.rotation.x = Math.PI / 2;
      spineThread.position.y = 2.1;
      group.add(spineThread);
      runtime.holonFrames = frames;
      break;
    }

    case 'lineage_obelisk': {
      labelHeight = 4.45;
      // Tier 1: Caesar cipher stone wheel
      const tier1 = new THREE.Mesh(new THREE.CylinderGeometry(0.88, 0.94, 0.85, 20), materials.stone);
      tier1.position.y = 0.92;
      tier1.castShadow = true;
      group.add(tier1);
      const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.92, 0.05, 8, 24), materials.brass);
      wheel.rotation.x = Math.PI / 2;
      wheel.position.y = 1.35;
      group.add(wheel);

      // Tier 2: 6502 brass plate with pins
      const tier2 = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.92, 1.18), primaryMat);
      tier2.position.y = 1.88;
      tier2.castShadow = true;
      group.add(tier2);
      for (let i = 0; i < 4; i++) {
        const pin = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.5, 1.34), materials.brass);
        pin.position.set(-0.36 + i * 0.24, 1.88, 0);
        group.add(pin);
      }

      // Tier 3: Freestanding C11 glass prism + gold capstone
      const tier3 = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.58, 1.35, 6), glassMat);
      tier3.position.y = 3.05;
      group.add(tier3);
      const apex = new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 0), materials.brass);
      apex.position.y = 3.98;
      group.add(apex);
      break;
    }
  }

  // Diegetic floating wayfinding badge
  runtime.labelSprite.position.set(0, labelHeight, 0);
  group.add(runtime.labelSprite);

  // Invisible simplified proxy cylinder on Layer 1 for crisp, fast raycasting
  const proxy = new THREE.Mesh(
    new THREE.CylinderGeometry(node.collisionRadius * 0.9, node.collisionRadius * 0.9, labelHeight, 12),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  proxy.position.y = labelHeight / 2;
  proxy.layers.set(1);
  proxy.userData.hwaNodeId = node.id;
  group.add(proxy);
  runtime.hitProxy = proxy;

  return { runtime, tesseract: tesseractRuntime };
}

function buildWallArtwork(
  art: HwaWallArtwork,
  maxAnisotropy: number,
  materials: {
    darkStone: THREE.MeshStandardMaterial;
    brass: THREE.MeshPhysicalMaterial;
  }
): ArtworkRuntime {
  const group = new THREE.Group();
  group.position.set(art.position.x, art.position.y, art.position.z);
  group.rotation.y = art.rotationY;

  const texture = createArtworkMuralTexture(art, maxAnisotropy);

  // Architectural backing panel
  const backing = new THREE.Mesh(
    new THREE.BoxGeometry(art.width + 0.34, art.height + 0.34, 0.14),
    materials.darkStone
  );
  backing.position.z = -0.08;
  group.add(backing);

  // Highlighting brushed-brass exhibition frame (4 rails around mural)
  const frameMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#C59A3F'),
    emissive: new THREE.Color(art.accentHex),
    emissiveIntensity: 0.08,
    metalness: 0.82,
    roughness: 0.28,
  });
  const ft = 0.11;
  const fd = 0.18;
  const topBar = new THREE.Mesh(new THREE.BoxGeometry(art.width + ft * 2, ft, fd), frameMat);
  topBar.position.set(0, art.height / 2 + ft / 2, 0.03);
  const botBar = new THREE.Mesh(new THREE.BoxGeometry(art.width + ft * 2, ft, fd), frameMat);
  botBar.position.set(0, -art.height / 2 - ft / 2, 0.03);
  const leftBar = new THREE.Mesh(new THREE.BoxGeometry(ft, art.height, fd), frameMat);
  leftBar.position.set(-art.width / 2 - ft / 2, 0, 0.03);
  const rightBar = new THREE.Mesh(new THREE.BoxGeometry(ft, art.height, fd), frameMat);
  rightBar.position.set(art.width / 2 + ft / 2, 0, 0.03);
  group.add(topBar, botBar, leftBar, rightBar);

  // Illuminated mural artwork face (toneMapped: false for razor-sharp diagrams)
  const face = new THREE.Mesh(
    new THREE.PlaneGeometry(art.width, art.height),
    new THREE.MeshBasicMaterial({
      map: texture,
      toneMapped: false,
    })
  );
  face.position.z = 0.05;
  group.add(face);

  // Grounding brass stanchions on West/East colonnade gallery bays down to stone dado (y=1.55)
  if (art.wall === 'west' || art.wall === 'east') {
    const legH = art.position.y - art.height / 2 - 1.55;
    if (legH > 0.1) {
      const legGeo = new THREE.CylinderGeometry(0.055, 0.065, legH, 8);
      for (const sx of [-art.width * 0.36, art.width * 0.36]) {
        const leg = new THREE.Mesh(legGeo, materials.brass);
        leg.position.set(sx, -art.height / 2 - legH / 2, -0.02);
        group.add(leg);
      }
    }
    // Subtle overhead mounting rods anchoring into the colonnade cornice zone
    const hangerGeo = new THREE.CylinderGeometry(0.03, 0.03, 3.6, 6);
    for (const sx of [-art.width * 0.36, art.width * 0.36]) {
      const hanger = new THREE.Mesh(hangerGeo, materials.brass);
      hanger.position.set(sx, art.height / 2 + 1.8, -0.02);
      group.add(hanger);
    }
  }

  // Layer 1 hit proxy box for forgiving click inspection
  const hitProxy = new THREE.Mesh(
    new THREE.BoxGeometry(art.width + 0.4, art.height + 0.4, 0.45),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  hitProxy.position.z = 0.12;
  hitProxy.layers.set(1);
  hitProxy.userData.hwaNodeId = art.id;
  group.add(hitProxy);

  return { art, group, frameMat, hitProxy, texture };
}

function buildPenteract5DCeiling(
  scene: THREE.Scene,
  maxAnisotropy: number,
  materials: { brass: THREE.MeshPhysicalMaterial }
): { penteract: Penteract5DRuntime; domeTex: THREE.CanvasTexture; apseTex: THREE.CanvasTexture } {
  // 1. Deep cosmic 5D Space Field sky dome encircling the Atrium ("outside of the cage")
  const domeTex = createSpace5DDomeTexture(maxAnisotropy);
  const skyDome = new THREE.Mesh(
    new THREE.SphereGeometry(72, 36, 24),
    new THREE.MeshBasicMaterial({
      map: domeTex,
      side: THREE.BackSide,
      toneMapped: false,
      depthWrite: false,
    })
  );
  scene.add(skyDome);

  // 2. North Apse arched window portal gazing directly into the 5D Space Field
  const apseTex = createApsePortalTexture(maxAnisotropy);
  const apsePortal = new THREE.Mesh(
    new THREE.CircleGeometry(6.62, 40, 0, Math.PI),
    new THREE.MeshBasicMaterial({
      map: apseTex,
      toneMapped: false,
      side: THREE.DoubleSide,
    })
  );
  apsePortal.position.set(0, 3.2, -17.09);
  scene.add(apsePortal);

  // 3. Rotating 5D Penteract (32 vertices · 80 edges) hovering above the skylight ribs
  const group = new THREE.Group();
  group.position.set(0, 17.6, -2.0);

  const ringOuter = new THREE.Mesh(
    new THREE.TorusGeometry(6.5, 0.08, 10, 64),
    materials.brass
  );
  ringOuter.rotation.x = Math.PI / 2;
  group.add(ringOuter);

  const ringInner = new THREE.Mesh(
    new THREE.TorusGeometry(5.3, 0.055, 8, 64),
    new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.65, toneMapped: false })
  );
  ringInner.rotation.x = Math.PI * 0.36;
  group.add(ringInner);

  const data5 = generatePenteract5D();
  const linePositions = new Float32Array(data5.edges.length * 6);
  const lineGeo = new THREE.BufferGeometry();
  lineGeo.setAttribute('position', new THREE.BufferAttribute(linePositions, 3));
  const lineMat = new THREE.LineBasicMaterial({
    color: 0x93c5fd,
    transparent: true,
    opacity: 0.85,
    toneMapped: false,
  });
  const lines = new THREE.LineSegments(lineGeo, lineMat);
  lines.frustumCulled = false;
  group.add(lines);

  const vGeo = new THREE.SphereGeometry(0.18, 10, 8);
  const vMat = new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false });
  const vertexInstanced = new THREE.InstancedMesh(vGeo, vMat, data5.vertices.length);
  vertexInstanced.frustumCulled = false;
  const _c = new THREE.Color();
  for (let i = 0; i < data5.vertices.length; i++) {
    const v = data5.vertices[i];
    if (v.v > 0 && v.w > 0) _c.setHex(0xf4c96b); // gold apex
    else if (v.v > 0) _c.setHex(0x34d399); // Incrypt veridian
    else _c.setHex(0x60a5fa); // CQNL cobalt
    vertexInstanced.setColorAt(i, _c);
  }
  if (vertexInstanced.instanceColor) vertexInstanced.instanceColor.needsUpdate = true;
  group.add(vertexInstanced);

  // Sleek floating caption sprite inviting visitors to click the 5D ceiling
  const labelSprite = createPlaqueSprite(
    OUTER_5D_CEILING_ELEMENT.code,
    '5D Penteract · Click Sky',
    '#2563EB'
  );
  labelSprite.position.set(0, -4.4, 2.2);
  labelSprite.scale.set(2.8, 0.7, 1);
  group.add(labelSprite);

  // Invisible Layer 1 hit proxy for clicking the 5D ceiling from anywhere in the hall
  const hitProxy = new THREE.Mesh(
    new THREE.SphereGeometry(6.8, 16, 12),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  hitProxy.layers.set(1);
  hitProxy.userData.hwaNodeId = OUTER_5D_CEILING_ELEMENT.id;
  group.add(hitProxy);

  scene.add(group);

  // 4. Elevated 5D starfield particles drifting across the outer dome ceiling
  const starCount = 340;
  const starPos = new Float32Array(starCount * 3);
  let sSeed = 7717;
  const sRand = () => {
    sSeed = (sSeed * 16807) % 2147483647;
    return (sSeed - 1) / 2147483646;
  };
  for (let i = 0; i < starCount; i++) {
    const theta = sRand() * Math.PI * 2;
    const phi = sRand() * Math.PI * 0.44;
    const r = 24 + sRand() * 24;
    starPos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    starPos[i * 3 + 1] = 12.2 + r * Math.cos(phi) * 0.65;
    starPos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta) - 2.0;
  }
  const starGlowTex = createStarGlowTexture();
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
  const starMat = new THREE.PointsMaterial({
    color: 0xe6f0ff,
    size: 0.44,
    map: starGlowTex,
    transparent: true,
    opacity: 0.9,
    alphaTest: 0.02,
    blending: THREE.AdditiveBlending,
    toneMapped: false,
    depthWrite: false,
  });
  const starPoints = new THREE.Points(starGeo, starMat);
  scene.add(starPoints);

  return {
    penteract: {
      group,
      lineGeo,
      linePositions,
      vertexInstanced,
      vertices5D: data5.vertices,
      edges5D: data5.edges,
      ringOuter,
      ringInner,
      labelSprite,
      hitProxy,
      starPoints,
    },
    domeTex,
    apseTex,
  };
}

function buildBe100CaretakerEntity(
  scene: THREE.Scene,
  materials: {
    brass: THREE.MeshPhysicalMaterial;
    cobalt: THREE.MeshStandardMaterial;
    veridian: THREE.MeshStandardMaterial;
  }
): Be100CaretakerRuntime {
  const group = new THREE.Group();
  group.name = 'be100-caretaker';

  // Obsidian faceted core (Sovereign Kernel body)
  const coreMat = new THREE.MeshPhysicalMaterial({
    color: 0x1a202c,
    metalness: 0.45,
    roughness: 0.28,
    clearcoat: 0.55,
  });
  const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.46, 0), coreMat);
  group.add(core);

  // Subtle brass equatorial collar
  const collar = new THREE.Mesh(
    new THREE.TorusGeometry(0.5, 0.032, 10, 28),
    materials.brass
  );
  collar.rotation.x = Math.PI / 2;
  group.add(collar);

  // Glowing honest-status beacon inside top crown (BAN3 warm brass / cobalt)
  const beaconMat = new THREE.MeshStandardMaterial({
    color: 0xe7b963,
    emissive: 0xc59a3f,
    emissiveIntensity: 0.72,
    roughness: 0.2,
    metalness: 0.3,
  });
  const crown = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.028, 10, 24), beaconMat);
  crown.position.y = 0.74;
  crown.rotation.x = Math.PI / 2;
  group.add(crown);

  // Orthogonal astrolabe gimbal rings (CQNL cobalt + Incrypt veridian nodes)
  const ringA = new THREE.Mesh(
    new THREE.TorusGeometry(0.84, 0.032, 10, 42),
    materials.brass
  );
  const cqnlOrb = new THREE.Mesh(new THREE.SphereGeometry(0.085, 12, 10), new THREE.MeshStandardMaterial({
    color: 0x3b82f6,
    emissive: 0x1b4d89,
    emissiveIntensity: 0.9,
    roughness: 0.25,
  }));
  cqnlOrb.position.set(0.84, 0, 0);
  ringA.add(cqnlOrb);
  const cqnlOrb2 = cqnlOrb.clone();
  cqnlOrb2.position.set(-0.84, 0, 0);
  ringA.add(cqnlOrb2);
  group.add(ringA);

  const ringB = new THREE.Mesh(
    new THREE.TorusGeometry(1.02, 0.026, 10, 48),
    materials.brass
  );
  const incOrb = new THREE.Mesh(new THREE.SphereGeometry(0.085, 12, 10), new THREE.MeshStandardMaterial({
    color: 0x34d399,
    emissive: 0x1b6b56,
    emissiveIntensity: 0.9,
    roughness: 0.25,
  }));
  incOrb.position.set(0, 1.02, 0);
  ringB.add(incOrb);
  const incOrb2 = incOrb.clone();
  incOrb2.position.set(0, -1.02, 0);
  ringB.add(incOrb2);
  group.add(ringB);

  // Lower plumb pin pointing gently toward floor marker
  const pin = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.42, 6), materials.brass);
  pin.rotation.x = Math.PI;
  pin.position.y = -0.66;
  group.add(pin);

  // Plaque floating cleanly above the astrolabe
  const labelSprite = createPlaqueSprite('CARETAKER · 4dOS', 'BE <> 1.0.0', '#C59A3F');
  labelSprite.position.set(0, 1.48, 0);
  labelSprite.scale.set(1.75, 0.44, 1);
  group.add(labelSprite);

  // Generous invisible Layer 1 hit proxy for effortless clicking
  const hitProxy = new THREE.Mesh(
    new THREE.SphereGeometry(1.38, 12, 10),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  hitProxy.layers.set(1);
  hitProxy.userData.hwaNodeId = BE100_CARETAKER_ID;
  group.add(hitProxy);

  // Ground shadow-ring projection gliding directly beneath the caretaker
  const floorMarker = new THREE.Mesh(
    new THREE.RingGeometry(0.42, 0.54, 32),
    new THREE.MeshBasicMaterial({
      color: 0xc59a3f,
      transparent: true,
      opacity: 0.55,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  floorMarker.rotation.x = -Math.PI / 2;
  floorMarker.position.set(5.4, 0.035, 1.8);
  scene.add(floorMarker);

  group.position.set(5.4, 2.9, 1.8);
  scene.add(group);

  return {
    group,
    core,
    ringA,
    ringB,
    crown,
    floorMarker,
    beaconMat,
    labelSprite,
    hitProxy,
  };
}

export function buildVolumetricAtriumScene(
  scene: THREE.Scene,
  maxAnisotropy: number,
  isSoftwareGl: boolean
): AtriumSceneHandle {
  const limestoneTex = createLimestoneTexture(maxAnisotropy);
  const compassTex = createCompassFloorTexture(maxAnisotropy);
  const shadowTex = createContactShadowTexture();

  const materials = {
    stone: new THREE.MeshStandardMaterial({
      color: 0xc9bea8,
      roughness: 0.84,
      metalness: 0.02,
    }),
    darkStone: new THREE.MeshStandardMaterial({
      color: 0x2d323a,
      roughness: 0.72,
      metalness: 0.14,
    }),
    brass: new THREE.MeshPhysicalMaterial({
      color: 0xc59a3f,
      metalness: 0.88,
      roughness: 0.24,
      clearcoat: 0.25,
    }),
    cobalt: new THREE.MeshStandardMaterial({
      color: 0x1b4d89,
      roughness: 0.42,
      metalness: 0.25,
    }),
    veridian: new THREE.MeshStandardMaterial({
      color: 0x1b6b56,
      roughness: 0.42,
      metalness: 0.25,
    }),
    skylightGlass: new THREE.MeshPhysicalMaterial({
      color: 0xf4f8fc,
      emissive: 0xfff8e7,
      emissiveIntensity: 0.35,
      transparent: true,
      opacity: isSoftwareGl ? 0.55 : 0.65,
      roughness: 0.1,
      metalness: 0,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  };

  buildAtriumHall(scene, limestoneTex, compassTex, materials);

  const { penteract: penteract5D, domeTex, apseTex } = buildPenteract5DCeiling(
    scene,
    maxAnisotropy,
    materials
  );

  const caretaker = buildBe100CaretakerEntity(scene, materials);

  const monuments: MonumentRuntime[] = [];
  let tesseract!: TesseractRuntime;
  const hitProxies: THREE.Object3D[] = [penteract5D.hitProxy, caretaker.hitProxy];
  const elementAnchors = new Map<string, THREE.Vector3>();
  elementAnchors.set(OUTER_5D_CEILING_ELEMENT.id, new THREE.Vector3(0, 17.6, -2.0));
  elementAnchors.set(BE100_CARETAKER_ID, caretaker.group.position.clone());

  for (const node of HWA_CONCEPT_NODES) {
    const built = buildMonument(node, shadowTex, isSoftwareGl, materials);
    scene.add(built.runtime.group);
    monuments.push(built.runtime);
    hitProxies.push(built.runtime.hitProxy);
    elementAnchors.set(node.id, new THREE.Vector3(node.position.x, 2.5, node.position.z));
    if (built.tesseract) tesseract = built.tesseract;
  }

  const artworks: ArtworkRuntime[] = [];
  for (const art of HWA_WALL_ARTWORKS) {
    const builtArt = buildWallArtwork(art, maxAnisotropy, materials);
    scene.add(builtArt.group);
    artworks.push(builtArt);
    hitProxies.push(builtArt.hitProxy);
    elementAnchors.set(art.id, new THREE.Vector3(art.position.x, art.position.y, art.position.z));
  }

  // Overhead 3D+t conduit tubes + moving signal packets
  const nodeMap = new Map(HWA_CONCEPT_NODES.map((n) => [n.id, n]));
  const packets: ConduitPacket[] = [];
  const packetGeo = new THREE.SphereGeometry(0.11, 10, 8);

  for (let i = 0; i < HWA_CONDUIT_EDGES.length; i++) {
    const edge = HWA_CONDUIT_EDGES[i];
    const from = nodeMap.get(edge.from);
    const to = nodeMap.get(edge.to);
    if (!from || !to) continue;

    const p0 = new THREE.Vector3(from.position.x, 2.2, from.position.z);
    const p2 = new THREE.Vector3(to.position.x, 2.2, to.position.z);
    const p1 = new THREE.Vector3(
      (from.position.x + to.position.x) * 0.5,
      2.2 + edge.arcHeight,
      (from.position.z + to.position.z) * 0.5
    );
    const curve = new THREE.CatmullRomCurve3([p0, p1, p2]);
    const tubeGeo = new THREE.TubeGeometry(curve, 24, 0.032, 6, false);
    const tubeMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(edge.colorHex),
      transparent: true,
      opacity: 0.42,
      roughness: 0.35,
      metalness: 0.45,
    });
    scene.add(new THREE.Mesh(tubeGeo, tubeMat));

    const pMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(edge.colorHex),
      emissive: new THREE.Color(edge.colorHex),
      emissiveIntensity: 1.0,
      roughness: 0.2,
    });
    const packet = new THREE.Mesh(packetGeo, pMat);
    scene.add(packet);
    packets.push({
      mesh: packet,
      curve,
      speed: 0.2 + (i % 3) * 0.07,
      offset: (i * 0.31) % 1,
    });
  }

  // Sunlit volumetric dust motes gently floating beneath the skylight oculus
  const moteCount = 120;
  const motePositions = new Float32Array(moteCount * 3);
  let seed = 4201;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let i = 0; i < moteCount; i++) {
    motePositions[i * 3] = (rand() - 0.5) * 32;
    motePositions[i * 3 + 1] = 1.2 + rand() * 11.5;
    motePositions[i * 3 + 2] = (rand() - 0.5) * 26;
  }
  const moteGeo = new THREE.BufferGeometry();
  moteGeo.setAttribute('position', new THREE.BufferAttribute(motePositions, 3));
  const moteGlowTex = createStarGlowTexture();
  const moteMat = new THREE.PointsMaterial({
    color: 0xe6c77a,
    size: 0.14,
    map: moteGlowTex,
    transparent: true,
    opacity: 0.48,
    alphaTest: 0.02,
    depthWrite: false,
  });
  const dustPoints = new THREE.Points(moteGeo, moteMat);
  scene.add(dustPoints);

  const projectedVerts: THREE.Vector3[] = tesseract.vertices4D.map(() => new THREE.Vector3());
  const projected5D: THREE.Vector3[] = penteract5D.vertices5D.map(() => new THREE.Vector3());

  function updateDynamic(
    slice: VolumetricSliceState,
    elapsed: number,
    activeId: string | null,
    nearId: string | null,
    cameraPos?: THREE.Vector3
  ) {
    // 1. Update central 4D tesseract projection
    const angles = {
      xy: slice.angles.xy + elapsed * 0.14,
      xw: slice.angles.xw + elapsed * 0.24,
      yw: slice.angles.yw + elapsed * 0.12,
      zw: slice.angles.zw + elapsed * 0.18,
    };
    for (let i = 0; i < tesseract.vertices4D.length; i++) {
      const r4 = rotate4DPoint(tesseract.vertices4D[i], angles);
      const p3 = project4DTo3D(r4, 3.3, 1.5);
      projectedVerts[i].set(p3.x, p3.y, p3.z);
      tesseract.vertexMeshes[i].position.copy(projectedVerts[i]);
    }
    for (let i = 0; i < tesseract.edges4D.length; i++) {
      const [a, b] = tesseract.edges4D[i];
      _vA.copy(projectedVerts[a]);
      _vB.copy(projectedVerts[b]);
      _dir.subVectors(_vB, _vA);
      const len = _dir.length();
      _mid.addVectors(_vA, _vB).multiplyScalar(0.5);
      const mesh = tesseract.edgeMeshes[i];
      mesh.position.copy(_mid);
      if (len > 1e-4) {
        _dir.divideScalar(len);
        _quat.setFromUnitVectors(_up, _dir);
        mesh.quaternion.copy(_quat);
        _scale.set(1, len, 1);
        mesh.scale.copy(_scale);
      }
    }
    tesseract.gimbalOuter.rotation.y = elapsed * 0.2 + slice.t * 0.3;
    tesseract.gimbalInner.rotation.z = -elapsed * 0.35 + slice.t * 0.2;
    tesseract.coreGem.rotation.y = -elapsed * 0.65;
    tesseract.coreGem.rotation.x = elapsed * 0.4;

    // 2. Update each HWA monument's dynamic sculptural cues
    for (const m of monuments) {
      const isFocused = m.node.id === activeId;
      const isNear = m.node.id === nearId;
      m.selectionGlowMat.emissiveIntensity = isFocused ? 1.5 : isNear ? 0.9 : 0.25;
      m.haloRing.scale.setScalar(isFocused ? 1.09 : isNear ? 1.04 : 1.0);
      m.labelSprite.scale.set(
        isFocused ? 1.92 : 1.62,
        isFocused ? 0.48 : 0.41,
        1
      );
      if (cameraPos) {
        m.labelSprite.getWorldPosition(_vA);
        const dist = cameraPos.distanceTo(_vA);
        const nearFade = THREE.MathUtils.clamp((dist - 3.8) / 2.8, 0.0, 1.0);
        const farFade = THREE.MathUtils.clamp(1.0 - (dist - 28.0) / 18.0, 0.78, 1.0);
        const spriteMat = m.labelSprite.material as THREE.SpriteMaterial;
        const targetOpacity = (isFocused ? 1.0 : 0.94) * nearFade * farFade;
        spriteMat.opacity = targetOpacity;
        m.labelSprite.visible = targetOpacity > 0.04;
      }

      if (m.rulerVernier) {
        const yTarget = 1.0 + ((slice.t / 5) * 2.55);
        m.rulerVernier.position.y = yTarget;
        m.rulerVernier.rotation.y = slice.t * 0.8 + elapsed * 0.4;
      }

      if (m.epochGates) {
        for (let i = 0; i < m.epochGates.length; i++) {
          const mat = m.epochGates[i].material as THREE.MeshStandardMaterial;
          if (i < slice.epoch) {
            mat.color.setHex(0x64748b);
            mat.emissiveIntensity = 0.05;
          } else if (i === slice.epoch) {
            mat.color.setHex(0x38bdf8);
            mat.emissiveIntensity = 0.95;
          } else {
            mat.color.setHex(0x1b4d89);
            mat.emissiveIntensity = 0.22;
          }
        }
      }

      if (m.ban3Shuttle && m.ban3LightMat) {
        if (slice.ban3Clamped) {
          m.ban3Shuttle.position.y = 2.68;
          m.ban3LightMat.color.setHex(0xf59e0b);
          m.ban3LightMat.emissive.setHex(0xd97706);
          m.ban3LightMat.emissiveIntensity = 0.95;
        } else {
          m.ban3Shuttle.position.y = 2.1 + Math.sin(elapsed * 1.4 + slice.t * 1.6) * 0.56;
          m.ban3LightMat.color.setHex(0x38bdf8);
          m.ban3LightMat.emissive.setHex(0x1b4d89);
          m.ban3LightMat.emissiveIntensity = 0.45;
        }
        m.ban3Shuttle.rotation.y = elapsed * 0.9;
      }

      if (m.avalancheDrums) {
        for (let i = 0; i < m.avalancheDrums.length; i++) {
          const dir = i % 2 === 0 ? 1 : -1;
          m.avalancheDrums[i].rotation.y = slice.t * (1.2 + i * 0.85) * dir + elapsed * 0.35 * dir;
        }
      }

      if (m.quorumBeams && m.quorumCoreMat && m.quorumNodes) {
        const paused = slice.quorumHonest < 3;
        m.quorumCoreMat.color.setHex(paused ? 0xd97706 : 0x10b981);
        m.quorumCoreMat.emissive.setHex(paused ? 0xb45309 : 0x10b981);
        m.quorumCoreMat.emissiveIntensity = paused ? 0.85 : 0.55;
        for (let i = 0; i < 4; i++) {
          const faulted = paused && i >= 2;
          const bm = m.quorumBeams[i].material as THREE.MeshStandardMaterial;
          const nm = m.quorumNodes[i].material as THREE.MeshStandardMaterial;
          bm.color.setHex(faulted ? 0xd97706 : 0x34d399);
          bm.emissive.setHex(faulted ? 0xb45309 : 0x10b981);
          bm.emissiveIntensity = faulted ? 0.12 : 0.55;
          nm.color.setHex(faulted ? 0xd97706 : 0x10b981);
          nm.emissive.setHex(faulted ? 0xb45309 : 0x10b981);
          nm.emissiveIntensity = faulted ? 0.25 : 0.7;
        }
      }

      if (m.holonFrames) {
        for (let i = 0; i < m.holonFrames.length; i++) {
          m.holonFrames[i].rotation.z = Math.sin(elapsed * 0.45 + i * 0.5 + slice.t * 0.6) * 0.18;
        }
      }

      if (m.ledgerAmberMats) {
        for (const am of m.ledgerAmberMats) {
          am.emissiveIntensity = 0.35 + Math.sin(elapsed * 1.1) * 0.12;
        }
      }
    }

    // 3. Move 3D+t conduit packets along curves
    for (let i = 0; i < packets.length; i++) {
      const p = packets[i];
      const u = (p.offset + elapsed * p.speed + slice.t * 0.14) % 1;
      p.curve.getPointAt(u, _vA);
      p.mesh.position.copy(_vA);
    }

    // 4. Slow ambient sunlit dust drift
    dustPoints.rotation.y = elapsed * 0.025;

    // 5. Update 10 framed HWA wall art highlight borders
    for (const a of artworks) {
      const isActive = a.art.id === activeId;
      a.frameMat.emissiveIntensity = isActive ? 0.85 : 0.08;
    }

    // 6. Update overhead 5D Penteract ("outside of the cage")
    const r5 = {
      xy: elapsed * 0.08 + slice.t * 0.12,
      xw: elapsed * 0.14 + slice.t * 0.25,
      yv: elapsed * 0.11 + slice.t * 0.21,
      zw: elapsed * 0.09 + slice.t * 0.18,
      wv: elapsed * 0.17 + slice.t * 0.30,
    };
    for (let i = 0; i < penteract5D.vertices5D.length; i++) {
      const rot = rotate5DPoint(penteract5D.vertices5D[i], r5);
      const p3 = project5DTo3D(rot, 5.2);
      projected5D[i].set(p3.x, p3.y, p3.z);
      _mat.makeTranslation(p3.x, p3.y, p3.z);
      penteract5D.vertexInstanced.setMatrixAt(i, _mat);
    }
    penteract5D.vertexInstanced.instanceMatrix.needsUpdate = true;

    const lp = penteract5D.linePositions;
    for (let i = 0; i < penteract5D.edges5D.length; i++) {
      const [a, b] = penteract5D.edges5D[i];
      const va = projected5D[a];
      const vb = projected5D[b];
      const idx = i * 6;
      lp[idx] = va.x;
      lp[idx + 1] = va.y;
      lp[idx + 2] = va.z;
      lp[idx + 3] = vb.x;
      lp[idx + 4] = vb.y;
      lp[idx + 5] = vb.z;
    }
    penteract5D.lineGeo.attributes.position.needsUpdate = true;

    penteract5D.ringOuter.rotation.z = elapsed * 0.09;
    penteract5D.ringInner.rotation.z = -elapsed * 0.16;
    penteract5D.starPoints.rotation.y = elapsed * 0.015;
    const isCeilingActive = activeId === OUTER_5D_CEILING_ELEMENT.id;
    penteract5D.labelSprite.scale.set(
      isCeilingActive ? 3.2 : 2.8,
      isCeilingActive ? 0.8 : 0.7,
      1
    );

    // 7. Gentle autonomous patrol of BE <> 1.0.0 Caretaker around the core
    const patrolAngle = elapsed * 0.22 + 0.35;
    const cx = Math.cos(patrolAngle) * 5.6;
    const cz = Math.sin(patrolAngle) * 4.4 + 0.8;
    const cy = 2.95 + Math.sin(elapsed * 1.1) * 0.16;
    caretaker.group.position.set(cx, cy, cz);
    caretaker.floorMarker.position.set(cx, 0.035, cz);
    caretaker.core.rotation.y = elapsed * 0.55;
    caretaker.core.rotation.x = Math.sin(elapsed * 0.4) * 0.22;
    caretaker.ringA.rotation.x = elapsed * 0.5 + slice.t * 0.2;
    caretaker.ringA.rotation.y = elapsed * 0.32;
    caretaker.ringB.rotation.z = -elapsed * 0.42;
    caretaker.ringB.rotation.y = -elapsed * 0.28 + slice.t * 0.15;
    const caretakerActive = activeId === BE100_CARETAKER_ID;
    const ban3OrPause = slice.ban3Clamped || slice.quorumHonest < 3;
    caretaker.beaconMat.color.setHex(ban3OrPause ? 0xf59e0b : 0xe7b963);
    caretaker.beaconMat.emissive.setHex(ban3OrPause ? 0xb45309 : 0xc59a3f);
    caretaker.beaconMat.emissiveIntensity = caretakerActive ? 1.45 : ban3OrPause ? 1.15 : 0.72;
    caretaker.labelSprite.scale.set(
      caretakerActive ? 1.72 : 1.42,
      caretakerActive ? 0.43 : 0.36,
      1
    );
    elementAnchors.get(BE100_CARETAKER_ID)?.set(cx, cy, cz);
  }

  function dispose() {
    limestoneTex.dispose();
    compassTex.dispose();
    shadowTex.dispose();
    domeTex.dispose();
    apseTex.dispose();
    moteGlowTex.dispose();
    for (const a of artworks) {
      a.texture.dispose();
    }
    scene.traverse((obj) => {
      if ((obj as THREE.Mesh).geometry) {
        (obj as THREE.Mesh).geometry.dispose();
      }
      const mat = (obj as THREE.Mesh).material;
      if (Array.isArray(mat)) {
        mat.forEach((m) => m.dispose());
      } else if (mat) {
        if ((mat as THREE.SpriteMaterial).map) {
          (mat as THREE.SpriteMaterial).map?.dispose();
        }
        mat.dispose();
      }
    });
  }

  return {
    monuments,
    artworks,
    tesseract,
    penteract5D,
    caretaker,
    hitProxies,
    elementAnchors,
    packets,
    dustPoints,
    updateDynamic,
    dispose,
  };
}
