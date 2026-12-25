import * as THREE from 'three';
import { CharacterAppearance } from './types';
import {
  createBatikTexture,
  createContactShadowTexture,
  createFlannelTexture,
} from './textures';

export interface CharacterRig {
  group: THREE.Group;
  bodyPivot: THREE.Group;
  torsoGroup: THREE.Group;
  headGroup: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftElbow: THREE.Group;
  rightElbow: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  leftKnee: THREE.Group;
  rightKnee: THREE.Group;
  dispose: () => void;
}

let sharedShadowTex: THREE.CanvasTexture | null = null;
function getShadowTex(): THREE.CanvasTexture {
  if (!sharedShadowTex) sharedShadowTex = createContactShadowTexture();
  return sharedShadowTex;
}

function createShoeProfile(): THREE.Shape {
  const s = new THREE.Shape();
  s.moveTo(-0.085, -0.14);
  s.quadraticCurveTo(-0.095, -0.02, -0.082, 0.11);
  s.quadraticCurveTo(-0.055, 0.18, 0, 0.185);
  s.quadraticCurveTo(0.055, 0.18, 0.082, 0.11);
  s.quadraticCurveTo(0.095, -0.02, 0.085, -0.14);
  s.quadraticCurveTo(0, -0.17, -0.085, -0.14);
  return s;
}

function createPeciShape(): THREE.Shape {
  const s = new THREE.Shape();
  s.moveTo(-0.18, -0.22);
  s.quadraticCurveTo(-0.205, 0, -0.18, 0.22);
  s.quadraticCurveTo(0, 0.265, 0.18, 0.22);
  s.quadraticCurveTo(0.205, 0, 0.18, -0.22);
  s.quadraticCurveTo(0, -0.255, -0.18, -0.22);
  return s;
}

