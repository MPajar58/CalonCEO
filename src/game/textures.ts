import * as THREE from 'three';

function createCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

function finalizeTexture(
  canvas: HTMLCanvasElement,
  repeatX = 1,
  repeatY = 1,
  maxAnisotropy = 4,
  isColor = true
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = Math.min(8, maxAnisotropy);
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function createGrassTexture(maxAnisotropy = 4): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas(256, 256);
  ctx.fillStyle = '#609a49';
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 600; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    const r = 3 + Math.random() * 14;
    ctx.fillStyle = i % 3 === 0 ? 'rgba(130,185,84,0.28)' : i % 3 === 1 ? 'rgba(62,112,48,0.24)' : 'rgba(98,158,72,0.25)';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  return finalizeTexture(canvas, 20, 20, maxAnisotropy, true);
}

export function createPavingTexture(baseHex = '#cfc8ba', maxAnisotropy = 4): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas(256, 256);
  ctx.fillStyle = '#aba396';
  ctx.fillRect(0, 0, 256, 256);
  for (let row = 0; row < 8; row++) {
    const offset = row % 2 === 0 ? 0 : 16;
    for (let col = -1; col < 9; col++) {
      ctx.fillStyle = (row + col) % 3 === 0 ? baseHex : '#d7d0c2';
      ctx.fillRect(col * 32 + offset + 2, row * 32 + 2, 28, 28);
    }
  }
  return finalizeTexture(canvas, 4, 4, maxAnisotropy, true);
}

export function createWoodPlankTexture(baseHex = '#9c6e44', maxAnisotropy = 4): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas(256, 256);
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 32) {
    ctx.fillStyle = y % 64 === 0 ? 'rgba(255,235,205,0.08)' : 'rgba(40,22,8,0.08)';
    ctx.fillRect(0, y, 256, 30);
    ctx.fillStyle = 'rgba(32,18,6,0.28)';
    ctx.fillRect(0, y + 30, 256, 2);
  }
  return finalizeTexture(canvas, 2, 2, maxAnisotropy, true);
}

export function createStripedAwningTexture(colorA: string, colorB = '#f8f4ea'): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas(256, 64);
  for (let x = 0; x < 256; x += 32) {
    ctx.fillStyle = (x / 32) % 2 === 0 ? colorA : colorB;
    ctx.fillRect(x, 0, 32, 64);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.repeat.set(2, 1);
  return tex;
}

export function createRoadTexture(horizontal = false, maxAnisotropy = 4): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas(256, 256);
  ctx.fillStyle = '#363b40';
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 850; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.08)';
    ctx.fillRect(x, y, 3, 3);
  }
  ctx.fillStyle = '#ebe6d6';
  if (horizontal) {
    ctx.fillRect(0, 10, 256, 6);
    ctx.fillRect(0, 240, 256, 6);
    ctx.fillStyle = '#e7b949';
    for (let x = 16; x < 256; x += 64) ctx.fillRect(x, 124, 34, 8);
  } else {
    ctx.fillRect(10, 0, 6, 256);
    ctx.fillRect(240, 0, 6, 256);
    ctx.fillStyle = '#e7b949';
    for (let y = 16; y < 256; y += 64) ctx.fillRect(124, y, 8, 34);
  }
  return finalizeTexture(canvas, horizontal ? 8 : 1, horizontal ? 1 : 8, maxAnisotropy, true);
}

export function createGentengTexture(colorHex = '#a64d32', maxAnisotropy = 4): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas(128, 128);
  ctx.fillStyle = colorHex;
  ctx.fillRect(0, 0, 128, 128);
  ctx.strokeStyle = 'rgba(0,0,0,0.24)';
  ctx.lineWidth = 2;
  for (let y = 0; y < 128; y += 16) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(128, y);
    ctx.stroke();
    for (let x = (y / 16) % 2 === 0 ? 0 : 10; x < 128; x += 20) {
      ctx.fillStyle = (x + y) % 3 === 0 ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.09)';
      ctx.fillRect(x, y + 1, 18, 14);
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x, y + 16);
      ctx.stroke();
    }
  }
  return finalizeTexture(canvas, 3, 2, maxAnisotropy, true);
}

