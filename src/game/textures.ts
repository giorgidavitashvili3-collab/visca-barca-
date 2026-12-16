import * as THREE from 'three';

export interface ProceduralTextures {
  pitchMap: THREE.CanvasTexture;
  ballMap: THREE.CanvasTexture;
  ballBumpMap: THREE.CanvasTexture;
  netMap: THREE.CanvasTexture;
  adBoardMap: THREE.CanvasTexture;
  contactShadowMap: THREE.CanvasTexture;
  dispose: () => void;
}

export function createProceduralTextures(maxAnisotropy: number): ProceduralTextures {
  const pitchMap = createPitchTexture(maxAnisotropy);
  const ballMap = createBallTexture(maxAnisotropy);
  const ballBumpMap = createBallBumpTexture(maxAnisotropy);
  const netMap = createNetTexture(maxAnisotropy);
  const adBoardMap = createAdBoardTexture(maxAnisotropy);
  const contactShadowMap = createContactShadowTexture();

  return {
    pitchMap,
    ballMap,
    ballBumpMap,
    netMap,
    adBoardMap,
    contactShadowMap,
    dispose: () => {
      pitchMap.dispose();
      ballMap.dispose();
      ballBumpMap.dispose();
      netMap.dispose();
      adBoardMap.dispose();
      contactShadowMap.dispose();
    },
  };
}

function createPitchTexture(anisotropy: number): THREE.CanvasTexture {
  const width = 1024;
  const height = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;

  // Mowed grass stripes running horizontally across the pitch
  const stripeCount = 16;
  const stripeH = height / stripeCount;
  for (let i = 0; i < stripeCount; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#1b632d' : '#217335';
    ctx.fillRect(0, i * stripeH, width, stripeH);
  }

  // Organic grass blade micro-grain
  for (let i = 0; i < 18000; i++) {
    const x = Math.random() * width;
    const y = Math.random() * height;
    const alpha = 0.04 + Math.random() * 0.05;
    ctx.fillStyle = Math.random() > 0.5 ? `rgba(255,255,255,${alpha})` : `rgba(0,20,8,${alpha})`;
    ctx.fillRect(x, y, 2, 2);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(1, 1);
  texture.anisotropy = anisotropy;
  return texture;
}

function createBallTexture(anisotropy: number): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  // Clean off-white match ball leather base
  ctx.fillStyle = '#f2f4f8';
  ctx.fillRect(0, 0, size, size);

  // Subtle Blaugrana + gold modern match ball panel graphics
  const drawPolygon = (cx: number, cy: number, r: number, sides: number, color: string, rot = 0) => {
    ctx.beginPath();
    for (let i = 0; i < sides; i++) {
      const a = rot + (i * Math.PI * 2) / sides;
      const px = cx + Math.cos(a) * r;
      const py = cy + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#cbd5e1';
    ctx.stroke();
  };

  // Classic pentagon-inspired grid across equirectangular UV
  const cols = 6;
  const rows = 4;
  for (let r = 0; r <= rows; r++) {
    for (let c = 0; c <= cols; c++) {
      const offsetX = (r % 2) * (size / cols / 2);
      const cx = (c * size) / cols + offsetX;
      const cy = (r * size) / rows;
      const isAccent = (r + c) % 2 === 0;
      drawPolygon(cx, cy, 32, 5, isAccent ? '#0c234d' : '#8a123b', Math.PI / 5);
      // Gold inner trim star accent
      drawPolygon(cx, cy, 12, 5, '#edbb00', Math.PI / 5);
    }
  }

  // Seam grid lines
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.25)';
  ctx.lineWidth = 2;
  for (let i = 0; i <= 8; i++) {
    const p = (i * size) / 8;
    ctx.beginPath();
    ctx.moveTo(p, 0);
    ctx.lineTo(p, size);
    ctx.stroke();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.ClampToEdgeWrapping;
  texture.anisotropy = anisotropy;
  return texture;
}

function createBallBumpTexture(anisotropy: number): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#d0d0d0';
  ctx.fillRect(0, 0, size, size);

  ctx.strokeStyle = '#404040';
  ctx.lineWidth = 3;
  const cols = 6;
  const rows = 4;
  for (let r = 0; r <= rows; r++) {
    for (let c = 0; c <= cols; c++) {
      const offsetX = (r % 2) * (size / cols / 2);
      const cx = (c * size) / cols + offsetX;
      const cy = (r * size) / rows;
      ctx.beginPath();
      for (let i = 0; i < 5; i++) {
        const a = Math.PI / 5 + (i * Math.PI * 2) / 5;
        const px = cx + Math.cos(a) * 18;
        const py = cy + Math.sin(a) * 18;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.stroke();
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.ClampToEdgeWrapping;
  texture.anisotropy = anisotropy;
  return texture;
}

function createNetTexture(anisotropy: number): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.clearRect(0, 0, size, size);
  ctx.strokeStyle = 'rgba(241, 245, 249, 0.85)';
  ctx.lineWidth = 5;

  // Diamond / square mesh weave
  const step = 32;
  for (let i = 0; i <= size; i += step) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, size);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(size, i);
    ctx.stroke();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(14, 5);
  texture.anisotropy = anisotropy;
  return texture;
}

function createAdBoardTexture(anisotropy: number): THREE.CanvasTexture {
  const width = 1024;
  const height = 128;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;

  // Blaugrana alternating LED banner panels
  const panels = [
    { bg: '#003875', fg: '#edbb00', label: 'GSCORESG 3D' },
    { bg: '#8a0038', fg: '#ffffff', label: 'ULTIMATE PENALTY' },
    { bg: '#0a1938', fg: '#edbb00', label: 'BLAUGRANA NIGHTS' },
    { bg: '#a50044', fg: '#ffffff', label: 'PRECISION & CURVE' },
  ];
  const panelW = width / panels.length;

  panels.forEach((p, idx) => {
    const x = idx * panelW;
    ctx.fillStyle = p.bg;
    ctx.fillRect(x, 0, panelW, height);

    ctx.fillStyle = '#edbb00';
    ctx.fillRect(x, 0, panelW, 6);
    ctx.fillRect(x, height - 6, panelW, 6);

    ctx.fillStyle = p.fg;
    ctx.font = 'bold 28px "Barlow Condensed", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(p.label, x + panelW / 2, height / 2);
  });

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.ClampToEdgeWrapping;
  texture.repeat.set(3, 1);
  texture.anisotropy = anisotropy;
  return texture;
}

function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createRadialGradient(size / 2, size / 2, 4, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(0, 0, 0, 0.72)');
  grad.addColorStop(0.55, 'rgba(0, 0, 0, 0.28)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}
