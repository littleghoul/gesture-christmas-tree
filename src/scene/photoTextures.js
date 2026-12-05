import * as THREE from 'three';

const DEFAULT_MEMORIES = [
  { title: '平安夜初雪', subtitle: 'DEC 24 · FIRST SNOW', theme: 'aurora', palette: ['#0a192f', '#1c5d63', '#f5d798'] },
  { title: '星光圣诞树', subtitle: 'NOËL · STARLIGHT', theme: 'tree', palette: ['#120e24', '#1d4d3e', '#ffd984'] },
  { title: '雪屋暖灯', subtitle: 'WINTER CHALET', theme: 'chalet', palette: ['#0d1829', '#382238', '#ffb36b'] },
  { title: '冬夜水晶球', subtitle: 'SNOW GLOBE MAGIC', theme: 'globe', palette: ['#091526', '#1e3c5c', '#fce1a6'] },
  { title: '北境极光', subtitle: 'NORTHERN LIGHTS', theme: 'aurora', palette: ['#050e1c', '#186a5e', '#9cf6d4'] },
  { title: '热红酒与炉火', subtitle: 'WARM DECEMBER', theme: 'cocoa', palette: ['#240e14', '#5b1e28', '#ffd28e'] },
  { title: '满天烟火为你', subtitle: 'MIDNIGHT FIREWORKS', theme: 'fireworks', palette: ['#080c1f', '#271a42', '#ffcb77'] },
  { title: '麋鹿与星月', subtitle: 'SILENT NIGHT', theme: 'moon', palette: ['#081326', '#163052', '#ffe9b0'] },
  { title: '圣诞花环之约', subtitle: 'HOLIDAY WREATH', theme: 'wreath', palette: ['#0b1c18', '#1f4e3d', '#e55365'] },
  { title: '金色许愿铃', subtitle: 'GOLDEN WISHES', theme: 'bokeh', palette: ['#1a1019', '#4a2820', '#ffe099'] },
  { title: '零点钟声', subtitle: 'TWELVE O’CLOCK', theme: 'moon', palette: ['#0b1024', '#242f59', '#f8d88b'] },
  { title: '街角红绒礼盒', subtitle: 'MERRY & BRIGHT', theme: 'gift', palette: ['#1c0b12', '#6b182a', '#fae0a2'] },
  { title: '银河慢漂', subtitle: 'GALAXY DRIFT', theme: 'bokeh', palette: ['#060d1f', '#173854', '#b5f3ff'] },
  { title: '壁炉旁的圣诞袜', subtitle: 'COZY EVENING', theme: 'chalet', palette: ['#1b1116', '#4a2422', '#ffbe78'] },
  { title: '雪落成诗', subtitle: 'WINTER SONNET', theme: 'globe', palette: ['#0c1728', '#223a54', '#fff0c7'] },
  { title: '岁末皆欢喜', subtitle: 'MERRY CHRISTMAS', theme: 'fireworks', palette: ['#130b21', '#3b1c3b', '#ffd782'] },
];

function drawStar(ctx, cx, cy, spikes, outerR, innerR) {
  let rot = (Math.PI / 2) * 3;
  const step = Math.PI / spikes;
  ctx.beginPath();
  ctx.moveTo(cx, cy - outerR);
  for (let i = 0; i < spikes; i++) {
    ctx.lineTo(cx + Math.cos(rot) * outerR, cy + Math.sin(rot) * outerR);
    rot += step;
    ctx.lineTo(cx + Math.cos(rot) * innerR, cy + Math.sin(rot) * innerR);
    rot += step;
  }
  ctx.closePath();
}