export function createTileFloorTexture(baseHex = '#ddd6c7', lineHex = '#b3ab9b', maxAnisotropy = 4): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas(256, 256);
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 256, 256);
  ctx.strokeStyle = lineHex;
  ctx.lineWidth = 3;
  for (let i = 0; i <= 256; i += 64) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 256);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(256, i);
    ctx.stroke();
  }
  return finalizeTexture(canvas, 3, 3, maxAnisotropy, true);
}

export function createBatikTexture(baseHex: string, maxAnisotropy = 4): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas(128, 128);
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 128, 128);
  ctx.strokeStyle = 'rgba(250, 226, 162, 0.65)';
  ctx.fillStyle = 'rgba(250, 226, 162, 0.4)';
  ctx.lineWidth = 2;
  for (let y = 16; y < 128; y += 32) {
    for (let x = 16; x < 128; x += 32) {
      ctx.beginPath();
      ctx.ellipse(x, y - 7, 4, 7, 0, 0, Math.PI * 2);
      ctx.ellipse(x, y + 7, 4, 7, 0, 0, Math.PI * 2);
      ctx.ellipse(x - 7, y, 7, 4, 0, 0, Math.PI * 2);
      ctx.ellipse(x + 7, y, 7, 4, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(x, y, 2.5, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
  return finalizeTexture(canvas, 2, 2, maxAnisotropy, true);
}

export function createFlannelTexture(baseHex: string, maxAnisotropy = 4): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas(128, 128);
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 128, 128);
  ctx.fillStyle = 'rgba(255,255,255,0.22)';
  for (let x = 0; x < 128; x += 32) ctx.fillRect(x, 0, 8, 128);
  for (let y = 0; y < 128; y += 32) ctx.fillRect(0, y, 128, 8);
  ctx.fillStyle = 'rgba(0,0,0,0.26)';
  for (let x = 16; x < 128; x += 32) ctx.fillRect(x, 0, 4, 128);
  for (let y = 16; y < 128; y += 32) ctx.fillRect(0, y, 128, 4);
  return finalizeTexture(canvas, 2, 2, maxAnisotropy, true);
}

export function createBuildingFacadeTexture(baseHex: string, windowHex = '#6fb4d4', maxAnisotropy = 4): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas(256, 256);
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 256, 256);
  for (let y = 18; y < 238; y += 36) {
    for (let x = 16; x < 240; x += 42) {
      ctx.fillStyle = windowHex;
      ctx.fillRect(x, y, 30, 24);
      ctx.fillStyle = 'rgba(255,255,255,0.34)';
      ctx.fillRect(x, y, 30, 5);
      ctx.fillStyle = 'rgba(255,235,175,0.16)';
      ctx.fillRect(x, y + 18, 30, 6);
    }
  }
  return finalizeTexture(canvas, 1, 2, maxAnisotropy, true);
}

export function createContactShadowTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas(128, 128);
  const grad = ctx.createRadialGradient(64, 64, 8, 64, 64, 62);
  grad.addColorStop(0, 'rgba(0,0,0,0.48)');
  grad.addColorStop(0.6, 'rgba(0,0,0,0.18)');
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createSignTexture(title: string, subtitle: string, bgHex = '#0f3d36', accentHex = '#f2b84b'): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas(512, 128);
  ctx.fillStyle = bgHex;
  ctx.fillRect(0, 0, 512, 128);
  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 8;
  ctx.strokeRect(8, 8, 496, 112);

  ctx.fillStyle = '#ffffff';
  ctx.font = '700 38px "Outfit", "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(title, 256, 50);

  ctx.fillStyle = accentHex;
  ctx.font = '600 21px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(subtitle, 256, 90);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}
