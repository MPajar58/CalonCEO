import * as THREE from 'three';
import { getHouseTier, WORLD_SPOTS } from './data';
import {
  createBuildingFacadeTexture,
  createGentengTexture,
  createGrassTexture,
  createPavingTexture,
  createRoadTexture,
  createSignTexture,
  createStripedAwningTexture,
  createTileFloorTexture,
  createWoodPlankTexture,
} from './textures';

export interface SkyUniforms {
  uZenith: { value: THREE.Color };
  uHorizon: { value: THREE.Color };
  uGround: { value: THREE.Color };
  uSunDir: { value: THREE.Vector3 };
  uSunGlow: { value: number };
}

export interface WorldHandles {
  outdoorGroup: THREE.Group;
  houseInteriorGroup: THREE.Group;
  playerHouseExteriorSlot: THREE.Group;
  skyUniforms: SkyUniforms;
  streetLights: THREE.PointLight[];
  lampBulbMats: THREE.MeshStandardMaterial[];
  clouds: THREE.Group[];
  rainSystem: THREE.LineSegments;
  rainPositions: Float32Array;
  flagMesh: THREE.Mesh;
  colliders: { minX: number; maxX: number; minZ: number; maxZ: number }[];
  rebuildPlayerHouse: (level: number, ownedAssets: string[]) => void;
  dispose: () => void;
}

function createGabledRoofGeometry(width: number, height: number, depth: number): THREE.ExtrudeGeometry {
  const hw = width * 0.5;
  const shape = new THREE.Shape();
  shape.moveTo(-hw, 0);
  shape.lineTo(0, height);
  shape.lineTo(hw, 0);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: 0.09,
    bevelSize: 0.08,
    bevelSegments: 2,
  });
  geo.translate(0, 0, -depth * 0.5);
  return geo;
}

function createCurvedRoofTierGeometry(bottomR: number, topR: number, height: number): THREE.LatheGeometry {
  const pts = [
    new THREE.Vector2(bottomR, 0),
    new THREE.Vector2(bottomR * 0.82, height * 0.28),
    new THREE.Vector2((bottomR + topR) * 0.44, height * 0.62),
    new THREE.Vector2(topR, height),
  ];
  const geo = new THREE.LatheGeometry(pts, 4);
  geo.rotateY(Math.PI / 4);
  return geo;
}

function createOnionDomeGeometry(radius: number, height: number): THREE.LatheGeometry {
  const pts: THREE.Vector2[] = [];
  const steps = 16;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    let r: number;
    if (t < 0.25) {
      r = radius * (0.82 + Math.sin((t / 0.25) * Math.PI * 0.5) * 0.22);
    } else {
      const u = (t - 0.25) / 0.75;
      r = radius * 1.04 * Math.pow(Math.cos(u * Math.PI * 0.5), 1.35);
    }
    pts.push(new THREE.Vector2(Math.max(0.01, r), t * height));
  }
  return new THREE.LatheGeometry(pts, 28);
}

function createColumnGeometry(radius: number, height: number): THREE.LatheGeometry {
  const pts = [
    new THREE.Vector2(radius * 1.45, 0),
    new THREE.Vector2(radius * 1.42, height * 0.06),
    new THREE.Vector2(radius * 1.08, height * 0.1),
    new THREE.Vector2(radius * 0.96, height * 0.5),
    new THREE.Vector2(radius * 0.86, height * 0.88),
    new THREE.Vector2(radius * 1.25, height * 0.93),
    new THREE.Vector2(radius * 1.4, height),
  ];
  return new THREE.LatheGeometry(pts, 16);
}

function createArchedWindowFrame(w: number, h: number, depth: number): THREE.ExtrudeGeometry {
  const hw = w * 0.5;
  const r = hw;
  const bodyH = Math.max(0.1, h - r);
  const shape = new THREE.Shape();
  shape.moveTo(-hw, 0);
  shape.lineTo(hw, 0);
  shape.lineTo(hw, bodyH);
  shape.absarc(0, bodyH, r, 0, Math.PI, false);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelSize: 0.02,
    bevelThickness: 0.02,
    bevelSegments: 2,
  });
  geo.translate(0, 0, -depth * 0.5);
  return geo;
}