function renderArtwork(ctx, x, y, w, h, memory, seed) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();

  // Rich atmospheric backdrop gradient
  const grad = ctx.createLinearGradient(x, y, x + w * 0.4, y + h);
  grad.addColorStop(0, memory.palette[0]);
  grad.addColorStop(0.58, memory.palette[1]);
  grad.addColorStop(1, '#080c15');
  ctx.fillStyle = grad;
  ctx.fillRect(x, y, w, h);

  // Pseudo-random generator for deterministic art
  let s = (seed + 1) * 9301 + 49297;
  const rand = () => {
    s = (s * 9301 + 49297) % 233280;
    return s / 233280;
  };

  // Distant stars
  for (let i = 0; i < 65; i++) {
    const sx = x + rand() * w;
    const sy = y + rand() * h * 0.72;
    const r = 0.6 + rand() * 2.1;
    ctx.fillStyle = `rgba(255, 245, 218, ${0.28 + rand() * 0.68})`;
    ctx.beginPath();
    ctx.arc(sx, sy, r, 0, Math.PI * 2);
    ctx.fill();
  }

  const accent = memory.palette[2];
  const cx = x + w * 0.5;
  const cy = y + h * 0.5;

  if (memory.theme === 'aurora') {
    for (let band = 0; band < 3; band++) {
      const aGrad = ctx.createLinearGradient(x, y + h * 0.15, x + w, y + h * 0.58);
      aGrad.addColorStop(0, 'rgba(65, 216, 152, 0)');
      aGrad.addColorStop(0.45, band === 1 ? 'rgba(248, 216, 139, 0.34)' : 'rgba(84, 232, 184, 0.34)');
      aGrad.addColorStop(1, 'rgba(139, 233, 253, 0)');
      ctx.fillStyle = aGrad;
      ctx.beginPath();
      ctx.moveTo(x, y + h * (0.3 + band * 0.09));
      ctx.bezierCurveTo(
        x + w * 0.3,
        y + h * (0.08 + band * 0.08),
        x + w * 0.7,
        y + h * (0.48 - band * 0.04),
        x + w,
        y + h * (0.22 + band * 0.09)
      );
      ctx.lineTo(x + w, y + h * 0.62);
      ctx.lineTo(x, y + h * 0.62);
      ctx.closePath();
      ctx.fill();
    }
    // Snowy mountain ridge
    ctx.fillStyle = '#07131e';
    ctx.beginPath();
    ctx.moveTo(x, y + h);
    ctx.lineTo(x, y + h * 0.76);
    ctx.lineTo(x + w * 0.28, y + h * 0.58);
    ctx.lineTo(x + w * 0.54, y + h * 0.72);
    ctx.lineTo(x + w * 0.82, y + h * 0.54);
    ctx.lineTo(x + w, y + h * 0.7);
    ctx.lineTo(x + w, y + h);
    ctx.closePath();
    ctx.fill();
  } else if (memory.theme === 'tree') {
    // Glowing layered pine silhouette
    const glow = ctx.createRadialGradient(cx, cy, 12, cx, cy, w * 0.48);
    glow.addColorStop(0, 'rgba(255, 217, 132, 0.42)');
    glow.addColorStop(1, 'rgba(255, 217, 132, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(x, y, w, h);

    for (let layer = 0; layer < 4; layer++) {
      const topY = y + h * (0.2 + layer * 0.13);
      const halfW = w * (0.14 + layer * 0.075);
      const botY = topY + h * 0.24;
      ctx.fillStyle = layer % 2 === 0 ? '#113c2f' : '#184e3d';
      ctx.beginPath();
      ctx.moveTo(cx, topY);
      ctx.lineTo(cx - halfW, botY);
      ctx.lineTo(cx + halfW, botY);
      ctx.closePath();
      ctx.fill();
    }
    // Twinkling lights on tree
    for (let i = 0; i < 28; i++) {
      const t = rand();
      const ly = y + h * (0.26 + t * 0.56);
      const spread = (t * w * 0.32) * (rand() * 2 - 1);
      ctx.fillStyle = i % 3 === 0 ? '#ff6b7a' : accent;
      ctx.beginPath();
      ctx.arc(cx + spread, ly, 2.8 + rand() * 3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#fff1be';
    drawStar(ctx, cx, y + h * 0.18, 5, 18, 7);
    ctx.fill();
  } else if (memory.theme === 'chalet') {
    // Snowy hills
    ctx.fillStyle = '#dce8f5';
    ctx.beginPath();
    ctx.ellipse(x + w * 0.3, y + h * 0.98, w * 0.6, h * 0.26, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#b9cfe5';
    ctx.beginPath();
    ctx.ellipse(x + w * 0.78, y + h * 1.0, w * 0.55, h * 0.24, 0, 0, Math.PI * 2);
    ctx.fill();

    // Warm wooden cabin
    const bx = cx - 72;
    const by = y + h * 0.58;
    ctx.fillStyle = '#2d1c1e';
    ctx.fillRect(bx, by, 144, 96);
    ctx.fillStyle = '#f3f7fc';
    ctx.beginPath();
    ctx.moveTo(cx, by - 58);
    ctx.lineTo(bx - 22, by + 6);
    ctx.lineTo(bx + 166, by + 6);
    ctx.closePath();
    ctx.fill();

    // Glowing golden windows
    const winGlow = ctx.createRadialGradient(cx, by + 48, 8, cx, by + 48, 120);
    winGlow.addColorStop(0, 'rgba(255, 206, 118, 0.55)');
    winGlow.addColorStop(1, 'rgba(255, 206, 118, 0)');
    ctx.fillStyle = winGlow;
    ctx.fillRect(x, y + h * 0.35, w, h * 0.55);

    ctx.fillStyle = '#ffda88';
    ctx.fillRect(bx + 24, by + 26, 36, 36);
    ctx.fillRect(bx + 84, by + 26, 36, 36);
  } else if (memory.theme === 'globe') {
    const r = w * 0.34;
    const gcy = cy - 12;
    const halo = ctx.createRadialGradient(cx, gcy, r * 0.2, cx, gcy, r * 1.3);
    halo.addColorStop(0, 'rgba(255, 232, 178, 0.3)');
    halo.addColorStop(1, 'rgba(255, 232, 178, 0)');
    ctx.fillStyle = halo;
    ctx.fillRect(x, y, w, h);

    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, gcy, r, 0, Math.PI * 2);
    ctx.clip();
    ctx.fillStyle = 'rgba(14, 34, 58, 0.85)';
    ctx.fillRect(cx - r, gcy - r, r * 2, r * 2);
    // Mini snow mound + pine inside globe
    ctx.fillStyle = '#eaf3fc';
    ctx.beginPath();
    ctx.ellipse(cx, gcy + r * 0.72, r * 0.95, r * 0.36, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1b5d47';
    ctx.beginPath();
    ctx.moveTo(cx, gcy - r * 0.45);
    ctx.lineTo(cx - r * 0.34, gcy + r * 0.48);
    ctx.lineTo(cx + r * 0.34, gcy + r * 0.48);
    ctx.closePath();
    ctx.fill();
    for (let i = 0; i < 24; i++) {
      ctx.fillStyle = 'rgba(255, 250, 240, 0.85)';
      ctx.beginPath();
      ctx.arc(cx + (rand() * 2 - 1) * r * 0.8, gcy + (rand() * 2 - 1) * r * 0.7, 1.5 + rand() * 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    ctx.strokeStyle = 'rgba(255, 240, 200, 0.65)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(cx, gcy, r, 0, Math.PI * 2);
    ctx.stroke();

    // Base pedestal
    ctx.fillStyle = '#b98332';
    ctx.fillRect(cx - r * 0.56, gcy + r * 0.86, r * 1.12, 34);
  } else if (memory.theme === 'moon') {
    const glow = ctx.createRadialGradient(cx, cy - 28, 20, cx, cy - 28, w * 0.42);
    glow.addColorStop(0, 'rgba(255, 232, 168, 0.5)');
    glow.addColorStop(1, 'rgba(255, 232, 168, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(x, y, w, h);

    ctx.fillStyle = '#fff1c1';
    ctx.beginPath();
    ctx.arc(cx, cy - 28, 66, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = memory.palette[1];
    ctx.beginPath();
    ctx.arc(cx + 26, cy - 42, 58, 0, Math.PI * 2);
    ctx.fill();

    // Hanging stars
    ctx.strokeStyle = 'rgba(255, 235, 185, 0.55)';
    ctx.lineWidth = 1.5;
    for (let i = 0; i < 3; i++) {
      const sx = x + w * (0.24 + i * 0.26);
      const sy = y + h * (0.58 + (i % 2) * 0.14);
      ctx.beginPath();
      ctx.moveTo(sx, y);
      ctx.lineTo(sx, sy);
      ctx.stroke();
      ctx.fillStyle = accent;
      drawStar(ctx, sx, sy, 4, 14, 5);
      ctx.fill();
    }
  } else if (memory.theme === 'fireworks') {
    const bursts = [
      { bx: cx - 42, by: cy - 35, r: 95, col: '#ffd984' },
      { bx: cx + 68, by: cy + 16, r: 74, col: '#ff7086' },
      { bx: cx - 8, by: cy + 58, r: 58, col: '#95f2ff' },
    ];
    for (const b of bursts) {
      for (let i = 0; i < 24; i++) {
        const ang = (i / 24) * Math.PI * 2;
        ctx.strokeStyle = b.col;
        ctx.globalAlpha = 0.72;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(b.bx, b.by);
        ctx.lineTo(b.bx + Math.cos(ang) * b.r, b.by + Math.sin(ang) * b.r);
        ctx.stroke();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(b.bx + Math.cos(ang) * b.r, b.by + Math.sin(ang) * b.r, 2.6, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
  } else if (memory.theme === 'wreath') {
    const r = w * 0.28;
    for (let i = 0; i < 42; i++) {
      const ang = (i / 42) * Math.PI * 2;
      const lx = cx + Math.cos(ang) * r;
      const ly = cy + Math.sin(ang) * r;
      ctx.fillStyle = i % 2 === 0 ? '#1b6b4c' : '#2c8f66';
      ctx.beginPath();
      ctx.ellipse(lx, ly, 22, 10, ang + 0.6, 0, Math.PI * 2);
      ctx.fill();
    }
    for (let i = 0; i < 12; i++) {
      const ang = (i / 12) * Math.PI * 2;
      ctx.fillStyle = i % 2 === 0 ? '#e8485b' : '#ffe099';
      ctx.beginPath();
      ctx.arc(cx + Math.cos(ang) * r, cy + Math.sin(ang) * r, 7, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (memory.theme === 'gift') {
    const gw = 148;
    const gh = 132;
    const gx = cx - gw / 2;
    const gy = cy - gh / 2 + 16;
    ctx.fillStyle = '#9e1f33';
    ctx.fillRect(gx, gy, gw, gh);
    ctx.fillStyle = '#b9263e';
    ctx.fillRect(gx - 10, gy - 26, gw + 20, 32);
    ctx.fillStyle = '#f8d688';
    ctx.fillRect(cx - 12, gy - 26, 24, gh + 26);
    ctx.fillRect(gx, gy + gh * 0.42, gw, 20);
    // Ribbon bow
    ctx.strokeStyle = '#ffe7ad';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.ellipse(cx - 26, gy - 40, 26, 15, -0.35, 0, Math.PI * 2);
    ctx.ellipse(cx + 26, gy - 40, 26, 15, 0.35, 0, Math.PI * 2);
    ctx.stroke();
  } else {
    // Dreamy bokeh & cocoa/warm glow
    for (let i = 0; i < 26; i++) {
      const bx = x + rand() * w;
      const by = y + rand() * h;
      const br = 14 + rand() * 44;
      const bg = ctx.createRadialGradient(bx, by, 2, bx, by, br);
      bg.addColorStop(0, i % 3 === 0 ? 'rgba(255, 232, 168, 0.55)' : 'rgba(255, 184, 118, 0.32)');
      bg.addColorStop(1, 'rgba(255, 220, 150, 0)');
      ctx.fillStyle = bg;
      ctx.beginPath();
      ctx.arc(bx, by, br, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#fff2cc';
    drawStar(ctx, cx, cy, 4, 42, 10);
    ctx.fill();
  }

  // Falling snow dots across artwork
  for (let i = 0; i < 36; i++) {
    ctx.fillStyle = `rgba(255, 255, 255, ${0.25 + rand() * 0.65})`;
    ctx.beginPath();
    ctx.arc(x + rand() * w, y + rand() * h, 1.2 + rand() * 2.8, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

function createPolaroidCanvas(drawPhotoFn, title, subtitle) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 620;
  const ctx = canvas.getContext('2d');

  // Warm ivory-champagne card stock
  const cardGrad = ctx.createLinearGradient(0, 0, 512, 620);
  cardGrad.addColorStop(0, '#fcf7ec');
  cardGrad.addColorStop(1, '#ede1c7');
  ctx.fillStyle = cardGrad;
  ctx.fillRect(0, 0, 512, 620);

  // Fine inner gold hairline border
  ctx.strokeStyle = 'rgba(196, 148, 62, 0.58)';
  ctx.lineWidth = 4;
  ctx.strokeRect(10, 10, 492, 600);

  // Photo inset area
  const pad = 28;
  const photoW = 512 - pad * 2;
  const photoH = 446;
  drawPhotoFn(ctx, pad, pad, photoW, photoH);

  // Crisp gold frame around photo
  ctx.strokeStyle = 'rgba(182, 134, 52, 0.5)';
  ctx.lineWidth = 2;
  ctx.strokeRect(pad, pad, photoW, photoH);

  // Caption typography
  ctx.fillStyle = '#241c14';
  ctx.font = '600 28px "Noto Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(title, 256, 532);

  ctx.fillStyle = '#8b6a35';
  ctx.font = '500 16px "Cinzel", Georgia, serif';
  ctx.fillText(subtitle, 256, 568);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  texture.needsUpdate = true;
  return texture;
}

export function createDefaultPhotoDeck() {
  return DEFAULT_MEMORIES.map((memory, idx) => ({
    title: memory.title,
    subtitle: memory.subtitle,
    texture: createPolaroidCanvas(
      (ctx, x, y, w, h) => renderArtwork(ctx, x, y, w, h, memory, idx),
      memory.title,
      memory.subtitle
    ),
  }));
}

export function createUserPhotoTexture(file, index) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const cleanName = file.name.replace(/\.[^/.]+$/, '').slice(0, 14) || `圣诞回忆 #${index + 1}`;
        const texture = createPolaroidCanvas(
          (ctx, x, y, w, h) => {
            ctx.save();
            ctx.beginPath();
            ctx.rect(x, y, w, h);
            ctx.clip();

            // Object-fit: cover crop
            const imgAspect = img.width / img.height;
            const boxAspect = w / h;
            let drawW = w;
            let drawH = h;
            let offsetX = x;
            let offsetY = y;

            if (imgAspect > boxAspect) {
              drawW = h * imgAspect;
              offsetX = x - (drawW - w) / 2;
            } else {
              drawH = w / imgAspect;
              offsetY = y - (drawH - h) / 2;
            }
            ctx.drawImage(img, offsetX, offsetY, drawW, drawH);
            ctx.restore();
          },
          cleanName,
          `NOËL MEMORY · ${String(index + 1).padStart(2, '0')}`
        );
        resolve({ title: cleanName, texture });
      };
      img.onerror = reject;
      img.src = reader.result;
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}
