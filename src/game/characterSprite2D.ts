import { CharacterAppearance } from './types';

export interface SpriteDrawOptions {
  x: number;
  y: number; // feet baseline in canvas pixels
  scale: number;
  facing: 1 | -1; // 1 = right, -1 = left
  speedRatio: number; // 0 idle .. 1 walking/running
  time: number;
  waveTimer?: number;
  isTalking?: boolean;
  isRiding?: boolean;
  appearance: CharacterAppearance;
  seedOffset?: number;
}

const INK = '#2b1c15';

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.lineTo(x + w - rad, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
  ctx.lineTo(x + w, y + h - rad);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
  ctx.lineTo(x + rad, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
  ctx.lineTo(x, y + rad);
  ctx.quadraticCurveTo(x, y, x + rad, y);
  ctx.closePath();
}

function drawShoe(
  ctx: CanvasRenderingContext2D,
  shoeColor: string,
  shoeStyle: string
) {
  ctx.fillStyle = shoeColor;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  if (shoeStyle === 'boots') {
    roundRect(ctx, -8, -11, 20, 14, 5);
  } else if (shoeStyle === 'sandals') {
    roundRect(ctx, -7, -4, 19, 7, 3);
  } else {
    roundRect(ctx, -7, -7, 21, 10, 5);
  }
  ctx.fill();
  ctx.stroke();

  // Sole accent
  if (shoeStyle !== 'sandals') {
    ctx.fillStyle = '#f5f1e8';
    ctx.beginPath();
    ctx.moveTo(-6, 1.5);
    ctx.lineTo(13, 1.5);
    ctx.lineWidth = 2.2;
    ctx.strokeStyle = '#f5f1e8';
    ctx.stroke();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
  }
}

function drawLeg(
  ctx: CanvasRenderingContext2D,
  hipX: number,
  hipY: number,
  angle: number,
  kneeBend: number,
  pantsColor: string,
  skinColor: string,
  pantsStyle: string,
  shoeColor: string,
  shoeStyle: string
) {
  ctx.save();
  ctx.translate(hipX, hipY);
  ctx.rotate(angle);

  // Thigh
  const thighLen = 22;
  const thighColor = pantsStyle === 'skirt' ? skinColor : pantsColor;
  ctx.fillStyle = thighColor;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.5;
  roundRect(ctx, -6.5, -2, 13, thighLen + 4, 6);
  ctx.fill();
  ctx.stroke();

  // Cargo pocket
  if (pantsStyle === 'cargo') {
    ctx.fillStyle = '#00000018';
    roundRect(ctx, -5, 8, 9, 8, 2);
    ctx.fill();
  }

  // Knee pivot -> Calf
  ctx.translate(0, thighLen);
  ctx.rotate(kneeBend);
  const calfLen = 20;
  const calfColor = pantsStyle === 'shorts' || pantsStyle === 'skirt' ? skinColor : pantsColor;
  ctx.fillStyle = calfColor;
  roundRect(ctx, -5.8, -2, 11.6, calfLen + 2, 5);
  ctx.fill();
  ctx.stroke();

  // Ankle -> Shoe
  ctx.translate(0, calfLen);
  drawShoe(ctx, shoeColor, shoeStyle);

  ctx.restore();
}

function drawArm(
  ctx: CanvasRenderingContext2D,
  shX: number,
  shY: number,
  angle: number,
  elbowBend: number,
  shirtColor: string,
  skinColor: string,
  longSleeve: boolean,
  hasWatch: boolean
) {
  ctx.save();
  ctx.translate(shX, shY);
  ctx.rotate(angle);

  ctx.fillStyle = longSleeve || shirtColor ? shirtColor : skinColor;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.4;
  roundRect(ctx, -5.5, -3, 11, 20, 5.5);
  ctx.fill();
  ctx.stroke();

  ctx.translate(0, 16);
  ctx.rotate(elbowBend);
  ctx.fillStyle = longSleeve ? shirtColor : skinColor;
  roundRect(ctx, -4.8, -2, 9.6, 17, 4.8);
  ctx.fill();
  ctx.stroke();

  if (hasWatch) {
    ctx.fillStyle = '#e5b54b';
    roundRect(ctx, -5.2, 9.5, 10.4, 3.8, 1.5);
    ctx.fill();
    ctx.stroke();
  }

  // Cute comic hand
  ctx.fillStyle = skinColor;
  ctx.beginPath();
  ctx.arc(0, 16, 5.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.restore();
}

function drawHairBack(
  ctx: CanvasRenderingContext2D,
  hairStyle: string,
  hairColor: string,
  sway: number
) {
  ctx.fillStyle = hairColor;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.4;

  if (hairStyle === 'long') {
    ctx.beginPath();
    ctx.moveTo(-22, -6);
    ctx.quadraticCurveTo(-28 + sway, 18, -20 + sway, 32);
    ctx.quadraticCurveTo(0, 38, 16, 26);
    ctx.lineTo(14, -8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (hairStyle === 'ponytail') {
    ctx.save();
    ctx.translate(-17, -4);
    ctx.rotate(0.35 + sway * 0.04);
    ctx.beginPath();
    ctx.ellipse(-9, 8, 11, 6.5, -0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  } else if (hairStyle === 'hijab') {
    ctx.fillStyle = '#d96b83';
    ctx.beginPath();
    ctx.moveTo(-21, -18);
    ctx.quadraticCurveTo(-26, 6, -21, 24);
    ctx.quadraticCurveTo(0, 31, 22, 20);
    ctx.quadraticCurveTo(22, 4, 17, -16);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (hairStyle === 'bob') {
    ctx.beginPath();
    roundRect(ctx, -23, -10, 38, 28, 12);
    ctx.fill();
    ctx.stroke();
  }
}

function drawHairTop(
  ctx: CanvasRenderingContext2D,
  hairStyle: string,
  hairColor: string
) {
  ctx.fillStyle = hairColor;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.5;

  if (hairStyle === 'peci') {
    // Classic velvet Indonesian peci
    ctx.fillStyle = '#1f2226';
    roundRect(ctx, -18, -29, 36, 15, 5);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#f2b84b';
    ctx.fillRect(-15, -18, 30, 2);
    return;
  }

  if (hairStyle === 'hijab') {
    ctx.fillStyle = '#e4859a';
    ctx.beginPath();
    ctx.arc(-1, -4, 21.5, Math.PI * 0.85, Math.PI * 2.1);
    ctx.quadraticCurveTo(19, 10, 10, 12);
    ctx.quadraticCurveTo(-1, -12, -16, 4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    return;
  }

  if (hairStyle === 'pompadour') {
    ctx.beginPath();
    ctx.moveTo(-18, -6);
    ctx.quadraticCurveTo(-22, -26, 2, -28);
    ctx.quadraticCurveTo(24, -30, 22, -14);
    ctx.quadraticCurveTo(10, -16, 2, -12);
    ctx.quadraticCurveTo(-10, -12, -18, -6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    return;
  }

  if (hairStyle === 'curly') {
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath();
      ctx.arc(i * 7, -19 + Math.abs(i) * 2.5, 9.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    return;
  }

  if (hairStyle === 'wolfcut') {
    ctx.beginPath();
    ctx.moveTo(-22, 12);
    ctx.quadraticCurveTo(-24, -22, 0, -25);
    ctx.quadraticCurveTo(22, -22, 20, -6);
    ctx.lineTo(12, -10);
    ctx.lineTo(6, -6);
    ctx.lineTo(-4, -12);
    ctx.lineTo(-14, 14);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    return;
  }

  // Default smooth parted / short / bob / long / ponytail bangs
  ctx.beginPath();
  ctx.arc(-1, -6, 20, Math.PI * 0.96, Math.PI * 2.02);
  ctx.quadraticCurveTo(18, -4, 11, -9);
  ctx.quadraticCurveTo(0, -14, -11, -6);
  ctx.quadraticCurveTo(-19, -2, -20.5, -4);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
}

export function drawComicCharacter(ctx: CanvasRenderingContext2D, opts: SpriteDrawOptions) {
  const {
    x,
    y,
    scale,
    facing,
    speedRatio,
    time,
    waveTimer = 0,
    isTalking = false,
    isRiding = false,
    appearance,
    seedOffset = 0,
  } = opts;

  const t = time + seedOffset;
  const walkAmt = Math.min(1, speedRatio);
  const stridePhase = t * (walkAmt > 0.05 ? 9.5 : 2.2);

  // Squash & stretch + bouncy walk bob!
  const bob = isRiding
    ? Math.sin(t * 14) * (walkAmt > 0.05 ? 1.8 : 0.4)
    : walkAmt > 0.05
      ? -Math.abs(Math.sin(stridePhase)) * 7.5 * walkAmt
      : Math.sin(t * 2.4) * 2.2;

  const squashX = 1 + (walkAmt > 0.05 ? Math.sin(stridePhase * 2) * 0.025 : Math.sin(t * 2.4) * 0.01);
  const squashY = 1 - (walkAmt > 0.05 ? Math.sin(stridePhase * 2) * 0.025 : Math.sin(t * 2.4) * 0.01);

  const legSwing = isRiding ? -0.45 : Math.sin(stridePhase) * 0.56 * walkAmt;
  const legKneeF = isRiding ? 0.85 : Math.max(0, Math.sin(stridePhase + 0.7)) * 0.42 * walkAmt;
  const legKneeB = isRiding ? 0.85 : Math.max(0, -Math.sin(stridePhase + 0.7)) * 0.42 * walkAmt;

  const armSwing = isRiding ? -0.65 : -Math.sin(stridePhase) * 0.55 * walkAmt;
  const waving = waveTimer > 0;
  const frontArmAngle = waving ? -2.25 + Math.sin(t * 14) * 0.35 : -armSwing;
  const frontElbow = waving ? -0.45 + Math.sin(t * 14) * 0.25 : isRiding ? -0.4 : -0.18 - Math.abs(armSwing) * 0.25;

  const longSleeve = ['hoodie', 'jacket', 'flannel', 'blazer', 'suit'].includes(appearance.outfitStyle);
  const pantsStyle = appearance.pantsStyle || 'slim';
  const shoeStyle = appearance.shoeStyle || 'sneakers';
  const accessory = appearance.accessory || 'none';
  const isFemale = appearance.gender === 'female';

  // Soft ground shadow ellipse
  ctx.save();
  ctx.fillStyle = 'rgba(28, 22, 16, 0.24)';
  ctx.beginPath();
  ctx.ellipse(x, y + 2, 22 * scale, 6.5 * scale, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.save();
  ctx.translate(x, y + bob * scale);
  ctx.scale(facing * scale * squashX, scale * squashY);

  // Back Arm
  drawArm(ctx, -6, -78, armSwing, -0.22, appearance.shirtColor, appearance.skinColor, longSleeve, false);

  // Back Leg
  drawLeg(ctx, -5, -43, -legSwing, legKneeB, appearance.pantsColor, appearance.skinColor, pantsStyle, appearance.shoeColor, shoeStyle);

  // Skirt hem if skirt
  if (pantsStyle === 'skirt') {
    ctx.fillStyle = appearance.pantsColor;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(-13, -48);
    ctx.lineTo(13, -48);
    ctx.lineTo(18, -26);
    ctx.lineTo(-18, -26);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // Front Leg
  drawLeg(ctx, 5, -43, legSwing, legKneeF, appearance.pantsColor, appearance.skinColor, pantsStyle, appearance.shoeColor, shoeStyle);

  // Torso (Comic rounded body with distinct outfit styling!)
  ctx.save();
  ctx.translate(0, -44);
  ctx.rotate(walkAmt * 0.06);

  ctx.fillStyle = appearance.shirtColor;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.6;
  const tw = isFemale ? 27 : 31;
  roundRect(ctx, -tw / 2, -40, tw, 42, 10);
  ctx.fill();
  ctx.stroke();

  // Outfit details (batik stripes, suit tie, hoodie pocket, flannel grid, collar!)
  if (appearance.outfitStyle === 'batik') {
    ctx.fillStyle = 'rgba(242, 184, 75, 0.55)';
    for (let dy = -30; dy <= -8; dy += 8) {
      ctx.beginPath();
      ctx.arc(-6, dy, 2.4, 0, Math.PI * 2);
      ctx.arc(4, dy + 3, 2.1, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (appearance.outfitStyle === 'suit' || appearance.outfitStyle === 'blazer') {
    ctx.fillStyle = '#f7f4ec';
    ctx.beginPath();
    ctx.moveTo(-6, -40);
    ctx.lineTo(6, -40);
    ctx.lineTo(1, -18);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Red/gold tie
    ctx.fillStyle = appearance.outfitStyle === 'suit' ? '#c93832' : '#f2b84b';
    ctx.beginPath();
    ctx.moveTo(-2, -37);
    ctx.lineTo(3, -37);
    ctx.lineTo(4, -20);
    ctx.lineTo(0.5, -15);
    ctx.lineTo(-3, -20);
    ctx.closePath();
    ctx.fill();
  } else if (appearance.outfitStyle === 'hoodie') {
    ctx.fillStyle = 'rgba(0,0,0,0.14)';
    roundRect(ctx, -9, -15, 19, 10, 4);
    ctx.fill();
    ctx.strokeStyle = '#f5f1e8';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-3, -38);
    ctx.lineTo(-3, -27);
    ctx.moveTo(4, -38);
    ctx.lineTo(4, -27);
    ctx.stroke();
  } else if (appearance.outfitStyle === 'flannel') {
    ctx.strokeStyle = 'rgba(255,255,255,0.28)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-12, -26);
    ctx.lineTo(12, -26);
    ctx.moveTo(-12, -14);
    ctx.lineTo(12, -14);
    ctx.moveTo(0, -39);
    ctx.lineTo(0, -3);
    ctx.stroke();
  }

  // Cel highlight strip on chest
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  roundRect(ctx, 2, -36, 7, 32, 4);
  ctx.fill();

  // Tote bag accessory
  if (accessory === 'tote') {
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-4, -38);
    ctx.lineTo(-9, -6);
    ctx.stroke();
    ctx.fillStyle = '#efe5d0';
    roundRect(ctx, -18, -10, 16, 17, 4);
    ctx.fill();
    ctx.stroke();
  }

  // Neck
  ctx.fillStyle = appearance.skinColor;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.4;
  roundRect(ctx, -5, -49, 10, 13, 4);
  ctx.fill();
  ctx.stroke();

  // Head
  const headTilt = isTalking ? Math.sin(t * 9) * 0.08 : Math.sin(t * 1.9) * 0.03;
  ctx.save();
  ctx.translate(0, -64);
  ctx.rotate(headTilt);

  // Back Hair
  drawHairBack(ctx, appearance.hairStyle, appearance.hairColor, Math.sin(t * 4.5) * (walkAmt * 3 + 0.8));

  // Face circle (oversized charming comic proportion!)
  ctx.fillStyle = appearance.skinColor;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.ellipse(0, 0, 19.5, 19, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Ear
  ctx.fillStyle = appearance.skinColor;
  ctx.beginPath();
  ctx.arc(-16, 2, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Rosy comic cheeks
  ctx.fillStyle = 'rgba(235, 118, 125, 0.34)';
  ctx.beginPath();
  ctx.ellipse(2, 6, 4.5, 2.6, 0, 0, Math.PI * 2);
  ctx.ellipse(15, 5.5, 3.2, 2.2, 0, 0, Math.PI * 2);
  ctx.fill();

  // Eyes (with natural periodic blinking!)
  const blink = (t * 0.85) % 4.1 > 3.94;
  if (blink) {
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(2, -1);
    ctx.lineTo(8, -1);
    ctx.moveTo(12, -1);
    ctx.lineTo(17, -1);
    ctx.stroke();
  } else {
    [5, 14].forEach((ex) => {
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.ellipse(ex, -1.5, 3.6, 4.2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.6;
      ctx.stroke();
      // Pupil
      ctx.fillStyle = INK;
      ctx.beginPath();
      ctx.arc(ex + 1.1, -1.2, 2.0, 0, Math.PI * 2);
      ctx.fill();
      // Eye sparkle
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(ex + 1.8, -2.5, 0.9, 0, Math.PI * 2);
      ctx.fill();
    });
  }

  // Eyebrows
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.1;
  ctx.beginPath();
  ctx.moveTo(2, -8);
  ctx.quadraticCurveTo(5, -10.5, 8.5, -8.5);
  ctx.moveTo(11.5, -8.5);
  ctx.quadraticCurveTo(14.5, -10.5, 17, -8.5);
  ctx.stroke();

  // Nose
  ctx.beginPath();
  ctx.moveTo(12, 0.5);
  ctx.quadraticCurveTo(14.5, 3.5, 11.5, 4.5);
  ctx.stroke();

  // Expressive Mouth (talking animation or happy smile!)
  if (isTalking && Math.sin(t * 14) > 0) {
    ctx.fillStyle = '#9c3b3c';
    ctx.beginPath();
    ctx.ellipse(9.5, 8.5, 4.2, 3.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else {
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(9, 6.2, 5.2, 0.18, Math.PI * 0.78);
    ctx.stroke();
  }

  // Glasses / Sunglasses
  if (accessory === 'glasses' || accessory === 'sunglasses') {
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.fillStyle = accessory === 'sunglasses' ? 'rgba(20,24,28,0.86)' : 'rgba(255,255,255,0.22)';
    roundRect(ctx, 0.5, -6, 9, 8.2, 2.5);
    ctx.fill();
    ctx.stroke();
    roundRect(ctx, 10.5, -6, 8, 8.2, 2.5);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-16, -2);
    ctx.lineTo(0.5, -2);
    ctx.stroke();
  }

  // Top Hair
  drawHairTop(ctx, appearance.hairStyle, appearance.hairColor);

  // Cap accessory
  if (accessory === 'cap') {
    ctx.fillStyle = '#146b5c';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(-1, -10, 19.5, Math.PI, Math.PI * 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Visor
    ctx.beginPath();
    ctx.moveTo(8, -10);
    ctx.quadraticCurveTo(26, -12, 29, -6);
    ctx.quadraticCurveTo(20, -5, 8, -7);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  ctx.restore(); // end head
  ctx.restore(); // end torso

  // Front Arm
  drawArm(ctx, 3, -78, frontArmAngle, frontElbow, appearance.shirtColor, appearance.skinColor, longSleeve, accessory === 'watch');

  ctx.restore();
}

export function drawComicVehicle(
  ctx: CanvasRenderingContext2D,
  vehicleId: string,
  x: number,
  y: number,
  scale: number,
  facing: 1 | -1,
  speedRatio: number,
  time: number,
  rider: CharacterAppearance
) {
  const wheelSpin = speedRatio > 0.05 ? time * 16 : 0;
  const bounce = speedRatio > 0.05 ? Math.sin(time * 22) * 1.4 : 0;

  // Shadow
  ctx.save();
  ctx.fillStyle = 'rgba(28,22,16,0.26)';
  ctx.beginPath();
  ctx.ellipse(x, y + 3, (vehicleId.startsWith('mobil') ? 66 : 44) * scale, 8 * scale, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  const drawWheel = (wx: number, wy: number, r: number, rimColor = '#d4d8dc') => {
    ctx.save();
    ctx.translate(wx, wy);
    ctx.rotate(wheelSpin);
    ctx.fillStyle = '#25292e';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = rimColor;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.56, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.8;
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(a) * r * 0.55, Math.sin(a) * r * 0.55);
      ctx.stroke();
    }
    ctx.restore();
  };

  if (vehicleId.startsWith('mobil')) {
    const colorMap: Record<string, string> = {
      mobil_city: '#f2f0ea',
      mobil_suv: '#2b4752',
      mobil_sport: '#e2b24e',
    };
    const bodyCol = colorMap[vehicleId] || '#f2f0ea';
    const isSport = vehicleId === 'mobil_sport';
    const isSuv = vehicleId === 'mobil_suv';

    ctx.save();
    ctx.translate(x, y + bounce * scale);
    ctx.scale(facing * scale, scale);

    // Body silhouette
    ctx.fillStyle = bodyCol;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-64, -18);
    ctx.lineTo(-64, isSport ? -38 : -44);
    ctx.quadraticCurveTo(-56, isSuv ? -74 : isSport ? -62 : -68, -28, isSuv ? -76 : isSport ? -60 : -72);
    ctx.lineTo(isSuv ? 28 : 16, isSuv ? -76 : isSport ? -60 : -72);
    ctx.quadraticCurveTo(38, -50, 56, -42);
    ctx.quadraticCurveTo(68, -36, 66, -18);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Tinted glass cabin
    ctx.fillStyle = '#335d73';
    ctx.beginPath();
    ctx.moveTo(-42, -44);
    ctx.lineTo(-26, isSuv ? -69 : isSport ? -56 : -65);
    ctx.lineTo(isSuv ? 24 : 12, isSuv ? -69 : isSport ? -56 : -65);
    ctx.lineTo(30, -44);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Glossy window highlight
    ctx.fillStyle = 'rgba(255,255,255,0.28)';
    ctx.beginPath();
    ctx.moveTo(-18, -66);
    ctx.lineTo(-6, -66);
    ctx.lineTo(-14, -46);
    ctx.lineTo(-26, -46);
    ctx.closePath();
    ctx.fill();

    // Headlight & tail light
    ctx.fillStyle = '#fff3b8';
    roundRect(ctx, 56, -34, 9, 8, 3);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#e04f43';
    roundRect(ctx, -64, -36, 7, 10, 2);
    ctx.fill();
    ctx.stroke();

    if (isSport) {
      ctx.fillStyle = '#1f262c';
      roundRect(ctx, -66, -54, 18, 6, 2);
      ctx.fill();
      ctx.stroke();
    }

    drawWheel(-38, -16, 17, isSport ? '#e2b24e' : '#dfe4e8');
    drawWheel(38, -16, 17, isSport ? '#e2b24e' : '#dfe4e8');
    ctx.restore();
    return;
  }

  // Two-wheelers (Sepeda, Motor Matic, Motor Sport) with visible animated rider!
  drawComicCharacter(ctx, {
    x: x - facing * 4 * scale,
    y: y - 16 * scale + bounce * scale,
    scale: scale * 0.92,
    facing,
    speedRatio: speedRatio * 0.3,
    time,
    isRiding: true,
    appearance: rider,
  });

  ctx.save();
  ctx.translate(x, y + bounce * scale);
  ctx.scale(facing * scale, scale);

  const isBike = vehicleId === 'sepeda';
  const isSportMoto = vehicleId === 'motor_sport';
  const col = isBike ? '#2b7a69' : isSportMoto ? '#24303a' : '#c94338';

  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;

  if (isBike) {
    ctx.beginPath();
    ctx.moveTo(-28, -14);
    ctx.lineTo(-4, -34);
    ctx.lineTo(18, -32);
    ctx.lineTo(28, -14);
    ctx.moveTo(-4, -34);
    ctx.lineTo(0, -14);
    ctx.moveTo(18, -32);
    ctx.lineTo(14, -46);
    ctx.strokeStyle = col;
    ctx.lineWidth = 4.5;
    ctx.stroke();
    drawWheel(-28, -14, 14, '#e6e8eb');
    drawWheel(28, -14, 14, '#e6e8eb');
  } else {
    // Motorcycle body
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.moveTo(-36, -24);
    ctx.quadraticCurveTo(-24, -40, 2, -32);
    ctx.lineTo(22, -48);
    ctx.quadraticCurveTo(36, -42, 34, -22);
    ctx.lineTo(-26, -18);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Seat
    ctx.fillStyle = '#25292e';
    roundRect(ctx, -26, -40, 30, 8, 4);
    ctx.fill();
    ctx.stroke();
    // Headlight
    ctx.fillStyle = '#fff3b8';
    ctx.beginPath();
    ctx.arc(32, -38, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    drawWheel(-28, -14, 15, isSportMoto ? '#f2b84b' : '#dfe4e8');
    drawWheel(28, -14, 15, isSportMoto ? '#f2b84b' : '#dfe4e8');
  }
  ctx.restore();
}