export function buildGameWorld(maxAnisotropy = 4): WorldHandles {
  const outdoorGroup = new THREE.Group();
  const houseInteriorGroup = new THREE.Group();
  houseInteriorGroup.visible = false;

  const playerHouseExteriorSlot = new THREE.Group();
  playerHouseExteriorSlot.position.set(-24, 0, 4);
  outdoorGroup.add(playerHouseExteriorSlot);

  const interiorDynamicSlot = new THREE.Group();
  houseInteriorGroup.add(interiorDynamicSlot);

  const disposables: { dispose: () => void }[] = [];
  const streetLights: THREE.PointLight[] = [];
  const lampBulbMats: THREE.MeshStandardMaterial[] = [];
  const clouds: THREE.Group[] = [];
  const colliders: { minX: number; maxX: number; minZ: number; maxZ: number }[] = [];

  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  // --- Procedural Atmospheric Sky Gradient Dome ---
  const skyUniforms: SkyUniforms = {
    uZenith: { value: new THREE.Color('#2f78c4') },
    uHorizon: { value: new THREE.Color('#cfe9f7') },
    uGround: { value: new THREE.Color('#8fb596') },
    uSunDir: { value: new THREE.Vector3(0.45, 0.58, 0.35).normalize() },
    uSunGlow: { value: 1.0 },
  };
  const skyDomeMat = track(
    new THREE.ShaderMaterial({
      uniforms: skyUniforms as unknown as Record<string, THREE.IUniform>,
      vertexShader: `
        varying vec3 vWorldPos;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldPos = wp.xyz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        uniform vec3 uZenith;
        uniform vec3 uHorizon;
        uniform vec3 uGround;
        uniform vec3 uSunDir;
        uniform float uSunGlow;
        varying vec3 vWorldPos;
        void main() {
          vec3 dir = normalize(vWorldPos);
          float h = dir.y;
          vec3 col = h >= 0.0
            ? mix(uHorizon, uZenith, pow(clamp(h, 0.0, 1.0), 0.55))
            : mix(uHorizon, uGround, clamp(-h * 3.5, 0.0, 1.0));
          float sunAmt = max(dot(dir, normalize(uSunDir)), 0.0);
          col += vec3(1.0, 0.9, 0.68) * pow(sunAmt, 24.0) * 0.42 * uSunGlow;
          col += vec3(1.0, 0.98, 0.92) * smoothstep(0.996, 0.9992, sunAmt) * 0.85 * uSunGlow;
          gl_FragColor = vec4(col, 1.0);
        }
      `,
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
    })
  );
  const skyDome = new THREE.Mesh(track(new THREE.SphereGeometry(210, 32, 20)), skyDomeMat);
  outdoorGroup.add(skyDome);

  // Shared PBR Textures & Materials
  const grassTex = track(createGrassTexture(maxAnisotropy));
  const roadHTex = track(createRoadTexture(true, maxAnisotropy));
  const roadVTex = track(createRoadTexture(false, maxAnisotropy));
  const pavingTex = track(createPavingTexture('#d7d0c1', maxAnisotropy));
  const woodDeckTex = track(createWoodPlankTexture('#9a6a42', maxAnisotropy));
  const gentengRed = track(createGentengTexture('#b65336', maxAnisotropy));
  const gentengBrown = track(createGentengTexture('#6d4029', maxAnisotropy));
  const officeGlassTex = track(createBuildingFacadeTexture('#2b4f69', '#a5e1fa', maxAnisotropy));
  const rukoTex = track(createBuildingFacadeTexture('#f2e9d8', '#7fb5d4', maxAnisotropy));

  const groundMat = track(new THREE.MeshStandardMaterial({ map: grassTex, roughness: 0.95, metalness: 0 }));
  const pavingMat = track(new THREE.MeshStandardMaterial({ map: pavingTex, roughness: 0.86, polygonOffset: true, polygonOffsetFactor: -1 }));
  const woodDeckMat = track(new THREE.MeshStandardMaterial({ map: woodDeckTex, roughness: 0.78 }));
  const roadHMat = track(new THREE.MeshStandardMaterial({ map: roadHTex, roughness: 0.88, polygonOffset: true, polygonOffsetFactor: -2 }));
  const roadVMat = track(new THREE.MeshStandardMaterial({ map: roadVTex, roughness: 0.88, polygonOffset: true, polygonOffsetFactor: -2 }));
  const plasterMat = track(new THREE.MeshStandardMaterial({ color: '#f3ede1', roughness: 0.84 }));
  const woodMat = track(new THREE.MeshStandardMaterial({ color: '#784e2c', roughness: 0.78 }));
  const darkWoodMat = track(new THREE.MeshStandardMaterial({ color: '#4c321e', roughness: 0.72 }));
  const roofRedMat = track(new THREE.MeshStandardMaterial({ map: gentengRed, roughness: 0.68 }));
  const roofBrownMat = track(new THREE.MeshStandardMaterial({ map: gentengBrown, roughness: 0.68 }));
  const waterMat = track(new THREE.MeshPhysicalMaterial({ color: '#2ea8c4', roughness: 0.08, metalness: 0.12, clearcoat: 0.8, clearcoatRoughness: 0.08 }));
  const stoneMat = track(new THREE.MeshStandardMaterial({ color: '#cbc4b7', roughness: 0.88 }));
  const warmGlowMat = track(new THREE.MeshStandardMaterial({ color: '#fff3ce', emissive: '#ffcf70', emissiveIntensity: 0.62, roughness: 0.25 }));
  const bushMat = track(new THREE.MeshStandardMaterial({ color: '#43893e', roughness: 0.88 }));
  const bushLightMat = track(new THREE.MeshStandardMaterial({ color: '#5ca34b', roughness: 0.88 }));
  const trunkMat = track(new THREE.MeshStandardMaterial({ color: '#6b492e', roughness: 0.94 }));
  const poleMat = track(new THREE.MeshStandardMaterial({ color: '#252c32', roughness: 0.4, metalness: 0.75 }));
  const brassMat = track(new THREE.MeshStandardMaterial({ color: '#e2b34f', roughness: 0.24, metalness: 0.86 }));
  const markerMat = track(new THREE.MeshBasicMaterial({ color: '#f2b84b', transparent: true, opacity: 0.62, side: THREE.DoubleSide }));

  // Extended lush Indonesian terrain
  const terrain = new THREE.Mesh(track(new THREE.PlaneGeometry(340, 340)), groundMat);
  terrain.rotation.x = -Math.PI / 2;
  terrain.receiveShadow = true;
  outdoorGroup.add(terrain);

  // Smooth Rounded Tropical Hills on perimeter
  const hillMatA = track(new THREE.MeshStandardMaterial({ color: '#488240', roughness: 0.96 }));
  const hillMatB = track(new THREE.MeshStandardMaterial({ color: '#3b6f37', roughness: 0.96 }));
  const hillGeo = track(new THREE.SphereGeometry(28, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.55));
  [
    [-82, -78, 1.5, 0.78, 1.3],
    [-22, -96, 1.9, 0.88, 1.5],
    [52, -88, 1.7, 0.95, 1.4],
    [102, -36, 1.55, 0.82, 1.5],
    [104, 48, 1.45, 0.68, 1.3],
    [-102, 22, 1.65, 0.85, 1.5],
    [-72, 86, 1.6, 0.72, 1.3],
    [22, 96, 1.8, 0.7, 1.4],
  ].forEach(([x, z, sx, sy, sz], idx) => {
    const h = new THREE.Mesh(hillGeo, idx % 2 === 0 ? hillMatA : hillMatB);
    h.position.set(x, -2.2, z);
    h.scale.set(sx, sy, sz);
    outdoorGroup.add(h);
  });

  // Soft fluffy multi-puff clouds
  const cloudMat = track(new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.94, metalness: 0 }));
  const cloudPuffGeo = track(new THREE.SphereGeometry(2.5, 14, 12));
  [
    [-38, 28, -26],
    [8, 31, -34],
    [40, 29, -10],
    [-14, 30, 30],
    [26, 27, 36],
  ].forEach(([cx, cy, cz], idx) => {
    const cg = new THREE.Group();
    cg.position.set(cx, cy, cz);
    const p1 = new THREE.Mesh(cloudPuffGeo, cloudMat);
    p1.scale.set(1.5, 0.62, 1.05);
    const p2 = new THREE.Mesh(cloudPuffGeo, cloudMat);
    p2.position.set(2.4, -0.35, 0.35);
    p2.scale.set(1.05, 0.56, 0.9);
    const p3 = new THREE.Mesh(cloudPuffGeo, cloudMat);
    p3.position.set(-2.3, -0.32, -0.25);
    p3.scale.set(1.0, 0.52, 0.85);
    const p4 = new THREE.Mesh(cloudPuffGeo, cloudMat);
    p4.position.set(0.6, 0.7, -0.1);
    p4.scale.set(0.95, 0.62, 0.85);
    cg.add(p1, p2, p3, p4);
    cg.scale.setScalar(0.95 + (idx % 3) * 0.2);
    outdoorGroup.add(cg);
    clouds.push(cg);
  });

  // Terraced Sawah (Organic rounded bunds)
  const sawahColors = ['#69b344', '#7cc44f', '#589e39', '#83c953'];
  for (let i = 0; i < 4; i++) {
    const w = 17 - i * 1.4;
    const h = 0.42 + i * 0.34;
    const d = 25 - i * 1.2;
    const padMat = track(new THREE.MeshStandardMaterial({ color: sawahColors[i], roughness: 0.78 }));
    const pad = new THREE.Mesh(track(new THREE.BoxGeometry(w, h, d)), padMat);
    pad.position.set(-48 - i * 2.2, h * 0.5, 18 - i * 2);
    pad.receiveShadow = true;
    outdoorGroup.add(pad);

    const bund = new THREE.Mesh(track(new THREE.CapsuleGeometry(0.22, w - 0.2, 4, 8)), stoneMat);
    bund.rotation.z = Math.PI / 2;
    bund.position.set(pad.position.x, h + 0.05, pad.position.z + d * 0.5);
    outdoorGroup.add(bund);
  }

  // River & Arched Wooden Bridge
  const river = new THREE.Mesh(track(new THREE.PlaneGeometry(5.8, 128)), waterMat);
  river.rotation.x = -Math.PI / 2;
  river.position.set(-15, 0.03, -2);
  outdoorGroup.add(river);

  const bridgeDeck = new THREE.Mesh(track(new THREE.BoxGeometry(7.8, 0.36, 7.6)), woodDeckMat);
  bridgeDeck.position.set(-15, 0.22, 14);
  bridgeDeck.receiveShadow = true;
  outdoorGroup.add(bridgeDeck);
  [-3.5, 3.5].forEach((rz) => {
    const railCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-18.8, 0.92, 14 + rz),
      new THREE.Vector3(-15, 1.18, 14 + rz),
      new THREE.Vector3(-11.2, 0.92, 14 + rz),
    ]);
    const rail = new THREE.Mesh(track(new THREE.TubeGeometry(railCurve, 14, 0.1, 8, false)), darkWoodMat);
    outdoorGroup.add(rail);
    for (let bx = -3.4; bx <= 3.4; bx += 1.7) {
      const postH = Math.abs(bx) < 0.2 ? 0.96 : Math.abs(bx) < 2 ? 0.88 : 0.72;
      const post = new THREE.Mesh(track(new THREE.CylinderGeometry(0.08, 0.1, postH, 10)), woodMat);
      post.position.set(-15 + bx, 0.34 + postH * 0.5, 14 + rz);
      const cap = new THREE.Mesh(track(new THREE.SphereGeometry(0.11, 10, 8)), brassMat);
      cap.position.set(-15 + bx, 0.34 + postH + 0.05, 14 + rz);
      outdoorGroup.add(post, cap);
    }
  });

  // Sidewalks / Paving Curbs + Paved Asphalt Roads
  const mainSidewalk = new THREE.Mesh(track(new THREE.BoxGeometry(114, 0.12, 10.6)), pavingMat);
  mainSidewalk.position.set(8, 0.01, 14);
  mainSidewalk.receiveShadow = true;
  outdoorGroup.add(mainSidewalk);

  const mainRoad = new THREE.Mesh(track(new THREE.PlaneGeometry(112, 6.8)), roadHMat);
  mainRoad.rotation.x = -Math.PI / 2;
  mainRoad.position.set(8, 0.08, 14);
  mainRoad.receiveShadow = true;
  outdoorGroup.add(mainRoad);

  const citySidewalk = new THREE.Mesh(track(new THREE.BoxGeometry(10.2, 0.12, 80)), pavingMat);
  citySidewalk.position.set(25, 0.01, -2);
  citySidewalk.receiveShadow = true;
  outdoorGroup.add(citySidewalk);

  const cityRoad = new THREE.Mesh(track(new THREE.PlaneGeometry(6.8, 78)), roadVMat);
  cityRoad.rotation.x = -Math.PI / 2;
  cityRoad.position.set(25, 0.085, -2);
  cityRoad.receiveShadow = true;
  outdoorGroup.add(cityRoad);

  const campusRoad = new THREE.Mesh(track(new THREE.PlaneGeometry(6.2, 42)), roadVMat);
  campusRoad.rotation.x = -Math.PI / 2;
  campusRoad.position.set(-6, 0.085, -6);
  campusRoad.receiveShadow = true;
  outdoorGroup.add(campusRoad);

  const addSign = (parent: THREE.Object3D, title: string, sub: string, x: number, y: number, z: number, bg = '#0f3d36', rotY = 0, w = 5.4) => {
    const tex = track(createSignTexture(title, sub, bg, '#f2b84b'));
    const mat = track(new THREE.MeshStandardMaterial({ map: tex, roughness: 0.36 }));
    const mesh = new THREE.Mesh(track(new THREE.PlaneGeometry(w, w * 0.25)), mat);
    mesh.position.set(x, y, z);
    mesh.rotation.y = rotY;
    const frame = new THREE.Mesh(
      track(new THREE.BoxGeometry(w + 0.14, w * 0.25 + 0.14, 0.08)),
      darkWoodMat
    );
    frame.position.set(x, y, z - Math.cos(rotY) * 0.05);
    frame.rotation.y = rotY;
    parent.add(frame, mesh);
  };

  // Classic curved gooseneck streetlights
  const poleGeo = track(new THREE.CylinderGeometry(0.08, 0.14, 4.5, 12));
  const lampBaseGeo = track(new THREE.CylinderGeometry(0.24, 0.28, 0.25, 12));
  const armCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 4.4, 0),
    new THREE.Vector3(0, 4.95, 0.25),
    new THREE.Vector3(0, 4.82, 0.72),
  ]);
  const armGeo = track(new THREE.TubeGeometry(armCurve, 12, 0.055, 8, false));
  const shadeGeo = track(new THREE.ConeGeometry(0.32, 0.2, 14, 1, true));
  const bulbGeo = track(new THREE.SphereGeometry(0.18, 12, 10));
  [
    [-20, 9.5], [-2, 9.5], [12, 9.5], [30.2, 9.5], [30.2, -8], [30.2, -24], [2, -16],
  ].forEach(([lx, lz], idx) => {
    const lg = new THREE.Group();
    lg.position.set(lx, 0, lz);
    const base = new THREE.Mesh(lampBaseGeo, poleMat);
    base.position.y = 0.12;
    const pole = new THREE.Mesh(poleGeo, poleMat);
    pole.position.y = 2.35;
    pole.castShadow = true;
    const arm = new THREE.Mesh(armGeo, poleMat);
    const shade = new THREE.Mesh(shadeGeo, poleMat);
    shade.position.set(0, 4.74, 0.72);
    const bulbMat = track(new THREE.MeshStandardMaterial({ color: '#fff3c4', emissive: '#ffcf6b', emissiveIntensity: 0.25, roughness: 0.18 }));
    const bulb = new THREE.Mesh(bulbGeo, bulbMat);
    bulb.position.set(0, 4.62, 0.72);
    lg.add(base, pole, arm, shade, bulb);
    outdoorGroup.add(lg);
    lampBulbMats.push(bulbMat);
    if (idx < 3) {
      const pl = new THREE.PointLight('#ffcf7a', 0, 20, 1.8);
      pl.position.set(lx, 4.3, lz + 0.72);
      outdoorGroup.add(pl);
      streetLights.push(pl);
    }
  });

  // Helper: Organic Potted Plant (rounded terracotta pot + multi-leaf cluster!)
  const terraMat = track(new THREE.MeshStandardMaterial({ color: '#b86240', roughness: 0.84 }));
  const potGeo = track(
    new THREE.LatheGeometry(
      [new THREE.Vector2(0.01, 0), new THREE.Vector2(0.22, 0), new THREE.Vector2(0.32, 0.42), new THREE.Vector2(0.35, 0.48), new THREE.Vector2(0.3, 0.48)],
      16
    )
  );
  const leafClusterGeo = track(new THREE.SphereGeometry(0.28, 12, 10));
  const addPottedPlant = (parent: THREE.Object3D, x: number, z: number, scale = 1) => {
    const pg = new THREE.Group();
    pg.position.set(x, 0, z);
    pg.scale.setScalar(scale);
    const pot = new THREE.Mesh(potGeo, terraMat);
    pot.castShadow = true;
    pg.add(pot);
    [
      [0, 0.72, 0, 1.05],
      [0.2, 0.62, 0.12, 0.82],
      [-0.2, 0.64, -0.1, 0.85],
      [0.05, 0.6, -0.2, 0.78],
    ].forEach(([lx, ly, lz, ls], idx) => {
      const lf = new THREE.Mesh(leafClusterGeo, idx % 2 === 0 ? bushMat : bushLightMat);
      lf.position.set(lx, ly, lz);
      lf.scale.setScalar(ls);
      lf.castShadow = true;
      pg.add(lf);
    });
    parent.add(pg);
  };

  // Helper: Detailed Recessed Framed Window
  const winGlassMat = track(new THREE.MeshPhysicalMaterial({ color: '#3b6480', roughness: 0.1, metalness: 0.35, clearcoat: 0.7 }));
  const addFramedWindow = (parent: THREE.Object3D, x: number, y: number, z: number, w = 1.3, h = 1.1, glowing = true, rotY = 0) => {
    const wg = new THREE.Group();
    wg.position.set(x, y, z);
    wg.rotation.y = rotY;
    const frame = new THREE.Mesh(track(new THREE.BoxGeometry(w + 0.18, h + 0.18, 0.14)), darkWoodMat);
    const pane = new THREE.Mesh(track(new THREE.BoxGeometry(w, h, 0.1)), glowing ? warmGlowMat : winGlassMat);
    pane.position.z = 0.03;
    const vBar = new THREE.Mesh(track(new THREE.BoxGeometry(0.06, h, 0.15)), darkWoodMat);
    vBar.position.z = 0.04;
    const hBar = new THREE.Mesh(track(new THREE.BoxGeometry(w, 0.06, 0.15)), darkWoodMat);
    hBar.position.z = 0.04;
    const sill = new THREE.Mesh(track(new THREE.BoxGeometry(w + 0.3, 0.1, 0.28)), stoneMat);
    sill.position.set(0, -h * 0.5 - 0.1, 0.08);
    wg.add(frame, pane, vBar, hBar, sill);
    parent.add(wg);
  };

  // Helper: Cozy Village Houses with beveled gabled roofs & porch columns
  const buildVillageHouse = (x: number, z: number, wallHex = '#efe5d0', roof = roofRedMat) => {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    const plinth = new THREE.Mesh(track(new THREE.BoxGeometry(7.8, 0.32, 6.4)), stoneMat);
    plinth.position.y = 0.16;
    const body = new THREE.Mesh(track(new THREE.BoxGeometry(6.8, 3.2, 5.4)), track(new THREE.MeshStandardMaterial({ color: wallHex, roughness: 0.85 })));
    body.position.y = 1.9;
    body.castShadow = true;
    body.receiveShadow = true;

    const roofGeo = track(createGabledRoofGeometry(8.2, 2.35, 6.6));
    const roofMesh = new THREE.Mesh(roofGeo, roof);
    roofMesh.position.y = 3.45;
    roofMesh.castShadow = true;

    // Front porch overhang + turned columns
    const porchFloor = new THREE.Mesh(track(new THREE.BoxGeometry(4.2, 0.26, 1.8)), pavingMat);
    porchFloor.position.set(0, 0.13, 3.5);
    const porchAwning = new THREE.Mesh(track(new THREE.BoxGeometry(4.6, 0.16, 1.8)), roof);
    porchAwning.position.set(0, 2.65, 3.45);
    porchAwning.rotation.x = 0.2;
    const pColGeo = track(createColumnGeometry(0.11, 2.4));
    [-1.8, 1.8].forEach((px) => {
      const col = new THREE.Mesh(pColGeo, plasterMat);
      col.position.set(px, 0.26, 4.1);
      g.add(col);
    });

    const door = new THREE.Mesh(track(new THREE.BoxGeometry(1.18, 2.15, 0.16)), darkWoodMat);
    door.position.set(0, 1.32, 2.75);
    const knob = new THREE.Mesh(track(new THREE.SphereGeometry(0.055, 8, 8)), brassMat);
    knob.position.set(0.4, 1.26, 2.86);

    addFramedWindow(g, -2.05, 1.95, 2.72, 1.15, 1.0, true, 0);
    addFramedWindow(g, 2.05, 1.95, 2.72, 1.15, 1.0, true, 0);
    addPottedPlant(g, -1.25, 4.1, 0.8);
    addPottedPlant(g, 1.25, 4.1, 0.8);
    g.add(plinth, body, roofMesh, porchFloor, porchAwning, door, knob);
    outdoorGroup.add(g);
    colliders.push({ minX: x - 3.8, maxX: x + 3.8, minZ: z - 3.1, maxZ: z + 3.6 });
  };
  buildVillageHouse(-38, 4, '#f0e5ce', roofRedMat);
  buildVillageHouse(-34, 24, '#e4ece0', roofBrownMat);

  // Pos Ronda with beveled gabled roof & bamboo rail
  const posRonda = new THREE.Group();
  posRonda.position.set(-22, 0, 22);
  const deck = new THREE.Mesh(track(new THREE.BoxGeometry(3.4, 0.45, 3.4)), woodDeckMat);
  deck.position.y = 0.22;
  posRonda.add(deck);
  const postGeo = track(new THREE.CylinderGeometry(0.09, 0.1, 2.5, 12));
  [[-1.4, -1.4], [1.4, -1.4], [-1.4, 1.4], [1.4, 1.4]].forEach(([px, pz]) => {
    const p = new THREE.Mesh(postGeo, darkWoodMat);
    p.position.set(px, 1.45, pz);
    posRonda.add(p);
  });
  const prRoof = new THREE.Mesh(track(createCurvedRoofTierGeometry(2.85, 0.12, 1.45)), roofRedMat);
  prRoof.position.y = 2.65;
  prRoof.castShadow = true;
  const prLamp = new THREE.Mesh(track(new THREE.SphereGeometry(0.16, 12, 10)), warmGlowMat);
  prLamp.position.y = 2.45;
  posRonda.add(prRoof, prLamp);
  outdoorGroup.add(posRonda);

  // Masjid Al-Ikhlas (Onion LatheGeometry dome + arches + octagonal minaret!)
  const mosque = new THREE.Group();
  mosque.position.set(-36, 0, -18);
  const mqPlaza = new THREE.Mesh(track(new THREE.BoxGeometry(14.5, 0.24, 12.5)), pavingMat);
  mqPlaza.position.set(0, 0.12, 1);
  const mqBody = new THREE.Mesh(track(new THREE.BoxGeometry(9.6, 4.7, 8.2)), plasterMat);
  mqBody.position.y = 2.45;
  mqBody.castShadow = true;
  mqBody.receiveShadow = true;
  const mqCornice = new THREE.Mesh(track(new THREE.BoxGeometry(10.1, 0.36, 8.7)), brassMat);
  mqCornice.position.y = 4.78;
  const mqDomeMat = track(new THREE.MeshPhysicalMaterial({ color: '#0f7361', roughness: 0.22, metalness: 0.38, clearcoat: 0.6 }));
  const mqDrum = new THREE.Mesh(track(new THREE.CylinderGeometry(3.1, 3.2, 1.0, 28)), plasterMat);
  mqDrum.position.y = 5.2;
  const mqDome = new THREE.Mesh(track(createOnionDomeGeometry(3.25, 4.2)), mqDomeMat);
  mqDome.position.y = 5.55;
  mqDome.castShadow = true;
  const mqFinial = new THREE.Mesh(track(new THREE.CylinderGeometry(0.05, 0.12, 1.15, 10)), brassMat);
  mqFinial.position.y = 10.1;
  const mqCrescent = new THREE.Mesh(track(new THREE.TorusGeometry(0.32, 0.06, 8, 18, Math.PI * 1.45)), brassMat);
  mqCrescent.position.y = 10.8;
  mqCrescent.rotation.z = Math.PI * 0.28;
  // Arched front door
  const mqArch = new THREE.Mesh(track(createArchedWindowFrame(2.2, 3.1, 0.4)), darkWoodMat);
  mqArch.position.set(0, 0.24, 4.18);
  // Octagonal Minaret
  const mqTower = new THREE.Mesh(track(new THREE.CylinderGeometry(0.95, 1.15, 9.8, 8)), plasterMat);
  mqTower.position.set(5.6, 4.9, -2.4);
  mqTower.castShadow = true;
  const mqBalcony = new THREE.Mesh(track(new THREE.CylinderGeometry(1.38, 1.15, 0.45, 8)), brassMat);
  mqBalcony.position.set(5.6, 9.2, -2.4);
  const mqTop = new THREE.Mesh(track(createOnionDomeGeometry(1.05, 2.3)), mqDomeMat);
  mqTop.position.set(5.6, 9.65, -2.4);
  mosque.add(mqPlaza, mqBody, mqCornice, mqDrum, mqDome, mqFinial, mqCrescent, mqArch, mqTower, mqBalcony, mqTop);
  addSign(mosque, 'MASJID AL-IKHLAS', 'Desa Sukamaju', 0, 3.85, 4.25, '#146b5c', 0, 5.4);
  outdoorGroup.add(mosque);
  colliders.push({ minX: -41, maxX: -30, minZ: -22.5, maxZ: -13.8 });

  // --- Universitas Nusantara (Multi-tier Joglo eaves + classical colonnade) ---
  const campus = new THREE.Group();
  campus.position.set(-6, 0, -34);
  const plaza = new THREE.Mesh(track(new THREE.BoxGeometry(25, 0.28, 16.5)), pavingMat);
  plaza.position.set(0, 0.14, 3.5);
  plaza.receiveShadow = true;
  const mainHall = new THREE.Mesh(track(new THREE.BoxGeometry(16.2, 6.2, 9.5)), track(new THREE.MeshStandardMaterial({ color: '#f6f0e3', roughness: 0.78 })));
  mainHall.position.y = 3.2;
  mainHall.castShadow = true;
  mainHall.receiveShadow = true;

  const jogloBase = new THREE.Mesh(track(createCurvedRoofTierGeometry(13.2, 5.4, 3.2)), roofBrownMat);
  jogloBase.position.y = 6.2;
  jogloBase.castShadow = true;
  const jogloTop = new THREE.Mesh(track(createCurvedRoofTierGeometry(6.2, 0.25, 3.1)), roofBrownMat);
  jogloTop.position.y = 9.05;
  jogloTop.castShadow = true;

  const wingGeo = track(new THREE.BoxGeometry(5.6, 4.9, 7.6));
  const wingMat = track(new THREE.MeshStandardMaterial({ map: rukoTex, roughness: 0.58 }));
  const wingL = new THREE.Mesh(wingGeo, wingMat);
  wingL.position.set(-10.8, 2.55, 1);
  wingL.castShadow = true;
  const wingR = new THREE.Mesh(wingGeo, wingMat);
  wingR.position.set(10.8, 2.55, 1);
  wingR.castShadow = true;
  const wingRoofGeo = track(createGabledRoofGeometry(6.4, 1.8, 8.2));
  const wrL = new THREE.Mesh(wingRoofGeo, roofBrownMat);
  wrL.position.set(-10.8, 4.95, 1);
  const wrR = wrL.clone();
  wrR.position.x = 10.8;

  // Front turned colonnade
  const campColGeo = track(createColumnGeometry(0.26, 4.4));
  [-5.2, -2.6, 2.6, 5.2].forEach((cx) => {
    const col = new THREE.Mesh(campColGeo, plasterMat);
    col.position.set(cx, 0.28, 5.2);
    col.castShadow = true;
    campus.add(col);
  });
  const entArch = new THREE.Mesh(track(createArchedWindowFrame(2.8, 3.6, 0.35)), darkWoodMat);
  entArch.position.set(0, 0.28, 4.82);

  addFramedWindow(campus, -4.0, 2.5, 4.8, 1.5, 1.5, true);
  addFramedWindow(campus, 4.0, 2.5, 4.8, 1.5, 1.5, true);
  campus.add(plaza, mainHall, jogloBase, jogloTop, wingL, wingR, wrL, wrR, entArch);
  addSign(campus, 'UNIVERSITAS NUSANTARA', 'Kampus Utama · D3 / S1 / S2', 0, 5.25, 5.42, '#1b3e5f', 0, 9.0);
  addPottedPlant(campus, -6.6, 5.8, 1.25);
  addPottedPlant(campus, 6.6, 5.8, 1.25);

  // Bendera Merah Putih
  const flagPole = new THREE.Mesh(track(new THREE.CylinderGeometry(0.08, 0.13, 8.8, 12)), poleMat);
  flagPole.position.set(0, 4.4, 10.5);
  const flagFinial = new THREE.Mesh(track(new THREE.SphereGeometry(0.16, 10, 10)), brassMat);
  flagFinial.position.set(0, 8.9, 10.5);
  const flagCanvas = document.createElement('canvas');
  flagCanvas.width = 128;
  flagCanvas.height = 80;
  const fCtx = flagCanvas.getContext('2d')!;
  fCtx.fillStyle = '#ce1126';
  fCtx.fillRect(0, 0, 128, 40);
  fCtx.fillStyle = '#ffffff';
  fCtx.fillRect(0, 40, 128, 40);
  const flagTex = track(new THREE.CanvasTexture(flagCanvas));
  flagTex.colorSpace = THREE.SRGBColorSpace;
  const flagMesh = new THREE.Mesh(
    track(new THREE.PlaneGeometry(2.2, 1.35)),
    track(new THREE.MeshStandardMaterial({ map: flagTex, side: THREE.DoubleSide, roughness: 0.65 }))
  );
  flagMesh.position.set(1.15, 7.8, 10.5);
  campus.add(flagPole, flagFinial, flagMesh);
  outdoorGroup.add(campus);
  colliders.push({ minX: -19.5, maxX: 7.5, minZ: -39.5, maxZ: -29 });

  // --- Taman Kota (Cozy fountain + curved wooden benches + flower beds) ---
  const parkPlaza = new THREE.Mesh(track(new THREE.CylinderGeometry(10.2, 10.5, 0.2, 36)), pavingMat);
  parkPlaza.position.set(15, 0.1, 1);
  parkPlaza.receiveShadow = true;
  outdoorGroup.add(parkPlaza);

  const ftnBase = new THREE.Mesh(
    track(
      new THREE.LatheGeometry(
        [new THREE.Vector2(0.01, 0), new THREE.Vector2(3.0, 0), new THREE.Vector2(2.85, 0.72), new THREE.Vector2(2.55, 0.8), new THREE.Vector2(2.4, 0.55)],
        32
      )
    ),
    stoneMat
  );
  ftnBase.position.set(15, 0.14, 1);
  const ftnWater = new THREE.Mesh(track(new THREE.CylinderGeometry(2.42, 2.42, 0.52, 28)), waterMat);
  ftnWater.position.set(15, 0.5, 1);
  const ftnSpire = new THREE.Mesh(
    track(
      new THREE.LatheGeometry(
        [new THREE.Vector2(0.65, 0), new THREE.Vector2(0.45, 0.75), new THREE.Vector2(0.28, 1.6), new THREE.Vector2(1.15, 1.95), new THREE.Vector2(0.22, 2.15), new THREE.Vector2(0.18, 2.65), new THREE.Vector2(0.02, 2.85)],
        24
      )
    ),
    stoneMat
  );
  ftnSpire.position.set(15, 0.45, 1);
  outdoorGroup.add(ftnBase, ftnWater, ftnSpire);
  colliders.push({ minX: 12.2, maxX: 17.8, minZ: -1.8, maxZ: 3.8 });

  // Detailed Park Benches (slat seat + backrest + cast iron legs)
  [[15, 6.8, 0], [15, -4.8, Math.PI], [9.2, 1, Math.PI / 2]].forEach(([bx, bz, rot]) => {
    const bg = new THREE.Group();
    bg.position.set(bx, 0.18, bz);
    bg.rotation.y = rot;
    const seat = new THREE.Mesh(track(new THREE.BoxGeometry(2.3, 0.1, 0.62)), woodMat);
    seat.position.y = 0.42;
    const back = new THREE.Mesh(track(new THREE.BoxGeometry(2.3, 0.48, 0.08)), woodMat);
    back.position.set(0, 0.74, -0.28);
    back.rotation.x = -0.16;
    [-0.95, 0.95].forEach((lx) => {
      const leg = new THREE.Mesh(track(new THREE.BoxGeometry(0.1, 0.44, 0.56)), poleMat);
      leg.position.set(lx, 0.22, 0);
      bg.add(leg);
    });
    bg.castShadow = true;
    outdoorGroup.add(bg);
  });

  const flowerColors = ['#eb6e80', '#f4bd4f', '#f7f5f0', '#ab7be8'];
  [
    [10.8, 5.2], [19.2, 5.2], [10.8, -3.2], [19.2, -3.2],
  ].forEach(([fx, fz], idx) => {
    const bed = new THREE.Mesh(track(new THREE.CapsuleGeometry(0.5, 0.9, 6, 12)), stoneMat);
    bed.rotation.z = Math.PI / 2;
    bed.scale.set(0.32, 1, 1);
    bed.position.set(fx, 0.22, fz);
    outdoorGroup.add(bed);
    for (let k = -1; k <= 1; k++) {
      const bush = new THREE.Mesh(leafClusterGeo, k === 0 ? bushLightMat : bushMat);
      bush.position.set(fx + k * 0.45, 0.42, fz);
      bush.scale.set(0.9, 0.62, 0.85);
      outdoorGroup.add(bush);
    }
    const bloomMat = track(new THREE.MeshStandardMaterial({ color: flowerColors[idx], roughness: 0.6 }));
    for (let b = 0; b < 4; b++) {
      const bloom = new THREE.Mesh(track(new THREE.SphereGeometry(0.11, 8, 8)), bloomMat);
      bloom.position.set(fx - 0.5 + b * 0.34, 0.6, fz + (b % 2 === 0 ? 0.1 : -0.1));
      outdoorGroup.add(bloom);
    }
  });

  // --- Menara Perkantoran (Modern Glass Skyscraper with chamfered crown & podium) ---
  const officeTower = new THREE.Group();
  officeTower.position.set(36, 0, -28);
  const tPlaza = new THREE.Mesh(track(new THREE.BoxGeometry(17.5, 0.26, 16.5)), pavingMat);
  tPlaza.position.set(0, 0.13, 2);
  const podium = new THREE.Mesh(track(new THREE.BoxGeometry(14.8, 4.2, 12.6)), stoneMat);
  podium.position.y = 2.1;
  const glassTowerMat = track(new THREE.MeshPhysicalMaterial({ map: officeGlassTex, roughness: 0.16, metalness: 0.65, clearcoat: 0.8 }));
  const tBase = new THREE.Mesh(track(new THREE.BoxGeometry(13.0, 21, 11.0)), glassTowerMat);
  tBase.position.y = 14.2;
  tBase.castShadow = true;
  tBase.receiveShadow = true;
  const tSetback = new THREE.Mesh(track(new THREE.BoxGeometry(10.0, 5.2, 8.6)), glassTowerMat);
  tSetback.position.y = 27.0;
  const tCrown = new THREE.Mesh(track(new THREE.CylinderGeometry(3.8, 4.8, 3.2, 16)), track(new THREE.MeshStandardMaterial({ color: '#172d3d', roughness: 0.18, metalness: 0.8 })));
  tCrown.position.y = 31.1;
  const goldTrim = new THREE.Mesh(track(new THREE.BoxGeometry(13.4, 0.42, 11.4)), brassMat);
  goldTrim.position.y = 24.7;
  const spire = new THREE.Mesh(track(new THREE.CylinderGeometry(0.1, 0.34, 7.2, 12)), brassMat);
  spire.position.y = 35.8;
  // Glass canopy entrance
  const canopy = new THREE.Mesh(track(new THREE.BoxGeometry(6.8, 0.22, 2.8)), winGlassMat);
  canopy.position.set(0, 3.6, 7.2);
  const lobbyDoor = new THREE.Mesh(track(new THREE.BoxGeometry(3.8, 3.1, 0.2)), warmGlowMat);
  lobbyDoor.position.set(0, 1.55, 6.32);
  officeTower.add(tPlaza, podium, tBase, tSetback, tCrown, goldTrim, spire, canopy, lobbyDoor);
  addPottedPlant(officeTower, -4.4, 7.2, 1.15);
  addPottedPlant(officeTower, 4.4, 7.2, 1.15);
  addSign(officeTower, 'MENARA CEO', 'Absen Kerja & Karir', 0, 5.1, 6.45, '#0f283d', 0, 8.6);
  outdoorGroup.add(officeTower);
  colliders.push({ minX: 29, maxX: 43, minZ: -34, maxZ: -21.8 });

  // --- Pusat Bisnis & Ruko (Detailed Indonesian shophouses with curved awnings) ---
  const rukoRow = new THREE.Group();
  rukoRow.position.set(42, 0, 4);
  ['#f2e6d0', '#d5e5dc', '#ead9c8'].forEach((hex, idx) => {
    const r = new THREE.Mesh(track(new THREE.BoxGeometry(8.2, 8.4, 5.8)), track(new THREE.MeshStandardMaterial({ map: rukoTex, color: hex, roughness: 0.65 })));
    r.position.set(0, 4.2, -6.2 + idx * 6.2);
    r.castShadow = true;
    r.receiveShadow = true;
    const corn = new THREE.Mesh(track(new THREE.BoxGeometry(8.6, 0.45, 6.1)), stoneMat);
    corn.position.set(0, 8.4, -6.2 + idx * 6.2);
    const awColor = idx === 0 ? '#b63932' : idx === 1 ? '#146b5c' : '#9a6827';
    const awGeo = track(new THREE.CylinderGeometry(1.15, 1.15, 5.7, 12, 1, false, 0, Math.PI * 0.55));
    const aw = new THREE.Mesh(awGeo, track(new THREE.MeshStandardMaterial({ map: track(createStripedAwningTexture(awColor)), roughness: 0.72, side: THREE.DoubleSide })));
    aw.rotation.x = Math.PI / 2;
    aw.rotation.z = Math.PI;
    aw.position.set(-4.1, 2.9, -6.2 + idx * 6.2);
    rukoRow.add(r, corn, aw);
  });
  addSign(rukoRow, 'PUSAT BISNIS & RUKO', 'Buka Usaha Sendiri', -4.25, 6.6, 0, '#9a6827', -Math.PI / 2, 10.6);
  outdoorGroup.add(rukoRow);
  colliders.push({ minX: 37.6, maxX: 46.5, minZ: -5.5, maxZ: 13.5 });

  // --- Commercial Strip (Warung Life Sim Cozy Storefronts with curved awnings & warm hanging lamps!) ---
  const buildShop = (x: number, z: number, title: string, sub: string, wallHex: string, brandHex: string, w = 8.4) => {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    const terrace = new THREE.Mesh(track(new THREE.BoxGeometry(w + 2.0, 0.22, 9.8)), woodDeckMat);
    terrace.position.set(0, 0.11, -1.6);
    terrace.receiveShadow = true;
    const body = new THREE.Mesh(track(new THREE.BoxGeometry(w, 5.4, 6.8)), track(new THREE.MeshStandardMaterial({ color: wallHex, roughness: 0.76 })));
    body.position.y = 2.75;
    body.castShadow = true;
    body.receiveShadow = true;
    const roofParapet = new THREE.Mesh(track(new THREE.BoxGeometry(w + 0.65, 0.5, 7.4)), track(new THREE.MeshStandardMaterial({ color: brandHex, roughness: 0.55 })));
    roofParapet.position.y = 5.5;
    const roofCrown = new THREE.Mesh(track(createGabledRoofGeometry(w + 0.8, 1.45, 7.4)), roofRedMat);
    roofCrown.position.y = 5.7;

    // Curved fabric awning
    const awTex = track(createStripedAwningTexture(brandHex, '#f8f4ea'));
    const awGeo = track(new THREE.CylinderGeometry(1.55, 1.55, w + 0.6, 14, 1, false, Math.PI * 0.5, Math.PI * 0.55));
    const awning = new THREE.Mesh(awGeo, track(new THREE.MeshStandardMaterial({ map: awTex, roughness: 0.74, side: THREE.DoubleSide })));
    awning.rotation.z = Math.PI / 2;
    awning.position.set(0, 2.75, -3.4);
    awning.castShadow = true;

    // Recessed mullioned display windows + wooden door
    addFramedWindow(g, -w * 0.26, 1.75, -3.45, w * 0.3, 1.85, true, Math.PI);
    addFramedWindow(g, w * 0.26, 1.75, -3.45, w * 0.3, 1.85, true, Math.PI);
    const doorFrame = new THREE.Mesh(track(new THREE.BoxGeometry(1.65, 2.55, 0.24)), darkWoodMat);
    doorFrame.position.set(0, 1.45, -3.48);

    // Warm hanging lanterns under awning
    [-w * 0.32, 0, w * 0.32].forEach((lx) => {
      const cord = new THREE.Mesh(track(new THREE.CylinderGeometry(0.02, 0.02, 0.35, 6)), poleMat);
      cord.position.set(lx, 2.85, -4.65);
      const lamp = new THREE.Mesh(track(new THREE.SphereGeometry(0.16, 10, 10)), warmGlowMat);
      lamp.position.set(lx, 2.6, -4.65);
      g.add(cord, lamp);
    });

    addPottedPlant(g, -w * 0.44, -4.6, 0.9);
    addPottedPlant(g, w * 0.44, -4.6, 0.9);
    g.add(terrace, body, roofParapet, roofCrown, awning, doorFrame);
    addSign(g, title, sub, 0, 4.55, -3.56, brandHex, Math.PI, w * 0.86);
    outdoorGroup.add(g);
    colliders.push({ minX: x - w * 0.52, maxX: x + w * 0.52, minZ: z - 3.6, maxZ: z + 3.6 });
  };

  buildShop(-10, 29, 'WARTEG BAROKAH', 'Makan & Minum Hemat', '#f2e4cb', '#b84b2c', 8.6);
  buildShop(2, 29, 'BUTIK & BATIK', 'Ganti Pakaian & Gaya', '#f2ebe0', '#6b3a5e', 8.6);
  buildShop(16, 29, 'KOPI NUSANTARA', 'Kafe & Nongkrong', '#e7d7c3', '#5c3c24', 9.4);
  buildShop(38, 32, 'DEALER & ELEKTRONIK', 'Beli Kendaraan & Aset', '#dfe6ea', '#1b4d5e', 12.6);

  // Authentic Gerobak Warung (wooden cart + spoked wheels + arched roof!)
  const cart = new THREE.Group();
  cart.position.set(-14.2, 0, 23.2);
  const cBody = new THREE.Mesh(track(new THREE.BoxGeometry(1.75, 0.92, 0.95)), track(new THREE.MeshStandardMaterial({ color: '#b84b2c', roughness: 0.72 })));
  cBody.position.y = 0.8;
  const cGlass = new THREE.Mesh(track(new THREE.BoxGeometry(1.5, 0.6, 0.8)), warmGlowMat);
  cGlass.position.y = 1.56;
  const cHood = new THREE.Mesh(track(createGabledRoofGeometry(1.98, 0.42, 1.15)), roofBrownMat);
  cHood.position.y = 1.9;
  [-0.7, 0.7].forEach((wx) => {
    const tire = new THREE.Mesh(track(new THREE.TorusGeometry(0.32, 0.055, 8, 18)), darkWoodMat);
    tire.position.set(wx, 0.34, 0.52);
    const hub = new THREE.Mesh(track(new THREE.CylinderGeometry(0.06, 0.06, 0.12, 8)), brassMat);
    hub.rotation.x = Math.PI / 2;
    hub.position.set(wx, 0.34, 0.52);
    cart.add(tire, hub);
  });
  cart.add(cBody, cGlass, cHood);
  outdoorGroup.add(cart);

  // Outdoor Café Patio Umbrellas, Bistro Tables & Rounded Chairs at Kopi Nusantara
  [13.4, 18.6].forEach((tx) => {
    const tbl = new THREE.Mesh(track(new THREE.CylinderGeometry(0.66, 0.66, 0.08, 20)), woodMat);
    tbl.position.set(tx, 0.78, 22.8);
    const leg = new THREE.Mesh(track(new THREE.CylinderGeometry(0.06, 0.14, 0.78, 12)), poleMat);
    leg.position.set(tx, 0.39, 22.8);
    const pole = new THREE.Mesh(track(new THREE.CylinderGeometry(0.045, 0.045, 2.25, 10)), poleMat);
    pole.position.set(tx, 1.88, 22.8);
    const umb = new THREE.Mesh(track(new THREE.ConeGeometry(1.5, 0.52, 16)), track(new THREE.MeshStandardMaterial({ color: tx < 15 ? '#e6d7b9' : '#146b5c', roughness: 0.82 })));
    umb.position.set(tx, 2.98, 22.8);
    umb.castShadow = true;
    [-0.95, 0.95].forEach((cx) => {
      const seat = new THREE.Mesh(track(new THREE.CylinderGeometry(0.24, 0.24, 0.06, 12)), woodMat);
      seat.position.set(tx + cx, 0.46, 22.8);
      const cLeg = new THREE.Mesh(track(new THREE.CylinderGeometry(0.04, 0.06, 0.46, 8)), poleMat);
      cLeg.position.set(tx + cx, 0.23, 22.8);
      outdoorGroup.add(seat, cLeg);
    });
    outdoorGroup.add(tbl, leg, pole, umb);
  });

  // --- Organic Multi-Cluster Shade Trees (zero single spiky dodecahedrons!) ---
  const shadePositions: [number, number, number][] = [
    [-50, -2, 1.1], [-44, -28, 1.0], [-26, -24, 1.2], [-22, -8, 0.95], [-19, 30, 1.1],
    [-2, 39, 1.05], [12, -16, 1.0], [18, -26, 1.15], [48, -14, 1.2], [52, 18, 1.0],
    [28, 42, 1.1], [-34, 34, 1.05], [-52, 34, 1.25], [4, -46, 1.2], [-28, -40, 1.15],
    [54, -36, 1.2], [44, 18, 1.0], [-44, 12, 1.05],
  ];
  const crownSphereGeo = track(new THREE.SphereGeometry(1.45, 14, 12));
  const foliagePalette = [
    track(new THREE.MeshStandardMaterial({ color: '#397b38', roughness: 0.88 })),
    track(new THREE.MeshStandardMaterial({ color: '#499342', roughness: 0.86 })),
    track(new THREE.MeshStandardMaterial({ color: '#5ea74c', roughness: 0.86 })),
  ];
  shadePositions.forEach(([tx, tz, sc], idx) => {
    const tg = new THREE.Group();
    tg.position.set(tx, 0, tz);
    tg.rotation.y = idx * 1.15;
    tg.scale.setScalar(sc);

    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0.12, 1.6, 0.08),
      new THREE.Vector3(-0.08, 3.6, -0.05),
    ]);
    const trunk = new THREE.Mesh(track(new THREE.TubeGeometry(curve, 10, 0.24, 10, false)), trunkMat);
    trunk.castShadow = true;
    tg.add(trunk);

    [
      [0, 4.35, 0, 1.18, 0.92, 1.18, 1],
      [1.05, 3.85, 0.45, 0.88, 0.72, 0.86, 0],
      [-0.98, 3.92, -0.35, 0.92, 0.75, 0.88, 2],
      [0.2, 3.9, -0.95, 0.85, 0.7, 0.85, 1],
      [-0.25, 5.05, 0.2, 0.78, 0.68, 0.78, 2],
    ].forEach(([cx, cy, cz, sx, sy, sz, mIdx]) => {
      const puff = new THREE.Mesh(crownSphereGeo, foliagePalette[(mIdx + idx) % 3]);
      puff.position.set(cx, cy, cz);
      puff.scale.set(sx, sy, sz);
      puff.castShadow = true;
      tg.add(puff);
    });
    outdoorGroup.add(tg);
  });

  // Authentic Tropical Coconut Palms (curved TubeGeometry trunk + arched leaf fronds + coconuts!)
  const palmSpots: [number, number, number][] = [
    [-30, 10, 0.2], [-18, 10, -0.3], [11, 4, 0.4], [19, -2, -0.5], [11, -2, 0.9], [6, -24, 0.1], [-18, -22, 1.2], [-42, 22, 0.6],
  ];
  const palmCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0.28, 1.8, 0.12),
    new THREE.Vector3(0.45, 3.6, 0.08),
    new THREE.Vector3(0.22, 5.4, -0.06),
  ]);
  const palmTrunkGeo = track(new THREE.TubeGeometry(palmCurve, 14, 0.19, 10, false));
  const frondShape = new THREE.Shape();
  frondShape.moveTo(0, 0);
  frondShape.quadraticCurveTo(0.28, 1.0, 0, 2.55);
  frondShape.quadraticCurveTo(-0.28, 1.0, 0, 0);
  const frondGeo = track(new THREE.ExtrudeGeometry(frondShape, { depth: 0.03, bevelEnabled: false }));
  frondGeo.rotateX(Math.PI * 0.5);
  const frondMat = track(new THREE.MeshStandardMaterial({ color: '#459039', roughness: 0.78 }));
  const cocoMat = track(new THREE.MeshStandardMaterial({ color: '#5f3f1e', roughness: 0.88 }));
  const cocoGeo = track(new THREE.SphereGeometry(0.14, 10, 8));
  palmSpots.forEach(([px, pz, rot]) => {
    const pg = new THREE.Group();
    pg.position.set(px, 0, pz);
    pg.rotation.y = rot;
    const tMesh = new THREE.Mesh(palmTrunkGeo, trunkMat);
    tMesh.castShadow = true;
    pg.add(tMesh);
    const top = new THREE.Group();
    top.position.set(0.22, 5.38, -0.06);
    for (let f = 0; f < 7; f++) {
      const fHolder = new THREE.Group();
      fHolder.rotation.y = (f / 7) * Math.PI * 2;
      const fr = new THREE.Mesh(frondGeo, frondMat);
      fr.rotation.x = 0.25 + (f % 2) * 0.14;
      fr.castShadow = true;
      fHolder.add(fr);
      top.add(fHolder);
    }
    for (let c = 0; c < 3; c++) {
      const coco = new THREE.Mesh(cocoGeo, cocoMat);
      coco.position.set(Math.cos(c * 2.1) * 0.18, -0.18, Math.sin(c * 2.1) * 0.18);
      top.add(coco);
    }
    pg.add(top);
    outdoorGroup.add(pg);
  });

  // Interaction Ground Rings
  const ringGeo = track(new THREE.RingGeometry(1.15, 1.52, 32));
  WORLD_SPOTS.forEach((spot) => {
    const r = new THREE.Mesh(ringGeo, markerMat);
    r.rotation.x = -Math.PI / 2;
    r.position.set(spot.x, 0.11, spot.z);
    if (spot.zone === 'outdoor') {
      if (spot.type !== 'park_partner') outdoorGroup.add(r);
    } else {
      r.scale.set(0.75, 0.75, 1);
      houseInteriorGroup.add(r);
    }
  });

  // Rain Particle System
  const rainCount = 950;
  const rainPositions = new Float32Array(rainCount * 6);
  for (let i = 0; i < rainCount; i++) {
    const rx = (Math.random() - 0.5) * 95;
    const ry = Math.random() * 28;
    const rz = (Math.random() - 0.5) * 95;
    const idx = i * 6;
    rainPositions[idx] = rx;
    rainPositions[idx + 1] = ry;
    rainPositions[idx + 2] = rz;
    rainPositions[idx + 3] = rx - 0.15;
    rainPositions[idx + 4] = ry - 1.25;
    rainPositions[idx + 5] = rz;
  }
  const rainGeo = track(new THREE.BufferGeometry());
  rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPositions, 3));
  const rainSystem = new THREE.LineSegments(rainGeo, track(new THREE.LineBasicMaterial({ color: '#d4e9fa', transparent: true, opacity: 0.6 })));
  rainSystem.visible = false;
  outdoorGroup.add(rainSystem);

  // --- Dynamic Player House Exterior + Organic 3-Room Interior ---
  let houseDisposables: { dispose: () => void }[] = [];
  const trackHouse = <T extends { dispose: () => void }>(d: T): T => {
    houseDisposables.push(d);
    return d;
  };
  const clearGroup = (grp: THREE.Group) => {
    while (grp.children.length > 0) grp.remove(grp.children[0]);
  };

  const rebuildPlayerHouse = (level: number, ownedAssets: string[]) => {
    clearGroup(playerHouseExteriorSlot);
    clearGroup(interiorDynamicSlot);
    houseDisposables.forEach((d) => d.dispose());
    houseDisposables = [];

    const tier = getHouseTier(level);
    const wallMat = trackHouse(new THREE.MeshStandardMaterial({ color: tier.wallColor, roughness: 0.8 }));
    const accentMat = trackHouse(new THREE.MeshStandardMaterial({ color: tier.accentColor, roughness: 0.48, metalness: level >= 4 ? 0.32 : 0.08 }));
    const hRoofTex = trackHouse(createGentengTexture(tier.roofColor, maxAnisotropy));
    const hRoofMat = trackHouse(new THREE.MeshStandardMaterial({ map: hRoofTex, roughness: 0.66 }));
    const goldMat = trackHouse(new THREE.MeshStandardMaterial({ color: '#e2b24e', roughness: 0.2, metalness: 0.88 }));
    const glassMat = trackHouse(new THREE.MeshPhysicalMaterial({ color: '#2b4d63', roughness: 0.1, metalness: 0.45, clearcoat: 0.8 }));
    const darkWood = trackHouse(new THREE.MeshStandardMaterial({ color: '#5c3d25', roughness: 0.7 }));

    // EXTERIOR
    const w = 7.4 + level * 1.1;
    const h = level >= 4 ? 6.4 : 3.5;
    const d = 5.6 + level * 0.6;
    const plot = new THREE.Mesh(trackHouse(new THREE.BoxGeometry(w + 3.8, 0.16, d + 4.8)), level >= 2 ? pavingMat : woodDeckMat);
    plot.position.set(0, 0.08, 1.0);
    plot.receiveShadow = true;
    playerHouseExteriorSlot.add(plot);

    const body = new THREE.Mesh(trackHouse(new THREE.BoxGeometry(w, h, d)), wallMat);
    body.position.set(0, h * 0.5, 0);
    body.castShadow = true;
    body.receiveShadow = true;
    playerHouseExteriorSlot.add(body);

    const door = new THREE.Mesh(trackHouse(new THREE.BoxGeometry(1.45, 2.35, 0.2)), level >= 5 ? goldMat : darkWood);
    door.position.set(0, 1.18, d * 0.5 + 0.08);
    const doorKnob = new THREE.Mesh(trackHouse(new THREE.SphereGeometry(0.06, 8, 8)), goldMat);
    doorKnob.position.set(0.5, 1.15, d * 0.5 + 0.22);
    playerHouseExteriorSlot.add(door, doorKnob);

    addFramedWindow(playerHouseExteriorSlot, -w * 0.28, 1.88, d * 0.5 + 0.06, 1.5, 1.2, level >= 3);
    addFramedWindow(playerHouseExteriorSlot, w * 0.28, 1.88, d * 0.5 + 0.06, 1.5, 1.2, level >= 3);
    addPottedPlant(playerHouseExteriorSlot, -1.6, d * 0.5 + 0.95, 0.85);
    addPottedPlant(playerHouseExteriorSlot, 1.6, d * 0.5 + 0.95, 0.85);

    if (level <= 2) {
      const roof = new THREE.Mesh(trackHouse(createGabledRoofGeometry(w + 1.4, 2.45, d + 1.3)), hRoofMat);
      roof.position.y = h;
      roof.castShadow = true;
      playerHouseExteriorSlot.add(roof);
    } else {
      const flatRoof = new THREE.Mesh(trackHouse(new THREE.BoxGeometry(w + 1.3, 0.52, d + 1.4)), hRoofMat);
      flatRoof.position.set(0, h + 0.25, 0.2);
      flatRoof.castShadow = true;
      const trim = new THREE.Mesh(trackHouse(new THREE.BoxGeometry(w + 0.5, 0.36, d + 0.5)), accentMat);
      trim.position.set(0, 3.3, 0);
      playerHouseExteriorSlot.add(flatRoof, trim);
    }
    if (level >= 4) {
      addFramedWindow(playerHouseExteriorSlot, 0, 4.75, d * 0.5 + 0.08, w * 0.68, 1.65, true);
    }
    if (level >= 5) {
      const poolBorder = new THREE.Mesh(trackHouse(new THREE.BoxGeometry(5.8, 0.28, 3.3)), wallMat);
      poolBorder.position.set(3.2, 0.14, d * 0.5 + 3.0);
      const poolWater = new THREE.Mesh(trackHouse(new THREE.BoxGeometry(4.9, 0.22, 2.5)), waterMat);
      poolWater.position.set(3.2, 0.19, d * 0.5 + 3.0);
      playerHouseExteriorSlot.add(poolBorder, poolWater);
      const pilGeo = trackHouse(createColumnGeometry(0.24, h));
      [-2.2, 2.2].forEach((px) => {
        const pil = new THREE.Mesh(pilGeo, goldMat);
        pil.position.set(px, 0, d * 0.5 + 0.55);
        playerHouseExteriorSlot.add(pil);
      });
    }

    const houseSignTex = trackHouse(createSignTexture(tier.name.toUpperCase(), `Rumah Level ${level}`, '#0f3d36', '#f2b84b'));
    const hSign = new THREE.Mesh(
      trackHouse(new THREE.PlaneGeometry(4.8, 1.2)),
      trackHouse(new THREE.MeshStandardMaterial({ map: houseSignTex, roughness: 0.4 }))
    );
    hSign.position.set(0, 3.18, d * 0.5 + 0.26);
    playerHouseExteriorSlot.add(hSign);

    // INTERIOR 3-ROOM DIORAMA (Rounded organic furniture & cozy lighting!)
    const floorTex = trackHouse(createTileFloorTexture(tier.floorColor, level >= 4 ? '#c9b89c' : '#a8a092', maxAnisotropy));
    const bathTex = trackHouse(createTileFloorTexture('#dcecf2', '#a8cad8', maxAnisotropy));
    const mainFloor = new THREE.Mesh(
      trackHouse(new THREE.BoxGeometry(11.8, 0.25, 10.0)),
      trackHouse(new THREE.MeshStandardMaterial({ map: floorTex, roughness: level >= 3 ? 0.22 : 0.68 }))
    );
    mainFloor.position.set(-2.3, -0.125, 0.2);
    mainFloor.receiveShadow = true;

    const bathFloor = new THREE.Mesh(
      trackHouse(new THREE.BoxGeometry(4.6, 0.25, 10.0)),
      trackHouse(new THREE.MeshStandardMaterial({ map: bathTex, roughness: 0.2 }))
    );
    bathFloor.position.set(5.9, -0.125, 0.2);
    bathFloor.receiveShadow = true;
    interiorDynamicSlot.add(mainFloor, bathFloor);

    // Rounded woven rug under sofa
    const rug = new THREE.Mesh(
      trackHouse(new THREE.CylinderGeometry(1.9, 1.9, 0.04, 32)),
      trackHouse(new THREE.MeshStandardMaterial({ color: level >= 4 ? '#7c3234' : '#35685d', roughness: 0.96 }))
    );
    rug.scale.set(1.15, 1, 0.85);
    rug.position.set(-4.6, 0.02, -0.5);
    interiorDynamicSlot.add(rug);

    // Walls & room dividers
    const backWall = new THREE.Mesh(trackHouse(new THREE.BoxGeometry(16.6, 3.3, 0.3)), wallMat);
    backWall.position.set(0, 1.65, -4.8);
    const leftWall = new THREE.Mesh(trackHouse(new THREE.BoxGeometry(0.3, 3.3, 10.0)), wallMat);
    leftWall.position.set(-8.2, 1.65, 0.2);
    const rightWall = new THREE.Mesh(trackHouse(new THREE.BoxGeometry(0.3, 3.3, 10.0)), wallMat);
    rightWall.position.set(8.2, 1.65, 0.2);
    const div1Back = new THREE.Mesh(trackHouse(new THREE.BoxGeometry(0.24, 3.05, 5.2)), accentMat);
    div1Back.position.set(-2.0, 1.52, -2.2);
    const div1Front = new THREE.Mesh(trackHouse(new THREE.BoxGeometry(0.24, 3.05, 1.9)), accentMat);
    div1Front.position.set(-2.0, 1.52, 4.2);
    const div2Back = new THREE.Mesh(trackHouse(new THREE.BoxGeometry(0.24, 3.05, 5.2)), accentMat);
    div2Back.position.set(3.6, 1.52, -2.2);
    const div2Front = new THREE.Mesh(trackHouse(new THREE.BoxGeometry(0.24, 3.05, 1.9)), accentMat);
    div2Front.position.set(3.6, 1.52, 4.2);
    interiorDynamicSlot.add(backWall, leftWall, rightWall, div1Back, div1Front, div2Back, div2Front);

    // Pendant warm lamps for each room
    [-4.8, 0.8, 5.9].forEach((lx) => {
      const shade = new THREE.Mesh(trackHouse(new THREE.ConeGeometry(0.34, 0.22, 16)), darkWood);
      shade.position.set(lx, 3.1, -0.5);
      const bulb = new THREE.Mesh(trackHouse(new THREE.SphereGeometry(0.14, 10, 8)), warmGlowMat);
      bulb.position.set(lx, 2.98, -0.5);
      interiorDynamicSlot.add(shade, bulb);
    });

    addSign(interiorDynamicSlot, 'RUANG TAMU', level >= 5 ? 'Lounge Mewah' : 'Santai & Renovasi', -5.1, 2.65, -4.6, tier.accentColor, 0, 3.6);
    addSign(interiorDynamicSlot, 'KAMAR & DAPUR', 'Tidur, Makan & Minum', 0.8, 2.65, -4.6, tier.accentColor, 0, 3.6);
    addSign(interiorDynamicSlot, 'KAMAR MANDI', 'Segar & Bersih', 5.9, 2.65, -4.6, '#276d82', 0, 3.2);

    // Living Room (Rounded Capsule Sofa + armrests + round coffee table!)
    const exitMat = new THREE.Mesh(trackHouse(new THREE.BoxGeometry(2.2, 0.06, 1.2)), trackHouse(new THREE.MeshStandardMaterial({ color: '#9a6827', roughness: 0.9 })));
    exitMat.position.set(-4.2, 0.03, 4.6);
    const sofaColor = level >= 4 ? '#34584e' : level >= 2 ? '#426b82' : '#7b6c5c';
    const sofaMat = trackHouse(new THREE.MeshStandardMaterial({ color: sofaColor, roughness: 0.86 }));
    const sofaSeat = new THREE.Mesh(trackHouse(new THREE.CapsuleGeometry(0.45, 2.15, 8, 14)), sofaMat);
    sofaSeat.rotation.z = Math.PI / 2;
    sofaSeat.scale.set(0.68, 1, 1.15);
    sofaSeat.position.set(-4.6, 0.34, -1.55);
    sofaSeat.castShadow = true;
    const sofaBack = new THREE.Mesh(trackHouse(new THREE.CapsuleGeometry(0.28, 2.25, 8, 14)), sofaMat);
    sofaBack.rotation.z = Math.PI / 2;
    sofaBack.position.set(-4.6, 0.84, -2.02);
    [-5.85, -3.35].forEach((ax) => {
      const arm = new THREE.Mesh(trackHouse(new THREE.CapsuleGeometry(0.2, 0.72, 6, 10)), sofaMat);
      arm.rotation.x = Math.PI / 2;
      arm.position.set(ax, 0.62, -1.58);
      interiorDynamicSlot.add(arm);
    });
    const cushionMat = trackHouse(new THREE.MeshStandardMaterial({ color: '#f2b84b', roughness: 0.9 }));
    [-5.45, -3.75].forEach((px) => {
      const cush = new THREE.Mesh(trackHouse(new THREE.SphereGeometry(0.26, 12, 10)), cushionMat);
      cush.scale.set(1.05, 0.88, 0.45);
      cush.position.set(px, 0.74, -1.74);
      interiorDynamicSlot.add(cush);
    });
    const coffeeTblTop = new THREE.Mesh(trackHouse(new THREE.CylinderGeometry(0.75, 0.75, 0.08, 24)), darkWood);
    coffeeTblTop.scale.set(1.25, 1, 0.78);
    coffeeTblTop.position.set(-4.6, 0.42, -0.15);
    const coffeeLeg = new THREE.Mesh(trackHouse(new THREE.CylinderGeometry(0.18, 0.28, 0.4, 16)), darkWood);
    coffeeLeg.position.set(-4.6, 0.2, -0.15);
    const wardrobe = new THREE.Mesh(trackHouse(new THREE.BoxGeometry(1.35, 2.15, 0.82)), darkWood);
    wardrobe.position.set(-2.9, 1.08, -4.1);
    const renoBoard = new THREE.Mesh(trackHouse(new THREE.BoxGeometry(1.1, 1.2, 0.14)), goldMat);
    renoBoard.position.set(-7.9, 1.5, -1.8);
    renoBoard.rotation.y = Math.PI / 2;
    addPottedPlant(interiorDynamicSlot, -7.2, -3.9, 1.0);
    interiorDynamicSlot.add(exitMat, sofaSeat, sofaBack, coffeeTblTop, coffeeLeg, wardrobe, renoBoard);

    if (ownedAssets.includes('smart_tv') || level >= 2) {
      const tvStand = new THREE.Mesh(trackHouse(new THREE.BoxGeometry(2.2, 0.55, 0.65)), darkWood);
      tvStand.position.set(-4.6, 0.28, -4.2);
      const tvScreen = new THREE.Mesh(
        trackHouse(new THREE.BoxGeometry(ownedAssets.includes('smart_tv') ? 2.15 : 1.25, ownedAssets.includes('smart_tv') ? 1.18 : 0.82, 0.1)),
        trackHouse(new THREE.MeshStandardMaterial({ color: '#11161a', emissive: '#1e3a4c', emissiveIntensity: 0.45, roughness: 0.15 }))
      );
      tvScreen.position.set(-4.6, 1.28, -4.25);
      interiorDynamicSlot.add(tvStand, tvScreen);
    }
    if (ownedAssets.includes('konsol_game')) {
      const consoleBox = new THREE.Mesh(trackHouse(new THREE.BoxGeometry(0.45, 0.14, 0.35)), trackHouse(new THREE.MeshStandardMaterial({ color: '#f2f1ed', roughness: 0.35 })));
      consoleBox.position.set(-4.2, 0.62, -4.05);
      interiorDynamicSlot.add(consoleBox);
    }
    if (ownedAssets.includes('home_theater')) {
      const spkGeo = trackHouse(new THREE.CylinderGeometry(0.18, 0.22, 1.38, 14));
      const spkMat = trackHouse(new THREE.MeshStandardMaterial({ color: '#1f1b18', roughness: 0.38, metalness: 0.3 }));
      const spkL = new THREE.Mesh(spkGeo, spkMat);
      spkL.position.set(-6.0, 0.69, -4.1);
      const spkR = spkL.clone();
      spkR.position.x = -3.2;
      interiorDynamicSlot.add(spkL, spkR);
    }
    if (ownedAssets.includes('lukisan_nusantara')) {
      const paint = new THREE.Mesh(trackHouse(new THREE.BoxGeometry(1.75, 1.15, 0.1)), trackHouse(new THREE.MeshStandardMaterial({ color: '#4c8248', roughness: 0.6 })));
      paint.position.set(-8.0, 1.85, 0.8);
      paint.rotation.y = Math.PI / 2;
      interiorDynamicSlot.add(paint);
    }

    // Bedroom & Kitchen (Rounded mattress + dual pillows + headboard + stove!)
    const bedFrame = new THREE.Mesh(trackHouse(new THREE.BoxGeometry(2.35, level >= 2 ? 0.5 : 0.25, 2.75)), level >= 4 ? goldMat : darkWood);
    bedFrame.position.set(1.5, level >= 2 ? 0.25 : 0.125, -2.7);
    const headboard = new THREE.Mesh(trackHouse(new THREE.BoxGeometry(2.4, 1.15, 0.18)), level >= 4 ? goldMat : darkWood);
    headboard.position.set(1.5, 0.8, -4.02);
    const mattress = new THREE.Mesh(trackHouse(new THREE.CapsuleGeometry(0.28, 2.15, 6, 12)), trackHouse(new THREE.MeshStandardMaterial({ color: level >= 3 ? '#146b5c' : '#3a6ea5', roughness: 0.88 })));
    mattress.rotation.x = Math.PI / 2;
    mattress.scale.set(3.8, 1, 0.62);
    mattress.position.set(1.5, level >= 2 ? 0.64 : 0.36, -2.7);
    const pillowMat = trackHouse(new THREE.MeshStandardMaterial({ color: '#f7f4ee', roughness: 0.92 }));
    [1.05, 1.95].forEach((px) => {
      const pil = new THREE.Mesh(trackHouse(new THREE.SphereGeometry(0.32, 12, 10)), pillowMat);
      pil.scale.set(1.25, 0.45, 0.85);
      pil.position.set(px, level >= 2 ? 0.86 : 0.58, -3.52);
      interiorDynamicSlot.add(pil);
    });
    const kitchen = new THREE.Mesh(trackHouse(new THREE.BoxGeometry(2.7, 0.92, 0.92)), trackHouse(new THREE.MeshStandardMaterial({ color: level >= 3 ? '#363f44' : '#d2cabd', roughness: 0.44 })));
    kitchen.position.set(1.7, 0.46, 3.0);
    // Gas stove burners
    [1.15, 1.75].forEach((bx) => {
      const burner = new THREE.Mesh(trackHouse(new THREE.TorusGeometry(0.16, 0.03, 6, 14)), poleMat);
      burner.rotation.x = Math.PI / 2;
      burner.position.set(bx, 0.94, 3.0);
      interiorDynamicSlot.add(burner);
    });
    const magicCom = new THREE.Mesh(trackHouse(new THREE.CylinderGeometry(0.24, 0.24, 0.34, 16)), trackHouse(new THREE.MeshStandardMaterial({ color: '#f2ece0', roughness: 0.35 })));
    magicCom.position.set(2.45, 1.1, 3.0);
    const dispenser = new THREE.Mesh(trackHouse(new THREE.BoxGeometry(0.55, 1.15, 0.55)), trackHouse(new THREE.MeshStandardMaterial({ color: '#ecebe6', roughness: 0.35 })));
    dispenser.position.set(-0.3, 0.58, 3.0);
    const gallon = new THREE.Mesh(trackHouse(new THREE.CylinderGeometry(0.22, 0.22, 0.5, 16)), trackHouse(new THREE.MeshPhysicalMaterial({ color: '#58b4e3', roughness: 0.14, transparent: true, opacity: 0.82 })));
    gallon.position.set(-0.3, 1.4, 3.0);
    interiorDynamicSlot.add(bedFrame, headboard, mattress, kitchen, magicCom, dispenser, gallon);

    if (ownedAssets.includes('laptop_kerja')) {
      const desk = new THREE.Mesh(trackHouse(new THREE.BoxGeometry(1.3, 0.72, 0.75)), darkWood);
      desk.position.set(-0.7, 0.36, -3.8);
      const lap = new THREE.Mesh(trackHouse(new THREE.BoxGeometry(0.6, 0.05, 0.42)), trackHouse(new THREE.MeshStandardMaterial({ color: '#788490', metalness: 0.65, roughness: 0.25 })));
      lap.position.set(-0.7, 0.75, -3.8);
      interiorDynamicSlot.add(desk, lap);
    }
    if (ownedAssets.includes('ac_inverter')) {
      const ac = new THREE.Mesh(trackHouse(new THREE.BoxGeometry(1.4, 0.42, 0.34)), trackHouse(new THREE.MeshStandardMaterial({ color: '#f4f4f2', roughness: 0.28 })));
      ac.position.set(1.5, 2.25, -4.5);
      interiorDynamicSlot.add(ac);
    }
    if (ownedAssets.includes('brankas_emas')) {
      const safe = new THREE.Mesh(trackHouse(new THREE.BoxGeometry(0.95, 1.15, 0.85)), goldMat);
      safe.position.set(2.9, 0.58, -0.4);
      interiorDynamicSlot.add(safe);
    }

    // Bathroom (Rounded tub / bathtub, pedestal sink + arched mirror, LatheGeometry toilet!)
    const ceramicMat = trackHouse(new THREE.MeshPhysicalMaterial({ color: level >= 3 ? '#f6f6f2' : '#539ab0', roughness: 0.2, clearcoat: 0.5 }));
    const tub = new THREE.Mesh(trackHouse(new THREE.CapsuleGeometry(0.68, 0.9, 8, 16)), ceramicMat);
    tub.rotation.z = Math.PI / 2;
    tub.scale.set(level >= 4 ? 0.62 : 0.82, 1, 1.1);
    tub.position.set(6.4, level >= 4 ? 0.42 : 0.52, -2.5);
    const tubWater = new THREE.Mesh(trackHouse(new THREE.CylinderGeometry(0.65, 0.65, 0.08, 20)), waterMat);
    tubWater.scale.set(1.38, 1, 0.95);
    tubWater.position.set(6.4, level >= 4 ? 0.72 : 0.88, -2.5);
    const mirror = new THREE.Mesh(trackHouse(createArchedWindowFrame(0.95, 1.15, 0.08)), glassMat);
    mirror.position.set(6.2, 1.35, -4.58);
    const sinkPed = new THREE.Mesh(trackHouse(createColumnGeometry(0.14, 0.78)), ceramicMat);
    sinkPed.position.set(6.2, 0, -4.2);
    const sinkBasin = new THREE.Mesh(trackHouse(new THREE.CylinderGeometry(0.38, 0.24, 0.2, 18)), ceramicMat);
    sinkBasin.position.set(6.2, 0.82, -4.2);
    const toiletBowl = new THREE.Mesh(
      trackHouse(
        new THREE.LatheGeometry(
          [new THREE.Vector2(0.01, 0), new THREE.Vector2(0.22, 0), new THREE.Vector2(0.26, 0.25), new THREE.Vector2(0.34, 0.45), new THREE.Vector2(0.3, 0.48)],
          18
        )
      ),
      ceramicMat
    );
    toiletBowl.position.set(6.8, 0, 1.8);
    const toiletTank = new THREE.Mesh(trackHouse(new THREE.BoxGeometry(0.56, 0.52, 0.26)), ceramicMat);
    toiletTank.position.set(6.8, 0.68, 2.08);
    interiorDynamicSlot.add(tub, tubWater, mirror, sinkPed, sinkBasin, toiletBowl, toiletTank);
  };

  rebuildPlayerHouse(1, []);
  colliders.push({ minX: -30.5, maxX: -17.5, minZ: -1, maxZ: 8.6 });

  return {
    outdoorGroup,
    houseInteriorGroup,
    playerHouseExteriorSlot,
    skyUniforms,
    streetLights,
    lampBulbMats,
    clouds,
    rainSystem,
    rainPositions,
    flagMesh,
    colliders,
    rebuildPlayerHouse,
    dispose: () => {
      houseDisposables.forEach((d) => d.dispose());
      disposables.forEach((d) => d.dispose());
    },
  };
}
