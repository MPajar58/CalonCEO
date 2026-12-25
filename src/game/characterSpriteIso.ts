import { CharacterAppearance } from './types';

export interface IsoCharDrawOptions {
  x: number;
  y: number;
  scale?: number;
  facingX?: 1 | -1;
  facingBack?: boolean;
  speedRatio?: number;
  time: number;
  waveTimer?: number;
  appearance: CharacterAppearance;
  isTalking?: boolean;
}

function shadeHex(hex: string, amt: number): string {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return hex;
  const r = Math.max(0, Math.min(255, parseInt(clean.slice(0, 2), 16) + amt));
  const g = Math.max(0, Math.min(255, parseInt(clean.slice(2, 4), 16) + amt));
  const b = Math.max(0, Math.min(255, parseInt(clean.slice(4, 6), 16) + amt));
  return `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${b.toString(16).padStart(2, '0')}`;
}

/**
 * Soft-shaded semi-realistic 2.5D Indonesian figurine character renderer
 * matching the attached reference screenshot: NO heavy comic ink outlines,
 * smooth ambient-occlusion body shading, soft feathered radial ground shadow,
 * relaxed shoulders/arms, slightly bowed head, trouser folds, and sandals/shoes.
 */
export function drawIsoCharacter(ctx: CanvasRenderingContext2D, opts: IsoCharDrawOptions): void {
  const {
    x,
    y,
    scale = 1,
    facingX = 1,
    facingBack = false,
    speedRatio = 0,
    time,
    waveTimer = 0,
    appearance,
    isTalking = false,
  } = opts;

  const walk = Math.max(0, Math.min(1, speedRatio));
  const cycle = time * 7.8;
  const stride = Math.sin(cycle) * walk;
  const liftL = Math.max(0, Math.sin(cycle)) * 6.5 * walk;
  const liftR = Math.max(0, -Math.sin(cycle)) * 6.5 * walk;
  const bob = Math.abs(Math.cos(cycle)) * 3.0 * walk;
  const breathe = Math.sin(time * 2.3) * 0.9 * (1 - walk);
  const armSwing = Math.sin(cycle) * 0.28 * walk;
  const isWaving = waveTimer > 0 && !facingBack;
  const female = appearance.gender === 'female';

  const skin = appearance.skinColor || '#d6a47e';
  const skinLight = shadeHex(skin, 20);
  const skinMid = shadeHex(skin, -8);
  const skinDark = shadeHex(skin, -36);
  const hair = appearance.hairColor || '#1e1b18';
  const hairLight = shadeHex(hair, 34);
  const shirt = appearance.shirtColor || '#1e2736';
  const shirtLight = shadeHex(shirt, 28);
  const shirtDark = shadeHex(shirt, -28);
  const pants = appearance.pantsColor || '#6e635a';
  const pantsLight = shadeHex(pants, 22);
  const pantsDark = shadeHex(pants, -26);
  const shoe = appearance.shoeColor || '#2f241d';

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  // Soft blurred radial oval ground shadow directly beneath the feet (matching photo!)
  const shGrad = ctx.createRadialGradient(2, 1, 2, 2, 1, 30);
  shGrad.addColorStop(0, 'rgba(32, 22, 14, 0.34)');
  shGrad.addColorStop(0.55, 'rgba(32, 22, 14, 0.16)');
  shGrad.addColorStop(1, 'rgba(32, 22, 14, 0)');
  ctx.fillStyle = shGrad;
  ctx.beginPath();
  ctx.ellipse(2, 1, 32 + walk * 5, 13, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.scale(facingX, 1);
  ctx.translate(0, -bob);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  const drawLeg = (hipX: number, swingVal: number, lift: number, isFar: boolean) => {
    ctx.save();
    ctx.translate(hipX, -58);
    ctx.rotate(swingVal * 0.24);
    ctx.translate(0, -lift * 0.5);

    const isShorts = appearance.pantsStyle === 'shorts';
    const isSkirt = appearance.pantsStyle === 'skirt';

    const pGrad = ctx.createLinearGradient(-8, 0, 8, 0);
    pGrad.addColorStop(0, isFar ? pantsDark : pantsLight);
    pGrad.addColorStop(0.55, isFar ? shadeHex(pants, -14) : pants);
    pGrad.addColorStop(1, pantsDark);

    const sGrad = ctx.createLinearGradient(-6, 0, 6, 0);
    sGrad.addColorStop(0, isFar ? skinMid : skinLight);
    sGrad.addColorStop(1, skinDark);

    if (!isSkirt) {
      // Softly tapered natural trousers with subtle knee bend & wrinkles
      ctx.fillStyle = isShorts ? sGrad : pGrad;
      ctx.beginPath();
      ctx.moveTo(-7.2, 0);
      ctx.lineTo(7.4, 0);
      ctx.quadraticCurveTo(8.0, 24, 6.2, 49);
      ctx.lineTo(-6.2, 49);
      ctx.quadraticCurveTo(-8.2, 24, -7.2, 0);
      ctx.closePath();
      ctx.fill();

      // Subtle trouser edge shade (NO harsh black outline!)
      ctx.strokeStyle = isFar ? 'rgba(28, 22, 18, 0.22)' : 'rgba(28, 22, 18, 0.16)';
      ctx.lineWidth = 1.0;
      ctx.stroke();

      if (isShorts) {
        ctx.fillStyle = pGrad;
        ctx.beginPath();
        ctx.roundRect(-8, -1, 16, 25, 3.5);
        ctx.fill();
      } else {
        // Subtle painted fabric fold lines near knee & ankle
        ctx.strokeStyle = isFar ? 'rgba(0,0,0,0.16)' : 'rgba(0,0,0,0.12)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(-4, 24);
        ctx.quadraticCurveTo(1, 26, 4.5, 23);
        ctx.moveTo(-4.5, 43);
        ctx.quadraticCurveTo(0, 45.5, 4, 43);
        ctx.stroke();
      }
    } else {
      ctx.fillStyle = sGrad;
      ctx.beginPath();
      ctx.roundRect(-5.0, 14, 10, 35, 4.5);
      ctx.fill();
    }

    // Foot + realistic leather sandal / sneaker
    const isSandal = appearance.shoeStyle === 'sandals';
    ctx.save();
    ctx.translate(2.5, 51 - lift * 0.45);
    if (isSandal) {
      // Dark brown sole
      ctx.fillStyle = '#2d221c';
      ctx.beginPath();
      ctx.ellipse(1, 2.5, 10.5, 4.8, 0.08, 0, Math.PI * 2);
      ctx.fill();
      // Exposed heel/toes skin
      ctx.fillStyle = isFar ? skinMid : skin;
      ctx.beginPath();
      ctx.ellipse(1.5, 0.8, 8.8, 3.4, 0.08, 0, Math.PI * 2);
      ctx.fill();
      // Leather strap
      ctx.fillStyle = '#3d2a20';
      ctx.beginPath();
      ctx.roundRect(-2.5, -2.5, 7.6, 5.2, 2);
      ctx.fill();
    } else {
      ctx.fillStyle = shoe;
      ctx.beginPath();
      ctx.ellipse(2, 1.8, 10.8, 4.8, 0.08, 0, Math.PI * 2);
      ctx.fill();
      if (appearance.shoeStyle === 'sneakers') {
        ctx.fillStyle = '#eae6de';
        ctx.fillRect(-7.5, 3.2, 19, 2.2);
      }
    }
    ctx.restore();

    ctx.restore();
  };

  // Far leg
  drawLeg(-5.8, -stride, liftL, true);

  // Relaxed painted arm with tapered wrist & subtle fingers
  const drawArm = (shoulderX: number, swingAngle: number, isFar: boolean, waving: boolean) => {
    ctx.save();
    ctx.translate(shoulderX, -102 + breathe * 0.5);
    const naturalSplay = isFar ? -0.14 : 0.16;
    if (waving) {
      ctx.rotate(-2.1 + Math.sin(time * 9.5) * 0.22);
    } else {
      ctx.rotate(naturalSplay + swingAngle);
    }

    const longSleeve =
      appearance.outfitStyle === 'hoodie' ||
      appearance.outfitStyle === 'jacket' ||
      appearance.outfitStyle === 'blazer' ||
      appearance.outfitStyle === 'suit' ||
      appearance.outfitStyle === 'flannel';

    // Arm skin shading
    const aGrad = ctx.createLinearGradient(-5, 0, 5, 0);
    aGrad.addColorStop(0, isFar ? skinMid : skinLight);
    aGrad.addColorStop(1, skinDark);
    ctx.fillStyle = aGrad;
    ctx.beginPath();
    ctx.moveTo(-4.8, 12);
    ctx.lineTo(4.8, 12);
    ctx.lineTo(3.6, 39);
    ctx.lineTo(-3.6, 39);
    ctx.closePath();
    ctx.fill();

    // Soft subtle hand silhouette
    ctx.beginPath();
    ctx.ellipse(0, 42.5, 4.0, 5.8, 0, 0, Math.PI * 2);
    ctx.fill();
    // Little thumb hint
    ctx.beginPath();
    ctx.ellipse(isFar ? 3.2 : -3.2, 41.5, 1.8, 3.2, isFar ? -0.35 : 0.35, 0, Math.PI * 2);
    ctx.fill();

    // Sleeve
    const slGrad = ctx.createLinearGradient(-7, 0, 7, 0);
    slGrad.addColorStop(0, isFar ? shirtDark : shirtLight);
    slGrad.addColorStop(1, shirtDark);
    ctx.fillStyle = slGrad;
    ctx.beginPath();
    if (longSleeve) {
      ctx.roundRect(-6.2, -3, 12.4, 36, 5.5);
    } else {
      ctx.roundRect(-6.6, -3, 13.2, 20, 6);
    }
    ctx.fill();

    // Soft shadow under sleeve cuff
    ctx.fillStyle = 'rgba(20, 14, 10, 0.2)';
    ctx.fillRect(-4.6, longSleeve ? 32 : 16, 9.2, 3);

    ctx.restore();
  };

  drawArm(-16, armSwing, true, false);

  // Near leg
  drawLeg(5.8, stride, liftR, false);

  // Torso (adult realistic-relaxed Indonesian build matching photo!)
  ctx.save();
  ctx.translate(0, -108 + breathe * 0.5);
  const shoulderW = female ? 15.8 : 19.2;
  const waistW = female ? 13.5 : 16.5;

  if (appearance.pantsStyle === 'skirt') {
    const skGrad = ctx.createLinearGradient(-waistW, 0, waistW, 25);
    skGrad.addColorStop(0, pantsLight);
    skGrad.addColorStop(1, pantsDark);
    ctx.fillStyle = skGrad;
    ctx.beginPath();
    ctx.moveTo(-waistW + 1, 48);
    ctx.lineTo(waistW - 1, 48);
    ctx.lineTo(waistW + 8, 76);
    ctx.lineTo(-waistW - 8, 76);
    ctx.closePath();
    ctx.fill();
  }

  // Soft 3D painted shirt gradient
  const tGrad = ctx.createRadialGradient(-6, 12, 4, 0, 26, 36);
  tGrad.addColorStop(0, shirtLight);
  tGrad.addColorStop(0.55, shirt);
  tGrad.addColorStop(1, shirtDark);
  ctx.fillStyle = tGrad;
  ctx.beginPath();
  ctx.moveTo(-shoulderW, 8);
  ctx.quadraticCurveTo(-shoulderW - 1, -2, -8, -4);
  ctx.lineTo(8, -4);
  ctx.quadraticCurveTo(shoulderW + 1, -2, shoulderW, 8);
  ctx.quadraticCurveTo(waistW + 2, 30, waistW, 52);
  ctx.quadraticCurveTo(0, 56.5, -waistW, 52);
  ctx.quadraticCurveTo(-waistW - 2, 30, -shoulderW, 8);
  ctx.closePath();
  ctx.fill();

  // Subtle fabric ambient shadow at waist & crease
  ctx.strokeStyle = 'rgba(0,0,0,0.14)';
  ctx.lineWidth = 1.1;
  ctx.stroke();

  if (appearance.outfitStyle === 'casual' && !facingBack) {
    // Signature tri-color sporty polo (red top, cream stripe, dark base — matches attached screenshot!)
    ctx.save();
    ctx.clip();
    ctx.fillStyle = 'rgba(182, 48, 52, 0.92)';
    ctx.fillRect(-shoulderW - 4, -8, shoulderW * 2 + 8, 22);
    ctx.fillStyle = 'rgba(242, 232, 214, 0.94)';
    ctx.fillRect(-shoulderW - 4, 14, shoulderW * 2 + 8, 8.5);
    ctx.restore();
  } else if (appearance.outfitStyle === 'batik') {
    ctx.save();
    ctx.clip();
    ctx.fillStyle = 'rgba(242, 184, 75, 0.36)';
    for (let ry = 8; ry <= 46; ry += 10) {
      for (let rx = -12; rx <= 12; rx += 10) {
        ctx.beginPath();
        ctx.moveTo(rx, ry - 3.5);
        ctx.lineTo(rx + 3.5, ry);
        ctx.lineTo(rx, ry + 3.5);
        ctx.lineTo(rx - 3.5, ry);
        ctx.closePath();
        ctx.fill();
      }
    }
    ctx.restore();
  } else if ((appearance.outfitStyle === 'blazer' || appearance.outfitStyle === 'suit') && !facingBack) {
    ctx.fillStyle = '#f2ede3';
    ctx.beginPath();
    ctx.moveTo(-5.5, -2);
    ctx.lineTo(5.5, -2);
    ctx.lineTo(2, 29);
    ctx.lineTo(-2, 29);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#b91c1c';
    ctx.beginPath();
    ctx.moveTo(0, 1);
    ctx.lineTo(2.4, 21);
    ctx.lineTo(0, 26);
    ctx.lineTo(-2.4, 21);
    ctx.closePath();
    ctx.fill();
  }

  // Subtle polo shirt folds near hem
  ctx.strokeStyle = 'rgba(0,0,0,0.16)';
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.moveTo(-9, 44);
  ctx.quadraticCurveTo(0, 47, 10, 43);
  ctx.stroke();

  // Soft collar V-neck / round neck
  if (!facingBack) {
    ctx.fillStyle = skinMid;
    ctx.beginPath();
    ctx.moveTo(-5.8, -4);
    ctx.lineTo(0, 5.5);
    ctx.lineTo(5.8, -4);
    ctx.closePath();
    ctx.fill();
  }

  ctx.restore();

  // Near arm
  drawArm(16, -armSwing, false, isWaving);

  // Tote bag
  if (appearance.accessory === 'tote') {
    ctx.fillStyle = '#e5d7be';
    ctx.beginPath();
    ctx.roundRect(11, -76 + breathe * 0.4, 14, 17, 3);
    ctx.fill();
  }

  // Neck
  ctx.fillStyle = skinMid;
  ctx.beginPath();
  ctx.roundRect(-5, -118 + breathe * 0.6, 10, 12, 3);
  ctx.fill();

  // Head (natural slightly-bowed 2.5D isometric gaze matching photo!)
  ctx.save();
  ctx.translate(facingBack ? 0 : 1.0, -130 + breathe * 0.8);
  if (!facingBack) ctx.rotate(0.06);

  if (appearance.hairStyle === 'long' || appearance.hairStyle === 'wolfcut') {
    ctx.fillStyle = hair;
    ctx.beginPath();
    ctx.roundRect(-13.5, -5, 27, 29, 9);
    ctx.fill();
  } else if (appearance.hairStyle === 'ponytail') {
    ctx.fillStyle = hair;
    ctx.beginPath();
    ctx.ellipse(-11, -3, 6.5, 11.5, 0.35, 0, Math.PI * 2);
    ctx.fill();
  } else if (appearance.hairStyle === 'hijab') {
    ctx.fillStyle = shadeHex(shirt, -12);
    ctx.beginPath();
    ctx.ellipse(0, 2, 16, 17, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Head smooth 3D radial shading
  const hGrad = ctx.createRadialGradient(-4, -5, 2, 0, 0, 14.5);
  hGrad.addColorStop(0, skinLight);
  hGrad.addColorStop(0.65, skin);
  hGrad.addColorStop(1, skinDark);
  ctx.fillStyle = facingBack ? shadeHex(hair, 6) : hGrad;
  ctx.beginPath();
  ctx.ellipse(0, 0, 11.4, 13.0, 0, 0, Math.PI * 2);
  ctx.fill();

  if (!facingBack) {
    // Ears
    ctx.fillStyle = skinMid;
    ctx.beginPath();
    ctx.ellipse(-10.8, 1.5, 2.2, 3.6, -0.1, 0, Math.PI * 2);
    ctx.fill();

    // Subtle soft eyes looking gently downward
    const blink = (time * 0.8 + x * 0.01) % 4.3 > 4.18;
    ctx.fillStyle = '#2d231d';
    if (blink) {
      ctx.fillRect(-1, -0.5, 3, 1);
      ctx.fillRect(4.5, -0.5, 3, 1);
    } else {
      ctx.beginPath();
      ctx.ellipse(0.6, -0.4, 1.3, 1.0, 0, 0, Math.PI * 2);
      ctx.ellipse(6.0, -0.4, 1.3, 1.0, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Soft eyebrows
    ctx.strokeStyle = hair;
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(-1.8, -3.5);
    ctx.lineTo(2.4, -3.8);
    ctx.moveTo(4.2, -3.8);
    ctx.lineTo(8.2, -3.4);
    ctx.stroke();

    // Soft nose bridge highlight & subtle shadow
    ctx.fillStyle = 'rgba(130, 82, 56, 0.32)';
    ctx.beginPath();
    ctx.ellipse(3.6, 3.0, 1.8, 1.3, 0, 0, Math.PI * 2);
    ctx.fill();

    // Gentle expression
    ctx.strokeStyle = 'rgba(115, 58, 48, 0.55)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    if (isTalking && Math.sin(time * 16) > 0) {
      ctx.fillStyle = '#8b3e36';
      ctx.ellipse(3.2, 6.2, 2.4, 1.4, 0, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.arc(3.2, 5.5, 2.2, 0.15, Math.PI - 0.15);
      ctx.stroke();
    }

    // Soft-shaded hair crown with realistic specular sheen
    if (appearance.hairStyle === 'hijab') {
      ctx.fillStyle = shadeHex(shirt, -4);
      ctx.beginPath();
      ctx.arc(0, -1, 13.0, Math.PI * 0.9, Math.PI * 2.1);
      ctx.lineTo(12, 11);
      ctx.quadraticCurveTo(6, 15, -2, 13);
      ctx.closePath();
      ctx.fill();
    } else if (appearance.hairStyle === 'peci') {
      ctx.fillStyle = '#1f1d1b';
      ctx.beginPath();
      ctx.roundRect(-11.8, -15, 23.6, 10.5, 3.5);
      ctx.fill();
    } else {
      const hrGrad = ctx.createRadialGradient(-3, -11, 2, 0, -7, 15);
      hrGrad.addColorStop(0, hairLight);
      hrGrad.addColorStop(0.65, hair);
      hrGrad.addColorStop(1, shadeHex(hair, -18));
      ctx.fillStyle = hrGrad;
      ctx.beginPath();
      ctx.moveTo(-11.6, -1.5);
      ctx.quadraticCurveTo(-13.2, -15.5, 0.8, -15.2);
      ctx.quadraticCurveTo(13, -14.5, 11.4, -2.5);
      ctx.quadraticCurveTo(6.2, -7.8, 0.2, -6.5);
      ctx.quadraticCurveTo(-5.8, -9.0, -11.6, -1.5);
      ctx.closePath();
      ctx.fill();
    }

    if (appearance.accessory === 'glasses' || appearance.accessory === 'sunglasses') {
      ctx.strokeStyle = 'rgba(28, 24, 22, 0.78)';
      ctx.lineWidth = 1.4;
      ctx.fillStyle = appearance.accessory === 'sunglasses' ? 'rgba(18, 24, 28, 0.8)' : 'rgba(255,255,255,0.22)';
      ctx.beginPath();
      ctx.roundRect(-2, -3.2, 4.8, 4.0, 1.2);
      ctx.roundRect(3.8, -3.2, 4.8, 4.0, 1.2);
      ctx.fill();
      ctx.stroke();
    } else if (appearance.accessory === 'cap') {
      ctx.fillStyle = '#c83e37';
      ctx.beginPath();
      ctx.arc(0, -6.0, 12.2, Math.PI, 0);
      ctx.lineTo(17, -5.0);
      ctx.lineTo(-11.5, -6.0);
      ctx.closePath();
      ctx.fill();
    }
  } else {
    ctx.fillStyle = appearance.hairStyle === 'hijab' ? shadeHex(shirt, -8) : hair;
    ctx.beginPath();
    ctx.ellipse(0, -1, 12.0, 13.4, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
  ctx.restore();
}

/**
 * Animated cute sitting Indonesian kampung cat with soft fur shading & wagging tail
 */
export function drawKampungCat(ctx: CanvasRenderingContext2D, x: number, y: number, time: number, scale = 0.72): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  const sh = ctx.createRadialGradient(2, 2, 1, 2, 2, 20);
  sh.addColorStop(0, 'rgba(30, 22, 14, 0.30)');
  sh.addColorStop(1, 'rgba(30, 22, 14, 0)');
  ctx.fillStyle = sh;
  ctx.beginPath();
  ctx.ellipse(2, 2, 20, 7.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Tail wag
  ctx.fillStyle = '#d4a36d';
  const wag = Math.sin(time * 4.2) * 6;
  ctx.beginPath();
  ctx.moveTo(10, -4);
  ctx.quadraticCurveTo(22, -10 + wag, 20, -20 + wag * 0.6);
  ctx.quadraticCurveTo(16, -21 + wag * 0.6, 15, -12 + wag * 0.5);
  ctx.lineTo(8, -2);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#e5bf91';
  ctx.beginPath();
  ctx.ellipse(0, -6, 13, 9, 0.1, 0, Math.PI * 2);
  ctx.fill();

  const headBob = Math.sin(time * 2.2) * 0.9;
  ctx.fillStyle = '#edd0a8';
  ctx.beginPath();
  ctx.arc(-9, -15 + headBob, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-15, -20 + headBob);
  ctx.lineTo(-14, -27 + headBob);
  ctx.lineTo(-9, -22 + headBob);
  ctx.moveTo(-7, -22 + headBob);
  ctx.lineTo(-3, -27 + headBob);
  ctx.lineTo(-2, -19 + headBob);
  ctx.fill();

  ctx.fillStyle = '#2b221c';
  ctx.beginPath();
  ctx.arc(-12, -15 + headBob, 1.15, 0, Math.PI * 2);
  ctx.arc(-7, -15 + headBob, 1.15, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

/**
 * Glossy realistic colorful Indonesian traffic vehicles (Angkot, MPV/Sedan, Motor Matic)
 * with metallic painted gradients, sky-reflective windows, spinning alloy wheels,
 * glowing headlights/taillights, and soft blurred ground shadows!
 */
export function drawIsoTrafficVehicle(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  angleRad: number,
  kind: 'angkot' | 'car' | 'motor',
  color: string,
  accentColor = '#fef08a',
  time = 0,
  scale = 0.88
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  const flip = Math.cos(angleRad) < 0 ? -1 : 1;
  const tilt = Math.atan2(Math.sin(angleRad) * flip, Math.abs(Math.cos(angleRad)));
  ctx.scale(flip, 1);
  ctx.rotate(tilt * 0.92);

  // Soft blurred ambient asphalt shadow
  const vSh = ctx.createRadialGradient(2, 14, 4, 2, 14, kind === 'motor' ? 30 : 68);
  vSh.addColorStop(0, 'rgba(10, 10, 14, 0.42)');
  vSh.addColorStop(0.65, 'rgba(10, 10, 14, 0.22)');
  vSh.addColorStop(1, 'rgba(10, 10, 14, 0)');
  ctx.fillStyle = vSh;
  ctx.beginPath();
  ctx.ellipse(2, 14, kind === 'motor' ? 30 : 68, kind === 'motor' ? 10 : 20, 0, 0, Math.PI * 2);
  ctx.fill();

  // Gentle engine suspension bounce
  const bounce = Math.sin(time * 22) * 0.7;
  ctx.translate(0, bounce);

  const bodyLight = shadeHex(color, 44);
  const bodyDark = shadeHex(color, -38);
  const bGrad = ctx.createLinearGradient(0, -48, 0, 10);
  bGrad.addColorStop(0, bodyLight);
  bGrad.addColorStop(0.55, color);
  bGrad.addColorStop(1, bodyDark);

  const drawWheel = (wx: number, wy: number, r: number) => {
    ctx.save();
    ctx.translate(wx, wy);
    ctx.fillStyle = '#1b1d20';
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
    // Alloy rim
    ctx.fillStyle = '#cfd6de';
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.56, 0, Math.PI * 2);
    ctx.fill();
    // Rotating spokes
    ctx.rotate(time * 12);
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 1.6;
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * -r * 0.5, Math.sin(a) * -r * 0.5);
      ctx.lineTo(Math.cos(a) * r * 0.5, Math.sin(a) * r * 0.5);
      ctx.stroke();
    }
    ctx.restore();
  };

  if (kind === 'angkot') {
    // Classic colorful glossy Indonesian Angkot
    ctx.fillStyle = bGrad;
    ctx.beginPath();
    ctx.roundRect(-54, -40, 108, 46, 10);
    ctx.fill();

    // Rounded cream roof + metallic luggage trim
    const roofGrad = ctx.createLinearGradient(0, -48, 0, -34);
    roofGrad.addColorStop(0, '#fffdf6');
    roofGrad.addColorStop(1, '#dfd6c2');
    ctx.fillStyle = roofGrad;
    ctx.beginPath();
    ctx.roundRect(-50, -46, 98, 11, 5);
    ctx.fill();

    // Bright colored racing stripe
    ctx.fillStyle = accentColor;
    ctx.fillRect(-53, -13, 106, 6.5);

    // Glossy sky-reflective windows
    const winGrad = ctx.createLinearGradient(0, -35, 0, -18);
    winGrad.addColorStop(0, '#e0f2fe');
    winGrad.addColorStop(0.45, '#7dd3fc');
    winGrad.addColorStop(1, '#0284c7');
    ctx.fillStyle = winGrad;
    [
      [-42, 22],
      [-14, 24],
      [16, 26],
    ].forEach(([wx, ww]) => {
      ctx.beginPath();
      ctx.roundRect(wx, -34, ww, 16, 3);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.42)';
      ctx.fillRect(wx + 3, -32, 5, 11);
      ctx.fillStyle = winGrad;
    });

    // Warm headlight cone & ruby brake light
    const hl = ctx.createRadialGradient(54, -6, 1, 66, -6, 22);
    hl.addColorStop(0, 'rgba(254, 249, 195, 0.9)');
    hl.addColorStop(1, 'rgba(254, 249, 195, 0)');
    ctx.fillStyle = hl;
    ctx.beginPath();
    ctx.arc(58, -6, 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fef9c3';
    ctx.beginPath();
    ctx.roundRect(50, -12, 5, 8, 2);
    ctx.fill();
    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.roundRect(-55, -14, 4, 9, 2);
    ctx.fill();

    // Bumpers
    ctx.fillStyle = '#334155';
    ctx.beginPath();
    ctx.roundRect(-57, 1, 14, 6, 3);
    ctx.roundRect(45, 1, 12, 6, 3);
    ctx.fill();

    drawWheel(-31, 8, 11.5);
    drawWheel(32, 8, 11.5);
  } else if (kind === 'car') {
    // Sleek glossy modern Indonesian hatchback/MPV
    ctx.fillStyle = bGrad;
    ctx.beginPath();
    ctx.moveTo(-48, 2);
    ctx.lineTo(-48, -16);
    ctx.quadraticCurveTo(-46, -24, -30, -24);
    ctx.lineTo(-18, -42);
    ctx.quadraticCurveTo(0, -45, 22, -41);
    ctx.lineTo(35, -23);
    ctx.quadraticCurveTo(50, -20, 50, -5);
    ctx.lineTo(50, 3);
    ctx.closePath();
    ctx.fill();

    // Metallic highlight stripe along doors
    ctx.fillStyle = 'rgba(255,255,255,0.22)';
    ctx.beginPath();
    ctx.roundRect(-42, -14, 86, 4.5, 2);
    ctx.fill();

    // Reflective glass cabin
    const gGrad = ctx.createLinearGradient(0, -39, 0, -22);
    gGrad.addColorStop(0, '#f0f9ff');
    gGrad.addColorStop(0.55, '#60a5fa');
    gGrad.addColorStop(1, '#1e3a8a');
    ctx.fillStyle = gGrad;
    ctx.beginPath();
    ctx.moveTo(-21, -23);
    ctx.lineTo(-12, -37);
    ctx.lineTo(20, -37);
    ctx.lineTo(30, -23);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.38)';
    ctx.beginPath();
    ctx.moveTo(-10, -36);
    ctx.lineTo(-2, -36);
    ctx.lineTo(-9, -24);
    ctx.lineTo(-17, -24);
    ctx.closePath();
    ctx.fill();

    // Headlight glow & taillight
    ctx.fillStyle = '#fef08a';
    ctx.beginPath();
    ctx.roundRect(45, -12, 6, 6, 2);
    ctx.fill();
    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.roundRect(-49, -15, 5, 8, 2);
    ctx.fill();

    drawWheel(-28, 7, 10.8);
    drawWheel(29, 7, 10.8);
  } else {
    // Colorful glossy Motor Matic with realistic helmeted rider
    ctx.fillStyle = bGrad;
    ctx.beginPath();
    ctx.moveTo(-22, -10);
    ctx.quadraticCurveTo(-18, -22, 0, -18);
    ctx.lineTo(14, -28);
    ctx.lineTo(23, -10);
    ctx.lineTo(16, 1);
    ctx.lineTo(-16, 1);
    ctx.closePath();
    ctx.fill();

    // Rider jacket
    ctx.fillStyle = '#0f766e';
    ctx.beginPath();
    ctx.roundRect(-10, -45, 17, 27, 7);
    ctx.fill();
    // Rider arm gripping handlebar
    ctx.fillStyle = '#0d9488';
    ctx.beginPath();
    ctx.moveTo(-1, -40);
    ctx.lineTo(14, -30);
    ctx.lineTo(12, -25);
    ctx.lineTo(-3, -34);
    ctx.closePath();
    ctx.fill();

    // Glossy helmet with dark visor
    const hmGrad = ctx.createRadialGradient(-3, -55, 2, 0, -52, 10);
    hmGrad.addColorStop(0, '#ffffff');
    hmGrad.addColorStop(1, '#cbd5e1');
    ctx.fillStyle = hmGrad;
    ctx.beginPath();
    ctx.arc(-1, -52, 9.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1e293b';
    ctx.beginPath();
    ctx.roundRect(1, -55, 8, 5, 2);
    ctx.fill();

    // Headlight beam
    ctx.fillStyle = '#fef9c3';
    ctx.beginPath();
    ctx.arc(21, -18, 4.2, 0, Math.PI * 2);
    ctx.fill();

    drawWheel(-15, 3, 8.2);
    drawWheel(16, 3, 8.2);
  }

  ctx.restore();
}
