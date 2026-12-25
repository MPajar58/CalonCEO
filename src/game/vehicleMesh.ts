import * as THREE from 'three';

export interface VehicleMeshResult {
  group: THREE.Group;
  wheels: THREE.Object3D[];
  seatOffsetY: number;
  hideRider: boolean;
  dispose: () => void;
}

function buildCarProfile(isSuv: boolean, isSport: boolean): THREE.Shape {
  const s = new THREE.Shape();
  if (isSport) {
    // Sleek coupe / supercar silhouette (side profile in X=forward/back, Y=height)
    s.moveTo(-1.82, 0.28);
    s.lineTo(-1.72, 0.68);
    s.quadraticCurveTo(-1.25, 0.82, -0.88, 1.05);
    s.quadraticCurveTo(-0.3, 1.18, 0.28, 1.12);
    s.quadraticCurveTo(0.88, 0.88, 1.32, 0.72);
    s.quadraticCurveTo(1.78, 0.62, 1.88, 0.36);
    s.lineTo(1.86, 0.22);
    s.lineTo(-1.82, 0.22);
  } else if (isSuv) {
    // Sculpted modern Indonesian family SUV silhouette
    s.moveTo(-1.90, 0.36);
    s.lineTo(-1.82, 1.38);
    s.quadraticCurveTo(-1.70, 1.56, -1.35, 1.58);
    s.lineTo(0.32, 1.58);
    s.quadraticCurveTo(0.75, 1.24, 1.05, 1.04);
    s.lineTo(1.72, 0.94);
    s.quadraticCurveTo(1.92, 0.86, 1.94, 0.44);
    s.lineTo(1.88, 0.34);
    s.lineTo(-1.90, 0.34);
  } else {
    // Rounded modern city hatchback
    s.moveTo(-1.55, 0.30);
    s.lineTo(-1.42, 1.18);
    s.quadraticCurveTo(-1.25, 1.42, -0.78, 1.44);
    s.lineTo(0.18, 1.42);
    s.quadraticCurveTo(0.62, 1.15, 0.86, 0.94);
    s.quadraticCurveTo(1.48, 0.88, 1.62, 0.56);
    s.lineTo(1.60, 0.28);
    s.lineTo(-1.55, 0.28);
  }
  return s;
}

