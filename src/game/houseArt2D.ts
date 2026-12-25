import { getHouseTier } from './data';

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

/**
 * Draws the player's upgraded 2D comic house onto the central lawn slot of Desa Sukamaju.
 * Visually evolves from Lv.1 Kontrakan 3 Petak to Lv.5 Villa Mewah CEO with pool!
 */
export function drawPlayerHouse2D(
  ctx: CanvasRenderingContext2D,
  cx: number,
  baseY: number,
  scale: number,
  houseLevel: number,
  isNight: boolean
) {
  const tier = getHouseTier(houseLevel);
  ctx.save();
  ctx.translate(cx, baseY);
  ctx.scale(scale, scale);

  const w = 190 + houseLevel * 22;
  const h = houseLevel >= 4 ? 175 : 112;
  const winFill = isNight || houseLevel >= 3 ? '#ffe08a' : '#8ed0eb';

  // Stone foundation plinth
  ctx.fillStyle = '#d4cdc0';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  roundRect(ctx, -w / 2 - 10, -12, w + 20, 14, 4);
  ctx.fill();
  ctx.stroke();

  // Main wall body
  ctx.fillStyle = tier.wallColor;
  roundRect(ctx, -w / 2, -h - 10, w, h, 6);
  ctx.fill();
  ctx.stroke();

  // Accent mid-band for modern/luxury houses
  if (houseLevel >= 3) {
    ctx.fillStyle = tier.accentColor;
    ctx.fillRect(-w / 2 + 2, -104, w - 4, 14);
    ctx.strokeRect(-w / 2 + 2, -104, w - 4, 14);
  }

  // Roof shape evolves by tier!
  if (houseLevel <= 2) {
    ctx.fillStyle = tier.roofColor;
    ctx.beginPath();
    ctx.moveTo(-w / 2 - 22, -h - 8);
    ctx.lineTo(0, -h - 68);
    ctx.lineTo(w / 2 + 22, -h - 8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Cute roof ridge beam
    ctx.fillStyle = '#e6c28b';
    roundRect(ctx, -18, -h - 72, 36, 8, 4);
    ctx.fill();
    ctx.stroke();
  } else {
    // Sleek tropical flat-eave roof
    ctx.fillStyle = tier.roofColor;
    roundRect(ctx, -w / 2 - 18, -h - 26, w + 36, 20, 6);
    ctx.fill();
    ctx.stroke();
    // Upper gold trim
    ctx.fillStyle = houseLevel >= 5 ? '#e5b54b' : tier.accentColor;
    roundRect(ctx, -w / 2 - 12, -h - 10, w + 24, 6, 2);
    ctx.fill();
    ctx.stroke();
  }

  // Second floor balcony windows (Lv 4–5)
  if (houseLevel >= 4) {
    [-w * 0.28, 0, w * 0.28].forEach((wx) => {
      ctx.fillStyle = winFill;
      roundRect(ctx, wx - 22, -h + 18, 44, 42, 5);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(wx, -h + 18);
      ctx.lineTo(wx, -h + 60);
      ctx.stroke();
    });
    // Balcony railing
    ctx.fillStyle = houseLevel >= 5 ? '#e5b54b' : '#4f5d66';
    roundRect(ctx, -w * 0.44, -108, w * 0.88, 6, 3);
    ctx.fill();
    ctx.stroke();
  }

  // Luxury columns + mini swimming pool (Lv 5)
  if (houseLevel >= 5) {
    [-48, 48].forEach((px) => {
      ctx.fillStyle = '#e5b54b';
      roundRect(ctx, px - 6, -h - 8, 12, h, 3);
      ctx.fill();
      ctx.stroke();
    });
    ctx.fillStyle = '#38b6d4';
    ctx.beginPath();
    ctx.ellipse(w * 0.45, 6, 48, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // Front wooden / gold door
  ctx.fillStyle = houseLevel >= 5 ? '#e5b54b' : '#734828';
  roundRect(ctx, -20, -68, 40, 58, 6);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#f2d37a';
  ctx.beginPath();
  ctx.arc(11, -38, 3.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Ground floor windows
  [-w * 0.3, w * 0.3].forEach((wx) => {
    ctx.fillStyle = winFill;
    roundRect(ctx, wx - 22, -64, 44, 34, 4);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(wx, -64);
    ctx.lineTo(wx, -30);
    ctx.moveTo(wx - 22, -47);
    ctx.lineTo(wx + 22, -47);
    ctx.stroke();
  });

  // House nameplate banner above door
  ctx.fillStyle = '#0f3d36';
  ctx.strokeStyle = '#f2b84b';
  ctx.lineWidth = 2.5;
  roundRect(ctx, -74, -95, 148, 22, 6);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#f7f4ec';
  ctx.font = 'bold 11px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(`${tier.name} · Lv.${houseLevel}`, 0, -84);

  // Potted plants flanking door
  [-36, 36].forEach((px) => {
    ctx.fillStyle = '#b86240';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(px - 8, -22);
    ctx.lineTo(px + 8, -22);
    ctx.lineTo(px + 6, -8);
    ctx.lineTo(px - 6, -8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#479441';
    ctx.beginPath();
    ctx.arc(px, -30, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  });

  ctx.restore();
}

/**
 * Draws purchased electronics & luxury goods directly inside the 3-room comic house!
 */
export function drawOwnedInteriorAssets2D(
  ctx: CanvasRenderingContext2D,
  worldW: number,
  worldH: number,
  ownedAssets: string[]
) {
  ctx.save();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.5;

  // Smart TV in living room wall (left room)
  if (ownedAssets.includes('smart_tv')) {
    const x = worldW * 0.14;
    const y = worldH * 0.49;
    ctx.fillStyle = '#192229';
    roundRect(ctx, x, y, 76, 44, 5);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#2d688a';
    roundRect(ctx, x + 5, y + 5, 66, 34, 3);
    ctx.fill();
  }

  // Painting in living room
  if (ownedAssets.includes('lukisan_nusantara')) {
    const x = worldW * 0.255;
    const y = worldH * 0.28;
    ctx.fillStyle = '#e5b54b';
    roundRect(ctx, x, y, 52, 36, 3);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#539e51';
    ctx.fillRect(x + 5, y + 18, 42, 13);
    ctx.fillStyle = '#7ec8e8';
    ctx.fillRect(x + 5, y + 5, 42, 14);
  }

  // AC Inverter in center room wall
  if (ownedAssets.includes('ac_inverter')) {
    const x = worldW * 0.44;
    const y = worldH * 0.21;
    ctx.fillStyle = '#f7f5f0';
    roundRect(ctx, x, y, 68, 22, 6);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#8cc4d4';
    ctx.fillRect(x + 8, y + 15, 52, 3);
  }

  // Gold safe in center room corner
  if (ownedAssets.includes('brankas_emas')) {
    const x = worldW * 0.56;
    const y = worldH * 0.72;
    ctx.fillStyle = '#e2b24e';
    roundRect(ctx, x, y, 36, 42, 5);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#7a5813';
    ctx.beginPath();
    ctx.arc(x + 18, y + 21, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  ctx.restore();
}