export function buildCharacterRig(appearance: CharacterAppearance): CharacterRig {
  const group = new THREE.Group();
  const bodyPivot = new THREE.Group();
  group.add(bodyPivot);

  const disposables: { dispose: () => void }[] = [];
  const t = <T extends { dispose: () => void }>(d: T): T => {
    disposables.push(d);
    return d;
  };

  const isFemale = appearance.gender === 'female';
  const pantsStyle = appearance.pantsStyle ?? 'slim';
  const shoeStyle = appearance.shoeStyle ?? 'sneakers';
  const accessory = appearance.accessory ?? 'none';

  // Soft grounded contact shadow
  const shadow = new THREE.Mesh(
    t(new THREE.PlaneGeometry(1.18, 1.18)),
    t(new THREE.MeshBasicMaterial({ map: getShadowTex(), transparent: true, depthWrite: false, opacity: 0.50 }))
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.02;
  group.add(shadow);

  // Realistic PBR materials with distinct roughness / sheen contrast
  const skinMat = t(new THREE.MeshPhysicalMaterial({
    color: appearance.skinColor,
    roughness: 0.52,
    metalness: 0.0,
    sheen: 0.18,
    sheenRoughness: 0.6,
    sheenColor: new THREE.Color('#ffd9c2'),
  }));
  const hairMat = t(new THREE.MeshPhysicalMaterial({
    color: appearance.hairColor,
    roughness: 0.44,
    metalness: 0.06,
    sheen: 0.45,
    sheenRoughness: 0.38,
    sheenColor: new THREE.Color('#b8a596'),
  }));
  const pantsMat = t(new THREE.MeshStandardMaterial({
    color: appearance.pantsColor,
    roughness: 0.88,
    metalness: 0.02,
  }));
  const shoeMat = t(new THREE.MeshPhysicalMaterial({
    color: appearance.shoeColor,
    roughness: shoeStyle === 'loafers' ? 0.22 : shoeStyle === 'boots' ? 0.36 : 0.52,
    metalness: shoeStyle === 'loafers' ? 0.18 : 0.04,
    clearcoat: shoeStyle === 'loafers' ? 0.45 : 0.1,
  }));
  const whiteMat = t(new THREE.MeshStandardMaterial({ color: '#f5f4f0', roughness: 0.6 }));
  const soleMat = t(new THREE.MeshStandardMaterial({ color: '#ece9e1', roughness: 0.78 }));
  const darkSoleMat = t(new THREE.MeshStandardMaterial({ color: '#1b1d20', roughness: 0.82 }));
  const goldMat = t(new THREE.MeshStandardMaterial({ color: '#e2b24e', roughness: 0.20, metalness: 0.90 }));
  const darkMetal = t(new THREE.MeshStandardMaterial({ color: '#1c2026', roughness: 0.28, metalness: 0.78 }));
  const irisMat = t(new THREE.MeshStandardMaterial({ color: '#3b2416', roughness: 0.12 }));
  const eyeDark = t(new THREE.MeshStandardMaterial({ color: '#111114', roughness: 0.08, metalness: 0.15 }));
  const lipMat = t(new THREE.MeshStandardMaterial({ color: isFemale ? '#b95b5c' : '#8a4c43', roughness: 0.42 }));
  const blushMat = t(new THREE.MeshStandardMaterial({ color: '#e48d85', transparent: true, opacity: 0.24, roughness: 0.95 }));

  let shirtMat: THREE.MeshStandardMaterial;
  if (appearance.outfitStyle === 'batik') {
    const tex = t(createBatikTexture(appearance.shirtColor));
    shirtMat = t(new THREE.MeshStandardMaterial({ map: tex, roughness: 0.74, metalness: 0.05 }));
  } else if (appearance.outfitStyle === 'flannel') {
    const tex = t(createFlannelTexture(appearance.shirtColor));
    shirtMat = t(new THREE.MeshStandardMaterial({ map: tex, roughness: 0.86, metalness: 0.02 }));
  } else {
    shirtMat = t(new THREE.MeshStandardMaterial({
      color: appearance.shirtColor,
      roughness: appearance.outfitStyle === 'suit' || appearance.outfitStyle === 'blazer' ? 0.50 : 0.80,
      metalness: appearance.outfitStyle === 'suit' ? 0.08 : 0.02,
    }));
  }

  const shoeOutline = createShoeProfile();

  // --- Articulated Realistic Legs (Thigh + Knee + Calf + Sculpted Shoe) ---
  const hipSpacing = isFemale ? 0.12 : 0.132;
  const makeLeg = (side: -1 | 1) => {
    const legPivot = new THREE.Group();
    legPivot.position.set(side * hipSpacing, 0.88, 0);

    const isBareUpper = pantsStyle === 'skirt';
    const isShort = pantsStyle === 'shorts';
    const legMatUpper = isBareUpper ? skinMat : pantsMat;
    const legMatLower = isBareUpper || isShort ? skinMat : pantsMat;
    const thighRadTop = pantsStyle === 'cargo' ? 0.105 : isFemale ? 0.092 : 0.096;
    const thighRadBot = pantsStyle === 'cargo' ? 0.092 : 0.075;

    // Rounded thigh
    const thigh = new THREE.Mesh(
      t(new THREE.CylinderGeometry(thighRadTop, thighRadBot, 0.42, 18)),
      legMatUpper
    );
    thigh.position.y = -0.21;
    thigh.castShadow = true;
    legPivot.add(thigh);

    // Smooth hip socket cap
    const hipBall = new THREE.Mesh(t(new THREE.SphereGeometry(thighRadTop * 0.96, 14, 12)), legMatUpper);
    legPivot.add(hipBall);

    // Cargo sculpted side pocket
    if (pantsStyle === 'cargo') {
      const pocket = new THREE.Mesh(t(new THREE.CapsuleGeometry(0.032, 0.10, 6, 10)), pantsMat);
      pocket.scale.set(0.75, 1, 1.35);
      pocket.position.set(side * 0.095, -0.22, 0.01);
      legPivot.add(pocket);
    }

    // Knee pivot for lifelike bend during walking
    const kneePivot = new THREE.Group();
    kneePivot.position.set(0, -0.42, 0);
    legPivot.add(kneePivot);

    const kneeCap = new THREE.Mesh(t(new THREE.SphereGeometry(thighRadBot * 0.96, 14, 12)), legMatLower);
    kneePivot.add(kneeCap);

    // Tapered calf
    const calf = new THREE.Mesh(
      t(new THREE.CylinderGeometry(thighRadBot * 0.96, 0.056, 0.38, 16)),
      legMatLower
    );
    calf.position.y = -0.19;
    calf.castShadow = true;
    kneePivot.add(calf);

    // Subtle ankle cuff for slim/cargo pants
    if (pantsStyle === 'slim' || pantsStyle === 'cargo') {
      const cuff = new THREE.Mesh(t(new THREE.TorusGeometry(0.062, 0.015, 8, 18)), pantsMat);
      cuff.rotation.x = Math.PI / 2;
      cuff.position.y = -0.35;
      kneePivot.add(cuff);
    }

    // Sculpted extruded shoes (no blocky bricks!)
    const footGroup = new THREE.Group();
    footGroup.position.set(0, -0.42, 0.038);
    kneePivot.add(footGroup);

    const soleGeo = t(new THREE.ExtrudeGeometry(shoeOutline, {
      depth: shoeStyle === 'boots' ? 0.035 : 0.028,
      bevelEnabled: true,
      bevelThickness: 0.008,
      bevelSize: 0.008,
      bevelSegments: 3,
      curveSegments: 14,
    }));
    soleGeo.rotateX(Math.PI / 2);
    const sole = new THREE.Mesh(soleGeo, shoeStyle === 'sneakers' ? soleMat : darkSoleMat);
    sole.position.y = -0.012;
    sole.castShadow = true;
    footGroup.add(sole);

    if (shoeStyle === 'sandals') {
      const strap = new THREE.Mesh(t(new THREE.TorusGeometry(0.072, 0.016, 8, 16, Math.PI)), shoeMat);
      strap.position.set(0, 0.01, 0.05);
      footGroup.add(strap);
    } else {
      const upperGeo = t(new THREE.ExtrudeGeometry(shoeOutline, {
        depth: shoeStyle === 'boots' ? 0.085 : 0.068,
        bevelEnabled: true,
        bevelThickness: 0.018,
        bevelSize: 0.006,
        bevelSegments: 4,
        curveSegments: 14,
      }));
      upperGeo.rotateX(Math.PI / 2);
      const upper = new THREE.Mesh(upperGeo, shoeMat);
      upper.position.y = shoeStyle === 'boots' ? 0.082 : 0.062;
      upper.scale.set(0.92, 1, 0.92);
      upper.castShadow = true;
      footGroup.add(upper);

      // Smooth rounded toe dome
      const toe = new THREE.Mesh(t(new THREE.SphereGeometry(0.074, 14, 10)), shoeMat);
      toe.scale.set(0.95, 0.56, 1.18);
      toe.position.set(0, 0.018, 0.085);
      footGroup.add(toe);

      if (shoeStyle === 'sneakers') {
        const stripe = new THREE.Mesh(t(new THREE.TorusGeometry(0.075, 0.009, 6, 14, Math.PI)), whiteMat);
        stripe.rotation.y = Math.PI / 2;
        stripe.position.set(0, 0.04, 0.02);
        footGroup.add(stripe);
      } else if (shoeStyle === 'boots') {
        const shaft = new THREE.Mesh(t(new THREE.CylinderGeometry(0.068, 0.076, 0.14, 16)), shoeMat);
        shaft.position.set(0, 0.11, -0.04);
        footGroup.add(shaft);
      } else if (shoeStyle === 'loafers') {
        const bit = new THREE.Mesh(t(new THREE.TorusGeometry(0.024, 0.005, 6, 14)), goldMat);
        bit.rotation.x = Math.PI / 2;
        bit.scale.set(1.8, 0.7, 1);
        bit.position.set(0, 0.068, 0.04);
        footGroup.add(bit);
      }
    }

    return { legPivot, kneePivot };
  };

  const LLeg = makeLeg(-1);
  const RLeg = makeLeg(1);
  bodyPivot.add(LLeg.legPivot, RLeg.legPivot);

  // --- Sculpted Contoured Pelvis & Torso (`LatheGeometry`, organic human waist/chest/shoulders) ---
  const torsoGroup = new THREE.Group();
  torsoGroup.position.y = 0.88;
  bodyPivot.add(torsoGroup);

  const pelvisWidth = isFemale ? 1.08 : 1.0;
  const pelvis = new THREE.Mesh(t(new THREE.SphereGeometry(0.20, 20, 14)), pantsMat);
  pelvis.scale.set(1.18 * pelvisWidth, 0.62, 0.76);
  pelvis.position.y = 0.02;
  pelvis.castShadow = true;
  torsoGroup.add(pelvis);

  if (pantsStyle === 'skirt') {
    const skirtPts = [
      new THREE.Vector2(0.18, 0.08),
      new THREE.Vector2(0.21, -0.02),
      new THREE.Vector2(0.27, -0.22),
      new THREE.Vector2(0.32, -0.44),
      new THREE.Vector2(0.29, -0.45),
    ];
    const skirtGeo = t(new THREE.LatheGeometry(skirtPts, 28));
    const skirt = new THREE.Mesh(skirtGeo, pantsMat);
    skirt.scale.set(1.06, 1, 0.82);
    skirt.castShadow = true;
    torsoGroup.add(skirt);
  }

  // Contoured torso lathe profile (scaled elliptically on X/Z so it feels naturally human, never tubular!)
  const torsoPts = isFemale
    ? [
        new THREE.Vector2(0.0, 0.02),
        new THREE.Vector2(0.195, 0.04),
        new THREE.Vector2(0.165, 0.22),
        new THREE.Vector2(0.205, 0.44),
        new THREE.Vector2(0.218, 0.56),
        new THREE.Vector2(0.185, 0.64),
        new THREE.Vector2(0.082, 0.675),
        new THREE.Vector2(0.0, 0.68),
      ]
    : [
        new THREE.Vector2(0.0, 0.02),
        new THREE.Vector2(0.20, 0.04),
        new THREE.Vector2(0.195, 0.22),
        new THREE.Vector2(0.232, 0.46),
        new THREE.Vector2(0.252, 0.58),
        new THREE.Vector2(0.20, 0.655),
        new THREE.Vector2(0.088, 0.68),
        new THREE.Vector2(0.0, 0.685),
      ];
  const torsoGeo = t(new THREE.LatheGeometry(torsoPts, 26));
  const torso = new THREE.Mesh(torsoGeo, shirtMat);
  torso.scale.set(1.06, 1, 0.68);
  torso.castShadow = true;
  torso.receiveShadow = true;
  torsoGroup.add(torso);

  // Curved belt & buckle
  const belt = new THREE.Mesh(t(new THREE.TorusGeometry(0.195, 0.02, 10, 26)), darkMetal);
  belt.rotation.x = Math.PI / 2;
  belt.scale.set(1.06, 0.72, 1);
  belt.position.y = 0.06;
  const buckle = new THREE.Mesh(t(new THREE.TorusGeometry(0.026, 0.008, 8, 12)), goldMat);
  buckle.position.set(0, 0.06, 0.145);
  torsoGroup.add(belt, buckle);

  // Refined outfit tailoring
  if (appearance.outfitStyle === 'suit' || appearance.outfitStyle === 'blazer') {
    const inner = new THREE.Mesh(t(new THREE.CylinderGeometry(0.08, 0.075, 0.42, 14)), whiteMat);
    inner.scale.set(1, 1, 0.6);
    inner.position.set(0, 0.44, 0.115);
    torsoGroup.add(inner);
    [-1, 1].forEach((side) => {
      const lapel = new THREE.Mesh(t(new THREE.CapsuleGeometry(0.026, 0.24, 6, 10)), shirtMat);
      lapel.position.set(side * 0.075, 0.47, 0.142);
      lapel.rotation.z = side * 0.24;
      torsoGroup.add(lapel);
    });
    if (appearance.outfitStyle === 'suit') {
      const tie = new THREE.Mesh(t(new THREE.ConeGeometry(0.032, 0.30, 8)), goldMat);
      tie.rotation.x = Math.PI;
      tie.scale.set(1, 1, 0.35);
      tie.position.set(0, 0.42, 0.158);
      torsoGroup.add(tie);
    }
  } else if (appearance.outfitStyle === 'campus') {
    const collarRing = new THREE.Mesh(t(new THREE.TorusGeometry(0.095, 0.018, 8, 18)), whiteMat);
    collarRing.rotation.x = Math.PI / 2;
    collarRing.position.set(0, 0.65, 0.01);
    const lanyardCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.08, 0.64, 0.02),
      new THREE.Vector3(-0.05, 0.48, 0.155),
      new THREE.Vector3(0, 0.32, 0.162),
      new THREE.Vector3(0.05, 0.48, 0.155),
      new THREE.Vector3(0.08, 0.64, 0.02),
    ]);
    const lanyard = new THREE.Mesh(t(new THREE.TubeGeometry(lanyardCurve, 24, 0.008, 6, false)), goldMat);
    const idBadge = new THREE.Mesh(t(new THREE.CapsuleGeometry(0.028, 0.032, 4, 8)), whiteMat);
    idBadge.scale.set(1.1, 1, 0.25);
    idBadge.position.set(0, 0.27, 0.165);
    torsoGroup.add(collarRing, lanyard, idBadge);
  } else if (appearance.outfitStyle === 'hoodie') {
    const hood = new THREE.Mesh(t(new THREE.TorusGeometry(0.145, 0.068, 12, 24, Math.PI * 1.45)), shirtMat);
    hood.rotation.x = Math.PI * 0.48;
    hood.rotation.z = -Math.PI * 0.22;
    hood.position.set(0, 0.64, -0.05);
    const cCurveL = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.055, 0.62, 0.115),
      new THREE.Vector3(-0.065, 0.48, 0.162),
      new THREE.Vector3(-0.06, 0.38, 0.158),
    ]);
    const cCurveR = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.055, 0.62, 0.115),
      new THREE.Vector3(0.065, 0.48, 0.162),
      new THREE.Vector3(0.06, 0.38, 0.158),
    ]);
    torsoGroup.add(
      hood,
      new THREE.Mesh(t(new THREE.TubeGeometry(cCurveL, 12, 0.007, 6, false)), whiteMat),
      new THREE.Mesh(t(new THREE.TubeGeometry(cCurveR, 12, 0.007, 6, false)), whiteMat)
    );
  } else if (appearance.outfitStyle === 'jacket') {
    const collar = new THREE.Mesh(t(new THREE.TorusGeometry(0.095, 0.025, 8, 18)), goldMat);
    collar.rotation.x = Math.PI / 2;
    collar.position.set(0, 0.65, 0.0);
    const zipper = new THREE.Mesh(t(new THREE.CylinderGeometry(0.008, 0.008, 0.56, 8)), goldMat);
    zipper.position.set(0, 0.34, 0.152);
    torsoGroup.add(collar, zipper);
  }

  // Optional stylish curved crossbody Tote Bag
  if (accessory === 'tote') {
    const bagMat = t(new THREE.MeshStandardMaterial({ color: '#e6d8be', roughness: 0.85 }));
    const strapCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.14, 0.64, -0.02),
      new THREE.Vector3(0.06, 0.42, 0.165),
      new THREE.Vector3(-0.18, 0.14, 0.12),
      new THREE.Vector3(-0.27, 0.04, 0.0),
      new THREE.Vector3(-0.12, 0.36, -0.165),
      new THREE.Vector3(0.14, 0.64, -0.02),
    ]);
    const strap = new THREE.Mesh(t(new THREE.TubeGeometry(strapCurve, 28, 0.014, 6, false)), darkMetal);
    const bag = new THREE.Mesh(t(new THREE.CapsuleGeometry(0.095, 0.12, 8, 12)), bagMat);
    bag.scale.set(0.45, 1.05, 1.28);
    bag.position.set(-0.28, 0.02, -0.02);
    bag.castShadow = true;
    torsoGroup.add(strap, bag);
  }

  // --- Articulated Arms (Rounded Shoulders + Upper Arm + Elbow + Forearm + Sculpted Hand) ---
  const shoulderX = isFemale ? 0.255 : 0.285;
  const isLongSleeve = ['hoodie', 'jacket', 'suit', 'blazer', 'flannel'].includes(appearance.outfitStyle);

  const makeArm = (side: -1 | 1) => {
    const armPivot = new THREE.Group();
    armPivot.position.set(side * shoulderX, 0.56, 0);

    const shoulderBall = new THREE.Mesh(t(new THREE.SphereGeometry(0.072, 14, 12)), shirtMat);
    armPivot.add(shoulderBall);

    const upperArm = new THREE.Mesh(t(new THREE.CapsuleGeometry(0.056, 0.19, 8, 14)), shirtMat);
    upperArm.position.y = -0.14;
    upperArm.castShadow = true;
    armPivot.add(upperArm);

    const elbowPivot = new THREE.Group();
    elbowPivot.position.set(0, -0.28, 0);
    armPivot.add(elbowPivot);

    const forearmMat = isLongSleeve ? shirtMat : skinMat;
    const forearm = new THREE.Mesh(t(new THREE.CapsuleGeometry(0.046, 0.19, 8, 14)), forearmMat);
    forearm.position.y = -0.13;
    forearm.castShadow = true;
    elbowPivot.add(forearm);

    const hand = new THREE.Mesh(t(new THREE.SphereGeometry(0.048, 14, 12)), skinMat);
    hand.scale.set(0.85, 1.15, 0.72);
    hand.position.y = -0.28;
    elbowPivot.add(hand);

    if (accessory === 'watch' && side === -1) {
      const watch = new THREE.Mesh(t(new THREE.TorusGeometry(0.048, 0.011, 8, 16)), goldMat);
      watch.rotation.x = Math.PI / 2;
      watch.position.y = -0.22;
      elbowPivot.add(watch);
    }

    return { armPivot, elbowPivot };
  };

  const LArm = makeArm(-1);
  const RArm = makeArm(1);
  torsoGroup.add(LArm.armPivot, RArm.armPivot);

  // --- Sculpted Neck & Realistic Head ---
  const neck = new THREE.Mesh(t(new THREE.CylinderGeometry(0.068, 0.082, 0.14, 16)), skinMat);
  neck.position.y = 0.71;
  torsoGroup.add(neck);

  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.94, 0.01);
  torsoGroup.add(headGroup);

  // Oval sculpted head profile (tapered chin & cheekbones, not a Minecraft cube or flat balloon)
  const headPts = [
    new THREE.Vector2(0.0, -0.185),
    new THREE.Vector2(0.085, -0.165),
    new THREE.Vector2(0.145, -0.09),
    new THREE.Vector2(0.172, 0.0),
    new THREE.Vector2(0.178, 0.10),
    new THREE.Vector2(0.145, 0.185),
    new THREE.Vector2(0.075, 0.225),
    new THREE.Vector2(0.0, 0.232),
  ];
  const headGeo = t(new THREE.LatheGeometry(headPts, 28));
  const head = new THREE.Mesh(headGeo, skinMat);
  head.scale.set(0.95, 1.0, 1.04);
  head.castShadow = true;
  headGroup.add(head);

  // Soft ears
  if (appearance.hairStyle !== 'hijab') {
    const earGeo = t(new THREE.SphereGeometry(0.038, 12, 10));
    [-0.166, 0.166].forEach((ex) => {
      const ear = new THREE.Mesh(earGeo, skinMat);
      ear.scale.set(0.55, 1.15, 0.85);
      ear.position.set(ex, 0.01, -0.01);
      headGroup.add(ear);
    });
  }

  // Expressive Eyes (sclera + colored iris + pupil + highlight + arched eyebrow)
  [-0.064, 0.064].forEach((ex, i) => {
    const sc = new THREE.Mesh(t(new THREE.SphereGeometry(0.029, 12, 10)), whiteMat);
    sc.scale.set(1.12, 0.82, 0.55);
    sc.position.set(ex, 0.028, 0.162);
    const iris = new THREE.Mesh(t(new THREE.SphereGeometry(0.019, 12, 10)), irisMat);
    iris.scale.set(1, 1, 0.45);
    iris.position.set(ex, 0.027, 0.175);
    const pu = new THREE.Mesh(t(new THREE.SphereGeometry(0.011, 10, 8)), eyeDark);
    pu.position.set(ex, 0.027, 0.181);
    const sp = new THREE.Mesh(t(new THREE.SphereGeometry(0.005, 8, 8)), whiteMat);
    sp.position.set(ex + 0.007, 0.034, 0.187);

    const browCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(ex - 0.032, 0.068, 0.162),
      new THREE.Vector3(ex, 0.080, 0.175),
      new THREE.Vector3(ex + 0.032, i === 0 ? 0.072 : 0.068, 0.162),
    ]);
    const brow = new THREE.Mesh(t(new THREE.TubeGeometry(browCurve, 8, 0.0065, 6, false)), hairMat);
    headGroup.add(sc, iris, pu, sp, brow);
  });

  // Sculpted nose bridge + warm blush + curved smiling lips
  const nose = new THREE.Mesh(t(new THREE.CapsuleGeometry(0.014, 0.032, 6, 10)), skinMat);
  nose.rotation.x = 0.25;
  nose.position.set(0, -0.015, 0.186);
  const blushGeo = t(new THREE.CircleGeometry(0.028, 12));
  [-0.105, 0.105].forEach((bx, idx) => {
    const ch = new THREE.Mesh(blushGeo, blushMat);
    ch.position.set(bx, -0.025, 0.148);
    ch.rotation.y = idx === 0 ? -0.58 : 0.58;
    headGroup.add(ch);
  });
  const lipCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.034, -0.078, 0.156),
    new THREE.Vector3(0, -0.092, 0.168),
    new THREE.Vector3(0.034, -0.078, 0.156),
  ]);
  const lips = new THREE.Mesh(t(new THREE.TubeGeometry(lipCurve, 12, 0.0075, 6, false)), lipMat);
  headGroup.add(nose, lips);

  // Glasses / Sunglasses
  if (accessory === 'glasses' || accessory === 'sunglasses') {
    const isDark = accessory === 'sunglasses';
    const frameMat = isDark ? darkMetal : goldMat;
    const lensMat = t(new THREE.MeshPhysicalMaterial({
      color: isDark ? '#10161d' : '#b8e0f5',
      transparent: true,
      opacity: isDark ? 0.88 : 0.24,
      roughness: 0.06,
      metalness: 0.4,
      clearcoat: 1,
    }));
    const rimGeo = t(new THREE.TorusGeometry(0.044, 0.007, 8, 22));
    const lensGeo = t(new THREE.CircleGeometry(0.040, 18));
    [-0.064, 0.064].forEach((gx) => {
      const rim = new THREE.Mesh(rimGeo, frameMat);
      rim.position.set(gx, 0.028, 0.192);
      const lens = new THREE.Mesh(lensGeo, lensMat);
      lens.position.set(gx, 0.028, 0.190);
      headGroup.add(rim, lens);
    });
    const bridge = new THREE.Mesh(t(new THREE.CylinderGeometry(0.005, 0.005, 0.04, 6)), frameMat);
    bridge.rotation.z = Math.PI / 2;
    bridge.position.set(0, 0.03, 0.194);
    headGroup.add(bridge);
  }

  // --- Sculpted Organic Hair / Hijab / Peci (10 modern styles, ZERO raw boxes!) ---
  const hs = appearance.hairStyle;
  if (hs === 'hijab') {
    const hijabMat = t(new THREE.MeshPhysicalMaterial({
      color: appearance.shirtColor,
      roughness: 0.72,
      sheen: 0.5,
      sheenRoughness: 0.5,
    }));
    const wrap = new THREE.Mesh(t(new THREE.SphereGeometry(0.205, 24, 18)), hijabMat);
    wrap.position.set(0, 0.032, -0.025);
    wrap.scale.set(0.98, 1.12, 1.08);
    wrap.castShadow = true;
    const drapePts = [
      new THREE.Vector2(0.15, 0.08),
      new THREE.Vector2(0.20, -0.04),
      new THREE.Vector2(0.245, -0.22),
      new THREE.Vector2(0.265, -0.34),
      new THREE.Vector2(0.02, -0.36),
    ];
    const drape = new THREE.Mesh(t(new THREE.LatheGeometry(drapePts, 24)), hijabMat);
    drape.position.set(0, -0.08, -0.02);
    drape.scale.set(1.02, 1, 0.88);
    headGroup.add(wrap, drape);
  } else {
    const crown = new THREE.Mesh(t(new THREE.SphereGeometry(0.194, 24, 18, 0, Math.PI * 2, 0, Math.PI * 0.58)), hairMat);
    crown.position.set(0, 0.05, -0.015);
    crown.scale.set(0.98, 1.08, 1.08);
    crown.rotation.x = -0.18;
    crown.castShadow = true;
    headGroup.add(crown);

    if (hs === 'parted') {
      [-1, 1].forEach((side) => {
        const c = new THREE.CatmullRomCurve3([
          new THREE.Vector3(side * 0.02, 0.21, 0.12),
          new THREE.Vector3(side * 0.11, 0.15, 0.17),
          new THREE.Vector3(side * 0.16, 0.06, 0.12),
        ]);
        const lock = new THREE.Mesh(t(new THREE.TubeGeometry(c, 14, 0.045, 10, false)), hairMat);
        headGroup.add(lock);
      });
    } else if (hs === 'wolfcut') {
      const back = new THREE.Mesh(t(new THREE.SphereGeometry(0.21, 20, 14)), hairMat);
      back.scale.set(1.02, 1.05, 0.92);
      back.position.set(0, -0.04, -0.085);
      [-1, 1].forEach((side) => {
        const c = new THREE.CatmullRomCurve3([
          new THREE.Vector3(side * 0.14, 0.16, 0.04),
          new THREE.Vector3(side * 0.19, 0.02, 0.06),
          new THREE.Vector3(side * 0.17, -0.15, 0.02),
        ]);
        headGroup.add(new THREE.Mesh(t(new THREE.TubeGeometry(c, 12, 0.042, 10, false)), hairMat));
      });
      const tuft = new THREE.Mesh(t(new THREE.SphereGeometry(0.11, 14, 10)), hairMat);
      tuft.scale.set(1.45, 0.55, 1.05);
      tuft.position.set(0, 0.22, 0.04);
      headGroup.add(back, tuft);
    } else if (hs === 'pompadour') {
      const qCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0.16, 0.17),
        new THREE.Vector3(0, 0.28, 0.09),
        new THREE.Vector3(0, 0.25, -0.08),
      ]);
      const quiff = new THREE.Mesh(t(new THREE.TubeGeometry(qCurve, 16, 0.105, 12, false)), hairMat);
      quiff.scale.set(1.12, 0.85, 1);
      headGroup.add(quiff);
    } else if (hs === 'curly') {
      const puffGeo = t(new THREE.SphereGeometry(0.082, 12, 10));
      [
        [-0.11, 0.19, 0.02], [0.11, 0.19, 0.02], [0, 0.23, 0.0],
        [-0.14, 0.12, -0.09], [0.14, 0.12, -0.09], [0, 0.18, 0.12],
        [-0.08, 0.18, 0.11], [0.08, 0.18, 0.11], [0, 0.14, -0.14],
      ].forEach(([px, py, pz]) => {
        const puff = new THREE.Mesh(puffGeo, hairMat);
        puff.position.set(px, py, pz);
        headGroup.add(puff);
      });
    } else if (hs === 'long') {
      const backPts = [
        new THREE.Vector2(0.18, 0.12),
        new THREE.Vector2(0.21, -0.06),
        new THREE.Vector2(0.23, -0.32),
        new THREE.Vector2(0.20, -0.45),
        new THREE.Vector2(0.02, -0.46),
      ];
      const back = new THREE.Mesh(t(new THREE.LatheGeometry(backPts, 20, Math.PI * 0.5, Math.PI)), hairMat);
      back.position.set(0, 0.04, -0.01);
      back.scale.set(1.0, 1, 1.05);
      back.castShadow = true;
      [-1, 1].forEach((side) => {
        const c = new THREE.CatmullRomCurve3([
          new THREE.Vector3(side * 0.12, 0.18, 0.10),
          new THREE.Vector3(side * 0.18, 0.02, 0.07),
          new THREE.Vector3(side * 0.185, -0.28, 0.0),
        ]);
        headGroup.add(new THREE.Mesh(t(new THREE.TubeGeometry(c, 16, 0.046, 10, false)), hairMat));
      });
      headGroup.add(back);
    } else if (hs === 'bob') {
      const bobShell = new THREE.Mesh(t(new THREE.SphereGeometry(0.215, 22, 16, Math.PI * 0.45, Math.PI * 1.1, 0, Math.PI * 0.72)), hairMat);
      bobShell.position.set(0, 0.03, -0.01);
      bobShell.scale.set(1.0, 1.24, 1.06);
      [-1, 1].forEach((side) => {
        const lock = new THREE.Mesh(t(new THREE.CapsuleGeometry(0.055, 0.19, 8, 10)), hairMat);
        lock.position.set(side * 0.165, -0.02, 0.01);
        lock.rotation.z = side * -0.1;
        headGroup.add(lock);
      });
      headGroup.add(bobShell);
    } else if (hs === 'ponytail') {
      const tie = new THREE.Mesh(t(new THREE.TorusGeometry(0.055, 0.018, 8, 16)), goldMat);
      tie.position.set(0, 0.10, -0.195);
      const tailCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0.10, -0.20),
        new THREE.Vector3(0, 0.06, -0.29),
        new THREE.Vector3(0, -0.14, -0.32),
        new THREE.Vector3(0, -0.30, -0.27),
      ]);
      const tail = new THREE.Mesh(t(new THREE.TubeGeometry(tailCurve, 18, 0.052, 10, false)), hairMat);
      headGroup.add(tie, tail);
    } else if (hs === 'peci') {
      const peciMat = t(new THREE.MeshPhysicalMaterial({ color: '#17171a', roughness: 0.90, sheen: 0.35 }));
      const peciGeo = t(new THREE.ExtrudeGeometry(createPeciShape(), {
        depth: 0.125,
        bevelEnabled: true,
        bevelThickness: 0.012,
        bevelSize: 0.008,
        bevelSegments: 3,
      }));
      peciGeo.rotateX(Math.PI / 2);
      const peci = new THREE.Mesh(peciGeo, peciMat);
      peci.position.set(0, 0.255, -0.008);
      peci.castShadow = true;
      const trim = new THREE.Mesh(t(new THREE.TorusGeometry(0.185, 0.009, 8, 24)), goldMat);
      trim.rotation.x = Math.PI / 2;
      trim.scale.set(0.96, 1.15, 1);
      trim.position.set(0, 0.145, -0.008);
      headGroup.add(peci, trim);
    }
  }

  // Optional Baseball Cap (curved dome + rounded bill)
  if (accessory === 'cap' && hs !== 'hijab' && hs !== 'peci') {
    const capMat = t(new THREE.MeshStandardMaterial({ color: appearance.shirtColor, roughness: 0.68 }));
    const dome = new THREE.Mesh(t(new THREE.SphereGeometry(0.205, 22, 14, 0, Math.PI * 2, 0, Math.PI * 0.45)), capMat);
    dome.position.set(0, 0.075, -0.01);
    const brim = new THREE.Mesh(t(new THREE.SphereGeometry(0.14, 18, 10)), capMat);
    brim.scale.set(1.05, 0.12, 1.18);
    brim.position.set(0, 0.125, 0.195);
    brim.rotation.x = 0.16;
    headGroup.add(dome, brim);
  }

  return {
    group,
    bodyPivot,
    torsoGroup,
    headGroup,
    leftArm: LArm.armPivot,
    rightArm: RArm.armPivot,
    leftElbow: LArm.elbowPivot,
    rightElbow: RArm.elbowPivot,
    leftLeg: LLeg.legPivot,
    rightLeg: RLeg.legPivot,
    leftKnee: LLeg.kneePivot,
    rightKnee: RLeg.kneePivot,
    dispose: () => disposables.forEach((d) => d.dispose()),
  };
}