export function buildVehicleMesh(vehicleId: string): VehicleMeshResult {
  const group = new THREE.Group();
  const wheels: THREE.Object3D[] = [];
  const disposables: { dispose: () => void }[] = [];
  const t = <T extends { dispose: () => void }>(d: T): T => {
    disposables.push(d);
    return d;
  };

  const rubberMat = t(new THREE.MeshStandardMaterial({ color: '#1b1d20', roughness: 0.92, metalness: 0.02 }));
  const chromeMat = t(new THREE.MeshStandardMaterial({ color: '#d8dce2', roughness: 0.16, metalness: 0.94 }));
  const darkTrimMat = t(new THREE.MeshStandardMaterial({ color: '#202429', roughness: 0.55, metalness: 0.35 }));
  const glassMat = t(new THREE.MeshPhysicalMaterial({
    color: '#1b303f',
    roughness: 0.08,
    metalness: 0.25,
    clearcoat: 1,
    transparent: true,
    opacity: 0.84,
  }));
  const headLightMat = t(new THREE.MeshStandardMaterial({ color: '#fff8dc', emissive: '#ffe08a', emissiveIntensity: 1.0, roughness: 0.15 }));
  const tailLightMat = t(new THREE.MeshStandardMaterial({ color: '#cc2929', emissive: '#ff2b2b', emissiveIntensity: 0.85, roughness: 0.2 }));

  const addWheel = (x: number, y: number, z: number, radius: number, width: number) => {
    const wheelPivot = new THREE.Group();
    wheelPivot.position.set(x, y, z);

    const tireGeo = t(new THREE.TorusGeometry(radius * 0.78, radius * 0.24, 12, 24));
    tireGeo.rotateY(Math.PI / 2);
    const tire = new THREE.Mesh(tireGeo, rubberMat);
    tire.castShadow = true;

    const rimGeo = t(new THREE.CylinderGeometry(radius * 0.58, radius * 0.58, width * 0.85, 16));
    rimGeo.rotateZ(Math.PI / 2);
    const rim = new THREE.Mesh(rimGeo, chromeMat);

    const spokeGeo = t(new THREE.CylinderGeometry(0.022, 0.022, radius * 1.1, 6));
    const sp1 = new THREE.Mesh(spokeGeo, darkTrimMat);
    sp1.position.x = x >= 0 ? width * 0.42 : -width * 0.42;
    const sp2 = sp1.clone();
    sp2.rotation.x = Math.PI / 2;

    wheelPivot.add(tire, rim, sp1, sp2);
    group.add(wheelPivot);
    wheels.push(wheelPivot);
  };

  if (vehicleId === 'sepeda') {
    const paint = t(new THREE.MeshPhysicalMaterial({ color: '#2b7a69', roughness: 0.28, metalness: 0.55, clearcoat: 0.6 }));
    const frameCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.36, -0.62),
      new THREE.Vector3(0, 0.64, -0.18),
      new THREE.Vector3(0, 0.66, 0.42),
      new THREE.Vector3(0, 0.36, 0.64),
    ]);
    const frame = new THREE.Mesh(t(new THREE.TubeGeometry(frameCurve, 22, 0.032, 10, false)), paint);
    frame.castShadow = true;
    const barCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.34, 1.0, 0.44),
      new THREE.Vector3(-0.18, 1.02, 0.52),
      new THREE.Vector3(0.18, 1.02, 0.52),
      new THREE.Vector3(0.34, 1.0, 0.44),
    ]);
    const bar = new THREE.Mesh(t(new THREE.TubeGeometry(barCurve, 16, 0.022, 8, false)), chromeMat);
    const stem = new THREE.Mesh(t(new THREE.CylinderGeometry(0.025, 0.028, 0.46, 10)), chromeMat);
    stem.position.set(0, 0.8, 0.49);
    const seat = new THREE.Mesh(t(new THREE.CapsuleGeometry(0.055, 0.14, 6, 10)), rubberMat);
    seat.rotation.x = Math.PI / 2;
    seat.scale.set(1.2, 1, 0.55);
    seat.position.set(0, 0.86, -0.22);

    group.add(frame, bar, stem, seat);
    addWheel(0, 0.36, 0.64, 0.36, 0.09);
    addWheel(0, 0.36, -0.62, 0.36, 0.09);
    return { group, wheels, seatOffsetY: 0.44, hideRider: false, dispose: () => disposables.forEach((d) => d.dispose()) };
  }

  if (vehicleId === 'motor_matic' || vehicleId === 'motor_sport') {
    const isSport = vehicleId === 'motor_sport';
    const paint = t(new THREE.MeshPhysicalMaterial({
      color: isSport ? '#1f2833' : '#b63932',
      roughness: isSport ? 0.18 : 0.24,
      metalness: isSport ? 0.72 : 0.45,
      clearcoat: 0.9,
    }));
    const bodyCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.62, -0.78),
      new THREE.Vector3(0, 0.76, -0.28),
      new THREE.Vector3(0, 0.68, 0.18),
      new THREE.Vector3(0, 0.86, 0.62),
    ]);
    const fairing = new THREE.Mesh(t(new THREE.TubeGeometry(bodyCurve, 22, 0.22, 12, false)), paint);
    fairing.scale.set(0.95, 0.88, 1);
    fairing.castShadow = true;

    const tank = new THREE.Mesh(t(new THREE.SphereGeometry(0.24, 18, 14)), paint);
    tank.scale.set(0.92, 0.72, 1.45);
    tank.position.set(0, 0.90, 0.22);

    const seat = new THREE.Mesh(t(new THREE.CapsuleGeometry(0.16, 0.56, 8, 14)), rubberMat);
    seat.rotation.x = Math.PI / 2;
    seat.scale.set(1.05, 1, 0.45);
    seat.position.set(0, 0.84, -0.28);

    const exhaust = new THREE.Mesh(t(new THREE.CylinderGeometry(0.055, 0.068, 0.76, 12)), chromeMat);
    exhaust.rotation.x = Math.PI / 2 - 0.14;
    exhaust.position.set(0.24, 0.42, -0.45);

    const barCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.38, 1.12, 0.42),
      new THREE.Vector3(-0.14, 1.16, 0.50),
      new THREE.Vector3(0.14, 1.16, 0.50),
      new THREE.Vector3(0.38, 1.12, 0.42),
    ]);
    const bar = new THREE.Mesh(t(new THREE.TubeGeometry(barCurve, 16, 0.025, 8, false)), chromeMat);

    const hl = new THREE.Mesh(t(new THREE.SphereGeometry(0.12, 14, 12)), headLightMat);
    hl.scale.set(1.2, 0.75, 0.65);
    hl.position.set(0, 0.92, 0.78);

    const tl = new THREE.Mesh(t(new THREE.CapsuleGeometry(0.04, 0.16, 6, 8)), tailLightMat);
    tl.rotation.z = Math.PI / 2;
    tl.position.set(0, 0.76, -0.84);

    group.add(fairing, tank, seat, exhaust, bar, hl, tl);
    addWheel(0, 0.34, 0.74, 0.34, 0.16);
    addWheel(0, 0.34, -0.72, 0.34, 0.18);
    return { group, wheels, seatOffsetY: 0.42, hideRider: false, dispose: () => disposables.forEach((d) => d.dispose()) };
  }

  // Sculpted Cars (`ExtrudeGeometry` beveled side profile!)
  const isSuv = vehicleId === 'mobil_suv';
  const isSportCar = vehicleId === 'mobil_sport';
  const paintColor = isSportCar ? '#d9a441' : isSuv ? '#243440' : '#eceae4';
  const paint = t(new THREE.MeshPhysicalMaterial({
    color: paintColor,
    roughness: isSportCar ? 0.14 : 0.24,
    metalness: isSportCar ? 0.85 : 0.50,
    clearcoat: 1.0,
    clearcoatRoughness: 0.08,
  }));

  const width = isSuv ? 1.72 : isSportCar ? 1.78 : 1.56;
  const profile = buildCarProfile(isSuv, isSportCar);
  const carGeo = t(new THREE.ExtrudeGeometry(profile, {
    depth: width,
    bevelEnabled: true,
    bevelThickness: 0.12,
    bevelSize: 0.08,
    bevelSegments: 5,
    curveSegments: 16,
  }));
  // Rotate so shape's X axis maps to +Z (forward) and Extrude Z maps to X width
  carGeo.translate(0, 0, -width * 0.5);
  carGeo.rotateY(-Math.PI / 2);
  const body = new THREE.Mesh(carGeo, paint);
  body.castShadow = true;
  body.receiveShadow = true;
  group.add(body);

  // Curved glass cabin band
  const winLen = isSuv ? 2.15 : isSportCar ? 1.38 : 1.52;
  const winH = isSuv ? 0.42 : isSportCar ? 0.28 : 0.38;
  const winY = isSuv ? 1.24 : isSportCar ? 0.94 : 1.12;
  const winZ = isSuv ? -0.32 : isSportCar ? -0.18 : -0.25;
  const win = new THREE.Mesh(t(new THREE.CapsuleGeometry(winH * 0.52, winLen * 0.65, 6, 14)), glassMat);
  win.rotation.x = Math.PI / 2;
  win.scale.set(width * 0.58 / (winH * 0.52), 1, 0.85);
  win.position.set(0, winY, winZ);
  group.add(win);

  // Sport car sleek rear wing
  if (isSportCar) {
    const wing = new THREE.Mesh(t(new THREE.CapsuleGeometry(0.04, width * 0.86, 4, 8)), darkTrimMat);
    wing.rotation.z = Math.PI / 2;
    wing.scale.set(1, 1, 2.2);
    wing.position.set(0, 1.08, -1.68);
    group.add(wing);
  }

  // Side mirrors + sculpted headlights/taillights
  const mirrorGeo = t(new THREE.SphereGeometry(0.08, 10, 8));
  [-1, 1].forEach((side) => {
    const m = new THREE.Mesh(mirrorGeo, paint);
    m.scale.set(1.2, 0.75, 0.85);
    m.position.set(side * (width * 0.58), winY - 0.14, 0.62);
    group.add(m);
  });

  const hlZ = isSuv ? 1.88 : isSportCar ? 1.82 : 1.56;
  const tlZ = isSuv ? -1.86 : isSportCar ? -1.80 : -1.52;
  const lightGeo = t(new THREE.CapsuleGeometry(0.06, 0.24, 6, 10));
  [-width * 0.34, width * 0.34].forEach((lx) => {
    const hl = new THREE.Mesh(lightGeo, headLightMat);
    hl.rotation.z = Math.PI / 2;
    hl.position.set(lx, 0.62, hlZ);
    const tl = new THREE.Mesh(lightGeo, tailLightMat);
    tl.rotation.z = Math.PI / 2;
    tl.position.set(lx, 0.66, tlZ);
    group.add(hl, tl);
  });

  const wheelR = isSuv ? 0.39 : 0.34;
  const wz = isSuv ? 1.24 : isSportCar ? 1.18 : 1.02;
  const wx = width * 0.52;
  addWheel(-wx, wheelR, wz, wheelR, 0.24);
  addWheel(wx, wheelR, wz, wheelR, 0.24);
  addWheel(-wx, wheelR, -wz, wheelR, 0.24);
  addWheel(wx, wheelR, -wz, wheelR, 0.24);

  return {
    group,
    wheels,
    seatOffsetY: 0,
    hideRider: true,
    dispose: () => disposables.forEach((d) => d.dispose()),
  };
}