export function animateCharacterRig(
  rig: CharacterRig,
  speedRatio: number,
  elapsed: number,
  isDriving = false,
  waveTimer = 0
) {
  if (isDriving) {
    rig.leftLeg.rotation.x = -1.05;
    rig.rightLeg.rotation.x = -1.05;
    rig.leftKnee.rotation.x = 1.05;
    rig.rightKnee.rotation.x = 1.05;
    rig.leftArm.rotation.x = -0.65;
    rig.rightArm.rotation.x = -0.65;
    rig.leftElbow.rotation.x = -0.45;
    rig.rightElbow.rotation.x = -0.45;
    rig.torsoGroup.rotation.y = 0;
    rig.bodyPivot.position.y = 0.04;
    return;
  }

  if (speedRatio > 0.08) {
    const s = Math.min(1, speedRatio);
    const freq = 9.2;
    const phase = elapsed * freq;
    const swing = Math.sin(phase) * 0.56 * s;
    rig.leftLeg.rotation.x = swing;
    rig.rightLeg.rotation.x = -swing;
    // Realistic trailing knee bend
    rig.leftKnee.rotation.x = Math.max(0, -Math.sin(phase - 0.6)) * 0.62 * s;
    rig.rightKnee.rotation.x = Math.max(0, Math.sin(phase - 0.6)) * 0.62 * s;
    rig.leftArm.rotation.x = -swing * 0.72;
    rig.leftElbow.rotation.x = -0.25 - Math.max(0, swing) * 0.45;
    if (waveTimer > 0) {
      rig.rightArm.rotation.x = -2.45 + Math.sin(elapsed * 13) * 0.25;
      rig.rightElbow.rotation.x = -0.35 + Math.sin(elapsed * 13) * 0.2;
    } else {
      rig.rightArm.rotation.x = swing * 0.72;
      rig.rightElbow.rotation.x = -0.25 - Math.max(0, -swing) * 0.45;
    }
    rig.torsoGroup.rotation.y = -Math.sin(phase) * 0.08 * s;
    rig.bodyPivot.position.y = Math.abs(Math.sin(phase)) * 0.068 * s;
    rig.headGroup.rotation.y = Math.sin(phase) * 0.05 * s;
  } else {
    rig.leftLeg.rotation.x *= 0.82;
    rig.rightLeg.rotation.x *= 0.82;
    rig.leftKnee.rotation.x *= 0.82;
    rig.rightKnee.rotation.x *= 0.82;
    rig.torsoGroup.rotation.y = Math.sin(elapsed * 0.8) * 0.03;
    rig.leftArm.rotation.x = Math.sin(elapsed * 1.6) * 0.035;
    rig.leftElbow.rotation.x = -0.14;
    if (waveTimer > 0) {
      rig.rightArm.rotation.x = -2.55 + Math.sin(elapsed * 14) * 0.35;
      rig.rightElbow.rotation.x = -0.35 + Math.sin(elapsed * 14) * 0.25;
    } else {
      rig.rightArm.rotation.x = -Math.sin(elapsed * 1.6) * 0.035;
      rig.rightElbow.rotation.x = -0.14;
    }
    rig.bodyPivot.position.y = Math.sin(elapsed * 2.1) * 0.018;
    rig.headGroup.rotation.y = Math.sin(elapsed * 0.7) * 0.065;
  }
}
