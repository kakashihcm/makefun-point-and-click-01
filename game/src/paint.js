// Painted scenes for The Clockwork Lighthouse.
// Everything is drawn with canvas paths and gradients: no image files, no network.
// Decor is seeded so a given seed always paints the same room.

export function makeRng(seed) {
  let s = (seed >>> 0) || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

const TAU = Math.PI * 2;

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function grad(ctx, x0, y0, x1, y1, stops) {
  const g = ctx.createLinearGradient(x0, y0, x1, y1);
  for (const [at, color] of stops) g.addColorStop(at, color);
  return g;
}

function glow(ctx, x, y, radius, color, alpha) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, radius);
  g.addColorStop(0, color);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = g;
  ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
  ctx.restore();
}

function speckle(ctx, rng, x, y, w, h, count, colors, size) {
  for (let i = 0; i < count; i++) {
    ctx.fillStyle = colors[(rng() * colors.length) | 0];
    ctx.globalAlpha = 0.12 + rng() * 0.3;
    const s = 1 + rng() * size;
    ctx.fillRect(x + rng() * w, y + rng() * h, s, s * 0.7);
  }
  ctx.globalAlpha = 1;
}

function rain(ctx, rng, t, count, slant, alpha) {
  ctx.save();
  ctx.strokeStyle = 'rgba(190,215,245,0.85)';
  ctx.lineWidth = 1.6;
  ctx.globalAlpha = alpha;
  ctx.beginPath();
  for (let i = 0; i < count; i++) {
    const rx = rng() * 1400 - 60;
    const speed = 620 + rng() * 380;
    const ry = ((rng() * 900 + t * speed) % 900) - 60;
    const len = 16 + rng() * 22;
    ctx.moveTo(rx, ry);
    ctx.lineTo(rx + slant * len, ry + len);
  }
  ctx.stroke();
  ctx.restore();
}

function sea(ctx, rng, t, x, y, w, h, dark) {
  ctx.fillStyle = grad(ctx, x, y, x, y + h, dark
    ? [[0, '#1d3350'], [0.5, '#16283f'], [1, '#0d1a2c']]
    : [[0, '#274a6e'], [0.5, '#1d3a5c'], [1, '#122740']]);
  ctx.fillRect(x, y, w, h);
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  for (let row = 0; row < 9; row++) {
    const wy = y + 8 + row * (h / 8);
    ctx.strokeStyle = row % 2 ? 'rgba(150,195,235,0.35)' : 'rgba(210,235,255,0.5)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let px = x - 20; px <= x + w + 20; px += 14) {
      const py = wy + Math.sin(px * 0.045 + t * 2.2 + row * 1.7) * 3.2;
      if (px === x - 20) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.stroke();
  }
  for (let i = 0; i < 46; i++) {
    const fx = x + rng() * w;
    const fy = y + rng() * h;
    ctx.fillStyle = 'rgba(230,245,255,0.55)';
    ctx.beginPath();
    ctx.ellipse(fx, fy, 5 + rng() * 15, 1.6 + rng() * 2.2, 0, 0, TAU);
    ctx.fill();
  }
  ctx.restore();
}

function ship(ctx, x, y, scale, t, turning) {
  ctx.save();
  ctx.translate(x, y + Math.sin(t * 1.4) * 4);
  ctx.rotate(Math.sin(t * 0.9) * 0.03 + (turning ? -0.05 : 0.02));
  ctx.scale(scale, scale);
  // hull
  ctx.fillStyle = '#2a1c22';
  ctx.beginPath();
  ctx.moveTo(-120, 0);
  ctx.lineTo(118, 0);
  ctx.lineTo(92, 34);
  ctx.lineTo(-84, 34);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#4a2c2c';
  ctx.fillRect(-120, -8, 238, 9);
  // superstructure
  ctx.fillStyle = '#e8ddc8';
  ctx.fillRect(-58, -46, 104, 38);
  ctx.fillStyle = '#c9b896';
  ctx.fillRect(-58, -46, 104, 8);
  // funnel
  ctx.fillStyle = '#33302e';
  ctx.fillRect(52, -86, 26, 48);
  ctx.fillStyle = '#8c3b2e';
  ctx.fillRect(52, -86, 26, 12);
  // masts
  ctx.strokeStyle = '#1c1418';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(-96, -6); ctx.lineTo(-96, -118);
  ctx.moveTo(96, -6); ctx.lineTo(96, -104);
  ctx.stroke();
  // lit portholes and deck lamps
  for (let i = 0; i < 9; i++) {
    const px = -100 + i * 24;
    glow(ctx, px, 14, 15, 'rgba(255,190,90,0.9)', 0.55);
    ctx.fillStyle = '#ffd98a';
    ctx.beginPath(); ctx.arc(px, 14, 4.4, 0, TAU); ctx.fill();
  }
  for (let i = 0; i < 4; i++) {
    const px = -44 + i * 26;
    ctx.fillStyle = '#ffe9b0';
    ctx.fillRect(px, -34, 13, 15);
  }
  glow(ctx, -96, -118, 26, 'rgba(255,220,150,0.95)', 0.8);
  ctx.fillStyle = '#fff3c4';
  ctx.beginPath(); ctx.arc(-96, -118, 5, 0, TAU); ctx.fill();
  glow(ctx, 96, -104, 22, 'rgba(255,120,90,0.9)', 0.7);
  ctx.fillStyle = '#ffb09a';
  ctx.beginPath(); ctx.arc(96, -104, 4.4, 0, TAU); ctx.fill();
  // name board
  ctx.fillStyle = '#f3e5c3';
  ctx.font = 'bold 15px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('MERIDIAN STAR', 0, 26);
  ctx.restore();
}

function gear(ctx, x, y, r, teeth, angle, color, hub) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = color;
  ctx.beginPath();
  for (let i = 0; i < teeth; i++) {
    const a = (i / teeth) * TAU;
    const a2 = a + TAU / teeth / 2;
    ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    ctx.lineTo(Math.cos(a + 0.1) * (r + r * 0.16), Math.sin(a + 0.1) * (r + r * 0.16));
    ctx.lineTo(Math.cos(a2 - 0.1) * (r + r * 0.16), Math.sin(a2 - 0.1) * (r + r * 0.16));
    ctx.lineTo(Math.cos(a2) * r, Math.sin(a2) * r);
  }
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = hub;
  ctx.beginPath(); ctx.arc(0, 0, r * 0.62, 0, TAU); ctx.fill();
  ctx.fillStyle = color;
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * TAU;
    ctx.beginPath();
    ctx.arc(Math.cos(a) * r * 0.38, Math.sin(a) * r * 0.38, r * 0.15, 0, TAU);
    ctx.fill();
  }
  ctx.fillStyle = '#2c2118';
  ctx.beginPath(); ctx.arc(0, 0, r * 0.16, 0, TAU); ctx.fill();
  ctx.restore();
}

function stoneWall(ctx, rng, x, y, w, h, base, line) {
  ctx.fillStyle = base;
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = line;
  ctx.lineWidth = 2;
  const rowH = 44;
  for (let ry = y; ry < y + h; ry += rowH) {
    ctx.beginPath(); ctx.moveTo(x, ry); ctx.lineTo(x + w, ry); ctx.stroke();
    const off = ((ry / rowH) | 0) % 2 ? 60 : 0;
    for (let rx = x + off; rx < x + w; rx += 120) {
      ctx.beginPath(); ctx.moveTo(rx, ry); ctx.lineTo(rx, ry + rowH); ctx.stroke();
    }
  }
  speckle(ctx, rng, x, y, w, h, 260, ['#ffffff', '#000000'], 3);
}

function woodPlanks(ctx, rng, x, y, w, h, tones) {
  const rows = Math.max(3, Math.round(h / 34));
  for (let i = 0; i < rows; i++) {
    ctx.fillStyle = tones[i % tones.length];
    ctx.fillRect(x, y + (h / rows) * i, w, h / rows + 1);
  }
  ctx.strokeStyle = 'rgba(20,12,6,0.55)';
  ctx.lineWidth = 2;
  for (let i = 0; i <= rows; i++) {
    ctx.beginPath();
    ctx.moveTo(x, y + (h / rows) * i);
    ctx.lineTo(x + w, y + (h / rows) * i);
    ctx.stroke();
  }
  speckle(ctx, rng, x, y, w, h, 180, ['#000000', '#ffdcb0'], 2.4);
}

function archedWindow(ctx, rng, t, x, y, w, h, shipVisible, lit) {
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(x, y + h);
  ctx.lineTo(x, y + w / 2);
  ctx.arc(x + w / 2, y + w / 2, w / 2, Math.PI, 0);
  ctx.lineTo(x + w, y + h);
  ctx.closePath();
  ctx.clip();
  ctx.fillStyle = grad(ctx, x, y, x, y + h, [[0, '#0e1c33'], [0.55, '#1a3355'], [1, '#274a6e']]);
  ctx.fillRect(x, y, w, h);
  sea(ctx, rng, t, x - 10, y + h * 0.58, w + 20, h * 0.44, true);
  if (shipVisible) ship(ctx, x + w * 0.52, y + h * 0.6, 0.42, t, lit);
  rain(ctx, rng, t, 46, 0.32, 0.5);
  ctx.restore();
  // frame and mullions
  ctx.strokeStyle = '#3d2c1c';
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.moveTo(x, y + h);
  ctx.lineTo(x, y + w / 2);
  ctx.arc(x + w / 2, y + w / 2, w / 2, Math.PI, 0);
  ctx.lineTo(x + w, y + h);
  ctx.stroke();
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(x + w / 2, y + 4); ctx.lineTo(x + w / 2, y + h);
  ctx.moveTo(x, y + h * 0.52); ctx.lineTo(x + w, y + h * 0.52);
  ctx.stroke();
  ctx.fillStyle = '#54402a';
  ctx.fillRect(x - 8, y + h, w + 16, 12);
}

export function drawLampRoom(ctx, st, t, seed) {
  const rng = makeRng(seed * 31 + 7);
  // curved stone wall
  stoneWall(ctx, rng, 0, 0, 1280, 800, '#4b4258', 'rgba(24,18,34,0.6)');
  const wallShade = grad(ctx, 0, 0, 1280, 0, [
    [0, 'rgba(10,8,20,0.55)'], [0.28, 'rgba(10,8,20,0)'],
    [0.72, 'rgba(10,8,20,0)'], [1, 'rgba(10,8,20,0.55)'],
  ]);
  ctx.fillStyle = wallShade;
  ctx.fillRect(0, 0, 1280, 800);
  // dome ribs
  ctx.strokeStyle = 'rgba(28,22,40,0.8)';
  ctx.lineWidth = 10;
  for (let i = -2; i <= 2; i++) {
    ctx.beginPath();
    ctx.moveTo(640 + i * 260, 0);
    ctx.quadraticCurveTo(640 + i * 190, 150, 640 + i * 300, 300);
    ctx.stroke();
  }
  archedWindow(ctx, rng, t, 66, 108, 196, 330, true, st.lit);
  archedWindow(ctx, rng, t, 1018, 108, 196, 330, false, st.lit);
  // floor
  woodPlanks(ctx, rng, 0, 596, 1280, 204, ['#5d4230', '#543b2b', '#654832']);
  ctx.fillStyle = 'rgba(16,10,26,0.35)';
  ctx.fillRect(0, 596, 1280, 10);
  // round rug
  ctx.save();
  ctx.translate(640, 676);
  ctx.scale(1, 0.3);
  const rugCols = ['#7a3040', '#a8543c', '#d9a05b', '#5d6e8c'];
  for (let i = 0; i < 4; i++) {
    ctx.fillStyle = rugCols[i];
    ctx.beginPath(); ctx.arc(0, 0, 330 - i * 62, 0, TAU); ctx.fill();
  }
  ctx.restore();
  // clockwork gear train on the back wall, right of the lamp
  const spin = st.wound || st.lit ? t * 0.55 : 0.4;
  gear(ctx, 902, 238, 74, 14, spin, '#8a6a34', '#5d4722');
  gear(ctx, 1006, 330, 52, 12, -spin * 1.4 + 0.4, '#a07c3c', '#6b5228');
  gear(ctx, 866, 372, 44, 11, -spin * 1.7, '#77592c', '#4e3c1e');
  // chart table, left
  ctx.fillStyle = '#4e3826';
  ctx.fillRect(96, 470, 252, 20);
  ctx.fillRect(112, 490, 18, 118);
  ctx.fillRect(314, 490, 18, 118);
  ctx.fillStyle = '#e9dcbc';
  ctx.save();
  ctx.translate(222, 462);
  ctx.rotate(-0.04);
  ctx.fillRect(-104, -16, 208, 34);
  ctx.strokeStyle = '#8a7a56';
  ctx.lineWidth = 2;
  ctx.strokeRect(-104, -16, 208, 34);
  ctx.strokeStyle = '#5d7a9c';
  ctx.beginPath();
  for (let px = -96; px <= 96; px += 12) {
    const py = Math.sin(px * 0.06) * 7;
    if (px === -96) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.stroke();
  ctx.fillStyle = '#b0402e';
  ctx.beginPath(); ctx.arc(52, -4, 5, 0, TAU); ctx.fill();
  ctx.restore();
  // logbook + mug + candle on the table
  ctx.fillStyle = '#6e2f35';
  rr(ctx, 118, 438, 62, 34, 4); ctx.fill();
  ctx.fillStyle = '#e9dcbc';
  ctx.fillRect(124, 444, 50, 4);
  ctx.fillRect(124, 452, 42, 4);
  ctx.fillStyle = '#3f6e8c';
  rr(ctx, 300, 440, 30, 32, 5); ctx.fill();
  ctx.strokeStyle = '#3f6e8c';
  ctx.lineWidth = 5;
  ctx.beginPath(); ctx.arc(334, 456, 9, -1.2, 1.2); ctx.stroke();
  // oilskin coat on a hook
  ctx.strokeStyle = '#2c2118';
  ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(392, 210); ctx.lineTo(392, 238); ctx.stroke();
  ctx.fillStyle = '#c9973a';
  ctx.beginPath();
  ctx.moveTo(392, 236);
  ctx.quadraticCurveTo(362, 258, 366, 330);
  ctx.lineTo(374, 452);
  ctx.lineTo(412, 452);
  ctx.lineTo(418, 330);
  ctx.quadraticCurveTo(422, 258, 392, 236);
  ctx.fill();
  ctx.strokeStyle = 'rgba(90,58,14,0.65)';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(370, 280); ctx.quadraticCurveTo(356, 350, 364, 420);
  ctx.moveTo(414, 280); ctx.quadraticCurveTo(428, 350, 420, 420);
  ctx.stroke();
  ctx.fillStyle = 'rgba(90,58,14,0.5)';
  ctx.fillRect(389, 250, 6, 200);
  // shelf with jars, right
  ctx.fillStyle = '#4e3826';
  ctx.fillRect(1046, 470, 196, 16);
  const jarCols = ['#7a9c6e', '#b0763c', '#5d7a9c', '#a8546e'];
  for (let i = 0; i < 4; i++) {
    ctx.fillStyle = jarCols[i];
    rr(ctx, 1062 + i * 46, 424, 34, 46, 7); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.fillRect(1068 + i * 46, 430, 7, 32);
  }
  // barometer
  ctx.fillStyle = '#6b4a2a';
  ctx.beginPath(); ctx.arc(1144, 348, 40, 0, TAU); ctx.fill();
  ctx.fillStyle = '#efe3c2';
  ctx.beginPath(); ctx.arc(1144, 348, 32, 0, TAU); ctx.fill();
  ctx.strokeStyle = '#8c3b2e';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(1144, 348);
  ctx.lineTo(1144 + Math.cos(-2.4) * 26, 348 + Math.sin(-2.4) * 26);
  ctx.stroke();
  // speaking tube
  ctx.strokeStyle = '#8a6a34';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(448, 150);
  ctx.quadraticCurveTo(466, 260, 452, 348);
  ctx.stroke();
  ctx.fillStyle = '#a07c3c';
  ctx.beginPath();
  ctx.moveTo(436, 348); ctx.lineTo(470, 348); ctx.lineTo(462, 380); ctx.lineTo(444, 380);
  ctx.closePath(); ctx.fill();
  // the great lamp on its pedestal
  const lampX = 640;
  ctx.fillStyle = '#33302e';
  ctx.beginPath();
  ctx.moveTo(lampX - 118, 612);
  ctx.lineTo(lampX - 72, 470);
  ctx.lineTo(lampX + 72, 470);
  ctx.lineTo(lampX + 118, 612);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#45413c';
  ctx.fillRect(lampX - 132, 604, 264, 18);
  // reservoir tank with gauge (raised so it reads above the dialogue panel)
  ctx.fillStyle = '#7a5a2e';
  rr(ctx, lampX - 62, 468, 124, 92, 12); ctx.fill();
  ctx.fillStyle = '#96702f';
  rr(ctx, lampX - 62, 468, 124, 26, 12); ctx.fill();
  const oilLevel = st.oiled ? 0.88 : 0.07;
  ctx.fillStyle = '#d9a03c';
  rr(ctx, lampX + 34, 560 - 78 * oilLevel, 16, 78 * oilLevel, 4); ctx.fill();
  ctx.strokeStyle = '#3a2c14';
  ctx.lineWidth = 3;
  rr(ctx, lampX + 34, 482, 16, 78, 4); ctx.stroke();
  ctx.fillStyle = '#efe3c2';
  ctx.font = 'bold 15px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('OIL', lampX - 18, 516);
  ctx.font = '13px Georgia, serif';
  ctx.fillText(st.oiled ? 'FULL' : 'EMPTY', lampX - 18, 538);
  // crank socket
  ctx.fillStyle = '#2c2118';
  ctx.beginPath(); ctx.arc(lampX + 96, 512, 17, 0, TAU); ctx.fill();
  ctx.strokeStyle = '#a07c3c';
  ctx.lineWidth = 5;
  ctx.beginPath(); ctx.arc(lampX + 96, 512, 17, 0, TAU); ctx.stroke();
  if (st.crankFitted) {
    ctx.save();
    ctx.translate(lampX + 96, 512);
    ctx.rotate(st.wound ? t * 2.4 : 0.7);
    ctx.strokeStyle = '#c9a24d';
    ctx.lineWidth = 9;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(44, 0); ctx.lineTo(44, 30); ctx.stroke();
    ctx.fillStyle = '#6e4526';
    rr(ctx, 34, 24, 20, 15, 6); ctx.fill();
    ctx.restore();
  }
  // Fresnel lens housing
  const lensY = 330;
  ctx.fillStyle = '#2e2a26';
  ctx.beginPath();
  ctx.moveTo(lampX - 128, 472);
  ctx.lineTo(lampX - 104, 206);
  ctx.quadraticCurveTo(lampX, 150, lampX + 104, 206);
  ctx.lineTo(lampX + 128, 472);
  ctx.closePath(); ctx.fill();
  // glass dome with lens rings
  const lensGrad = st.lit
    ? grad(ctx, lampX, 196, lampX, 462, [[0, '#fff6cf'], [0.5, '#ffd76e'], [1, '#f0a83c']])
    : grad(ctx, lampX, 196, lampX, 462, [[0, '#5d6e84'], [0.5, '#42536b'], [1, '#2e3d52']]);
  ctx.fillStyle = lensGrad;
  ctx.beginPath();
  ctx.moveTo(lampX - 104, 458);
  ctx.lineTo(lampX - 84, 222);
  ctx.quadraticCurveTo(lampX, 178, lampX + 84, 222);
  ctx.lineTo(lampX + 104, 458);
  ctx.closePath(); ctx.fill();
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(lampX - 104, 458);
  ctx.lineTo(lampX - 84, 222);
  ctx.quadraticCurveTo(lampX, 178, lampX + 84, 222);
  ctx.lineTo(lampX + 104, 458);
  ctx.closePath();
  ctx.clip();
  for (let i = 0; i < 7; i++) {
    const ry = 238 + i * 32;
    ctx.strokeStyle = st.lit ? 'rgba(160,90,20,0.55)' : 'rgba(190,215,245,0.4)';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.ellipse(lampX, ry, 96 - Math.abs(i - 3) * 7, 15, 0, 0, TAU);
    ctx.stroke();
  }
  if (!st.clean) {
    // soot smudges on the glass
    for (let i = 0; i < 26; i++) {
      ctx.fillStyle = 'rgba(24,20,18,0.5)';
      ctx.beginPath();
      ctx.ellipse(lampX - 80 + rng() * 160, 220 + rng() * 230, 12 + rng() * 30, 7 + rng() * 16, rng(), 0, TAU);
      ctx.fill();
    }
  }
  // flame / burner
  if (st.lit) {
    const flick = Math.sin(t * 11) * 4 + Math.sin(t * 23) * 2;
    glow(ctx, lampX, lensY, 300, 'rgba(255,205,90,0.95)', 0.75);
    ctx.fillStyle = '#fff8dc';
    ctx.beginPath();
    ctx.ellipse(lampX, lensY + 6, 30, 62 + flick, 0, 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#ffb84d';
    ctx.beginPath();
    ctx.ellipse(lampX, lensY + 26, 17, 38 + flick * 0.6, 0, 0, TAU);
    ctx.fill();
    // rotating beam sweeping the room windows
    const beamA = Math.sin(t * 0.45) * 0.5;
    ctx.save();
    ctx.translate(lampX, lensY);
    ctx.rotate(beamA);
    const beam = grad(ctx, 0, 0, 760, 0, [[0, 'rgba(255,230,160,0.5)'], [1, 'rgba(255,230,160,0)']]);
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(0, 0); ctx.lineTo(760, -120); ctx.lineTo(760, 120);
    ctx.closePath(); ctx.fill();
    ctx.rotate(Math.PI);
    ctx.beginPath();
    ctx.moveTo(0, 0); ctx.lineTo(760, -120); ctx.lineTo(760, 120);
    ctx.closePath(); ctx.fill();
    ctx.restore();
  } else {
    ctx.fillStyle = '#1d2735';
    rr(ctx, lampX - 16, lensY - 8, 32, 74, 8); ctx.fill();
    ctx.fillStyle = '#39485e';
    ctx.fillRect(lampX - 4, lensY - 30, 8, 24);
  }
  ctx.restore();
  // brass ribs over the glass
  ctx.strokeStyle = '#8a6a34';
  ctx.lineWidth = 7;
  for (const dx of [-104, -52, 0, 52, 104]) {
    ctx.beginPath();
    ctx.moveTo(lampX + dx * 1.14, 466);
    ctx.quadraticCurveTo(lampX + dx * 0.94, 300, lampX + dx * 0.8, 208 + Math.abs(dx) * 0.24);
    ctx.stroke();
  }
  ctx.fillStyle = '#a07c3c';
  ctx.beginPath(); ctx.arc(lampX, 186, 17, 0, TAU); ctx.fill();
  // stairs hatch, bottom left
  ctx.fillStyle = '#241a12';
  rr(ctx, 36, 612, 196, 66, 8); ctx.fill();
  ctx.strokeStyle = '#6b4a2a';
  ctx.lineWidth = 6;
  rr(ctx, 36, 612, 196, 66, 8); ctx.stroke();
  for (let i = 0; i < 4; i++) {
    ctx.fillStyle = '#3d2c1c';
    ctx.fillRect(52 + i * 8, 624 + i * 12, 150 - i * 22, 8);
  }
  // warm lantern light from the character side + vignette
  if (!st.lit) glow(ctx, 640, 420, 560, 'rgba(255,190,110,0.55)', 0.32);
  const vig = ctx.createRadialGradient(640, 380, 380, 640, 400, 900);
  vig.addColorStop(0, 'rgba(0,0,0,0)');
  vig.addColorStop(1, 'rgba(4,6,16,0.55)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, 1280, 800);
}

export function drawCottage(ctx, st, t, seed) {
  const rng = makeRng(seed * 47 + 13);
  // plaster + timber wall
  ctx.fillStyle = grad(ctx, 0, 0, 0, 800, [[0, '#6e5540'], [0.7, '#5d4634'], [1, '#4a3828']]);
  ctx.fillRect(0, 0, 1280, 800);
  speckle(ctx, rng, 0, 0, 1280, 620, 320, ['#ffdcb0', '#2c1c10'], 3);
  ctx.fillStyle = '#3d2a1a';
  for (const bx of [0, 316, 640, 964, 1252]) ctx.fillRect(bx, 0, 28, 620);
  ctx.fillRect(0, 96, 1280, 26);
  // floor
  woodPlanks(ctx, rng, 0, 612, 1280, 188, ['#6e4c30', '#64452c', '#755334']);
  // braided rug
  ctx.save();
  ctx.translate(560, 690);
  ctx.scale(1, 0.26);
  const rugCols = ['#8c4a3a', '#c98a4b', '#6e7a5c', '#a8543c'];
  for (let i = 0; i < 4; i++) {
    ctx.fillStyle = rugCols[i];
    ctx.beginPath(); ctx.arc(0, 0, 300 - i * 58, 0, TAU); ctx.fill();
  }
  ctx.restore();
  // window with storm, center-left
  archedWindow(ctx, rng, t, 372, 140, 170, 280, true, st.lit);
  // stove with fire, far left
  ctx.fillStyle = '#2e2a26';
  rr(ctx, 64, 400, 168, 212, 14); ctx.fill();
  ctx.fillRect(118, 150, 44, 260);
  ctx.fillStyle = '#1d1a17';
  rr(ctx, 88, 448, 120, 104, 40); ctx.fill();
  const flame = Math.sin(t * 9) * 5;
  glow(ctx, 148, 510, 190, 'rgba(255,150,60,0.9)', 0.65);
  ctx.fillStyle = '#ff9a3c';
  ctx.beginPath();
  ctx.ellipse(148, 516, 34, 42 + flame, 0, 0, TAU);
  ctx.fill();
  ctx.fillStyle = '#ffd76e';
  ctx.beginPath();
  ctx.ellipse(148, 528, 19, 26 + flame * 0.5, 0, 0, TAU);
  ctx.fill();
  ctx.fillStyle = '#4a2c18';
  rr(ctx, 104, 540, 88, 14, 7); ctx.fill();
  // kettle on the stove
  ctx.fillStyle = '#54606e';
  ctx.beginPath(); ctx.ellipse(148, 382, 40, 30, 0, 0, TAU); ctx.fill();
  ctx.strokeStyle = '#54606e';
  ctx.lineWidth = 7;
  ctx.beginPath(); ctx.arc(148, 366, 26, Math.PI, 0); ctx.stroke();
  // stairs up, left of window
  ctx.fillStyle = '#33241a';
  ctx.fillRect(252, 300, 104, 312);
  for (let i = 0; i < 7; i++) {
    ctx.fillStyle = i % 2 ? '#5d4230' : '#6e4c30';
    ctx.fillRect(258 + i * 4, 584 - i * 42, 92 - i * 4, 16);
  }
  ctx.strokeStyle = '#8a6a34';
  ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(262, 560); ctx.lineTo(348, 292); ctx.stroke();
  // table center with matches, teapot, bread, lamp
  ctx.fillStyle = '#54382a';
  ctx.fillRect(470, 500, 300, 22);
  ctx.fillRect(492, 522, 20, 96);
  ctx.fillRect(728, 522, 20, 96);
  ctx.fillStyle = '#a8543c';
  ctx.fillRect(470, 500, 300, 8);
  // oil lamp on table
  glow(ctx, 716, 452, 150, 'rgba(255,200,110,0.9)', 0.6);
  ctx.fillStyle = '#7a5a2e';
  rr(ctx, 698, 470, 36, 32, 6); ctx.fill();
  ctx.fillStyle = 'rgba(255,230,170,0.85)';
  ctx.beginPath();
  ctx.moveTo(704, 470);
  ctx.quadraticCurveTo(700, 424, 716, 414);
  ctx.quadraticCurveTo(732, 424, 728, 470);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#fff3c4';
  ctx.beginPath(); ctx.ellipse(716, 452, 6, 13 + Math.sin(t * 12) * 2, 0, 0, TAU); ctx.fill();
  // teapot + cups + bread
  ctx.fillStyle = '#3f6e8c';
  ctx.beginPath(); ctx.ellipse(560, 478, 40, 27, 0, 0, TAU); ctx.fill();
  ctx.beginPath(); ctx.arc(560, 452, 12, 0, TAU); ctx.fill();
  ctx.fillStyle = '#d9b078';
  ctx.beginPath(); ctx.ellipse(648, 486, 42, 17, 0, 0, TAU); ctx.fill();
  ctx.strokeStyle = '#a87c48';
  ctx.lineWidth = 3;
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.moveTo(628 + i * 18, 476);
    ctx.lineTo(638 + i * 18, 488);
    ctx.stroke();
  }
  if (!st.tookMatches) {
    // matchbox on the table
    ctx.fillStyle = '#b0402e';
    rr(ctx, 500, 478, 52, 24, 3); ctx.fill();
    ctx.fillStyle = '#efe3c2';
    ctx.fillRect(506, 484, 40, 12);
    ctx.fillStyle = '#8c3b2e';
    ctx.font = 'bold 11px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('MATCHES', 526, 494);
  }
  // cabinet on the back wall, right of window
  const cabX = 800, cabY = 236;
  ctx.fillStyle = '#4e3826';
  rr(ctx, cabX, cabY, 196, 252, 8); ctx.fill();
  if (st.cabinetOpen) {
    ctx.fillStyle = '#2c1e12';
    rr(ctx, cabX + 14, cabY + 14, 168, 224, 6); ctx.fill();
    ctx.fillStyle = '#6e4c30';
    ctx.fillRect(cabX + 14, cabY + 118, 168, 10);
    // jars inside
    const jarCols = ['#7a9c6e', '#b0763c', '#5d7a9c'];
    for (let i = 0; i < 3; i++) {
      ctx.fillStyle = jarCols[i];
      rr(ctx, cabX + 30 + i * 52, cabY + 66, 38, 52, 8); ctx.fill();
    }
    if (!st.tookOil) drawOilCan(ctx, cabX + 98, cabY + 196, 1.15);
    // open door swung left
    ctx.fillStyle = '#5d4230';
    ctx.save();
    ctx.translate(cabX, cabY);
    ctx.transform(0.42, 0.06, 0, 1, 0, 0);
    rr(ctx, -196, 0, 196, 252, 8); ctx.fill();
    ctx.restore();
  } else {
    ctx.strokeStyle = '#33241a';
    ctx.lineWidth = 5;
    rr(ctx, cabX + 16, cabY + 16, 76, 220, 6); ctx.stroke();
    rr(ctx, cabX + 104, cabY + 16, 76, 220, 6); ctx.stroke();
    // padlock
    ctx.fillStyle = '#c9a24d';
    rr(ctx, cabX + 82, cabY + 128, 34, 30, 5); ctx.fill();
    ctx.strokeStyle = '#8a6a34';
    ctx.lineWidth = 6;
    ctx.beginPath(); ctx.arc(cabX + 99, cabY + 128, 13, Math.PI, 0); ctx.stroke();
    ctx.fillStyle = '#2c2118';
    ctx.beginPath(); ctx.arc(cabX + 99, cabY + 142, 5, 0, TAU); ctx.fill();
  }
  // clothes line with lens cloth
  ctx.strokeStyle = 'rgba(240,230,210,0.8)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(596, 196);
  ctx.quadraticCurveTo(700, 226, 796, 200);
  ctx.stroke();
  if (!st.tookCloth) {
    ctx.fillStyle = '#e8f0f2';
    ctx.beginPath();
    ctx.moveTo(668, 210);
    ctx.quadraticCurveTo(696, 222, 724, 212);
    ctx.lineTo(720, 292);
    ctx.quadraticCurveTo(696, 304, 672, 290);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#9db8c4';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(676, 262); ctx.quadraticCurveTo(696, 272, 716, 262);
    ctx.stroke();
  }
  ctx.fillStyle = '#a8543c';
  ctx.fillRect(612, 204, 44, 62);
  ctx.fillStyle = '#5d7a9c';
  ctx.fillRect(736, 206, 40, 54);
  // key hook by the door
  ctx.fillStyle = '#33241a';
  rr(ctx, 1036, 300, 54, 84, 8); ctx.fill();
  if (!st.tookKey) drawBrassKey(ctx, 1063, 348, 1.5);
  // door to the dock, far right
  ctx.fillStyle = '#3d5a4a';
  rr(ctx, 1128, 268, 124, 344, 10); ctx.fill();
  ctx.strokeStyle = '#26402f';
  ctx.lineWidth = 6;
  rr(ctx, 1144, 288, 92, 130, 8); ctx.stroke();
  rr(ctx, 1144, 440, 92, 140, 8); ctx.stroke();
  ctx.fillStyle = '#c9a24d';
  ctx.beginPath(); ctx.arc(1152, 446, 9, 0, TAU); ctx.fill();
  ctx.fillStyle = '#bcd6ea';
  rr(ctx, 1168, 306, 48, 64, 20); ctx.fill();
  // bed with Keeper Mara, right-center
  const bedX = 846, bedY = 520;
  ctx.fillStyle = '#4e3826';
  rr(ctx, bedX, bedY - 66, 26, 158, 8); ctx.fill();
  rr(ctx, bedX + 330, bedY - 30, 22, 122, 8); ctx.fill();
  ctx.fillStyle = '#e9dcbc';
  rr(ctx, bedX + 8, bedY, 344, 44, 10); ctx.fill();
  // quilt with patches
  const patchCols = ['#a8543c', '#5d7a9c', '#c98a4b', '#6e7a5c', '#8c4a5e', '#d9a05b'];
  for (let i = 0; i < 6; i++) {
    ctx.fillStyle = patchCols[i];
    ctx.fillRect(bedX + 96 + i * 42, bedY + 4, 42, 62);
  }
  ctx.fillStyle = 'rgba(60,30,20,0.25)';
  ctx.fillRect(bedX + 96, bedY + 52, 252, 14);
  // Mara's head on the pillow
  ctx.fillStyle = '#f2e8d2';
  rr(ctx, bedX + 14, bedY - 26, 92, 40, 16); ctx.fill();
  drawMaraHead(ctx, bedX + 62, bedY - 8, t);
  // bedside stool with medicine bottle + book
  ctx.fillStyle = '#54382a';
  ctx.fillRect(bedX - 62, bedY + 34, 56, 12);
  ctx.fillRect(bedX - 54, bedY + 46, 10, 48);
  ctx.fillRect(bedX - 18, bedY + 46, 10, 48);
  ctx.fillStyle = '#7a9c6e';
  rr(ctx, bedX - 48, bedY + 2, 18, 32, 5); ctx.fill();
  ctx.fillStyle = '#6e2f35';
  rr(ctx, bedX - 26, bedY + 20, 34, 14, 3); ctx.fill();
  // cat asleep by the stove
  drawCat(ctx, 300, 646, t);
  // shelf with books, top right
  ctx.fillStyle = '#4e3826';
  ctx.fillRect(1024, 176, 220, 14);
  const bookCols = ['#8c3b2e', '#3f6e8c', '#6e7a5c', '#c98a4b', '#5e4a7a', '#a8546e', '#54606e'];
  let bx = 1036;
  for (let i = 0; i < 7; i++) {
    const bh = 52 + ((i * 37) % 22);
    ctx.fillStyle = bookCols[i];
    ctx.fillRect(bx, 176 - bh, 24, bh);
    bx += 29;
  }
  // warm light + vignette
  glow(ctx, 620, 420, 620, 'rgba(255,190,110,0.6)', 0.3);
  const vig = ctx.createRadialGradient(640, 380, 400, 640, 400, 920);
  vig.addColorStop(0, 'rgba(0,0,0,0)');
  vig.addColorStop(1, 'rgba(10,6,4,0.5)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, 1280, 800);
}

export function drawDock(ctx, st, t, seed) {
  const rng = makeRng(seed * 61 + 29);
  // storm sky
  ctx.fillStyle = grad(ctx, 0, 0, 0, 520, [[0, '#0b1526'], [0.6, '#16283f'], [1, '#24405e']]);
  ctx.fillRect(0, 0, 1280, 520);
  // racing clouds
  for (let i = 0; i < 14; i++) {
    const cx = ((rng() * 1500 + t * (26 + rng() * 30)) % 1560) - 140;
    const cy = 30 + rng() * 190;
    ctx.fillStyle = i % 3 ? 'rgba(38,54,80,0.75)' : 'rgba(58,78,108,0.7)';
    ctx.beginPath();
    ctx.ellipse(cx, cy, 130 + rng() * 150, 26 + rng() * 22, 0, 0, TAU);
    ctx.fill();
  }
  // moon behind cloud
  glow(ctx, 1058, 104, 120, 'rgba(220,235,255,0.8)', 0.5);
  ctx.fillStyle = '#e6eef8';
  ctx.beginPath(); ctx.arc(1058, 104, 34, 0, TAU); ctx.fill();
  ctx.fillStyle = 'rgba(160,180,205,0.6)';
  ctx.beginPath(); ctx.arc(1044, 94, 8, 0, TAU); ctx.fill();
  ctx.beginPath(); ctx.arc(1072, 116, 6, 0, TAU); ctx.fill();
  // sea
  sea(ctx, rng, t, 0, 430, 1280, 370, false);
  // the ship, closer now (hull kept above the dialogue panel)
  ship(ctx, st.lit ? 952 : 918, 424, 1.06, t, st.lit);
  if (st.lit) {
    // wake curving away from the rocks
    ctx.strokeStyle = 'rgba(230,245,255,0.65)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(830, 474);
    ctx.quadraticCurveTo(700, 512, 560, 500);
    ctx.stroke();
  }
  // lighthouse tower, left
  const towerX = 118;
  ctx.fillStyle = grad(ctx, towerX - 90, 0, towerX + 90, 0, [[0, '#8c4a3a'], [0.5, '#c9b8a4'], [1, '#7a4034']]);
  ctx.beginPath();
  ctx.moveTo(towerX - 96, 800);
  ctx.lineTo(towerX - 62, 190);
  ctx.lineTo(towerX + 62, 190);
  ctx.lineTo(towerX + 96, 800);
  ctx.closePath(); ctx.fill();
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(towerX - 96, 800);
  ctx.lineTo(towerX - 62, 190);
  ctx.lineTo(towerX + 62, 190);
  ctx.lineTo(towerX + 96, 800);
  ctx.closePath(); ctx.clip();
  ctx.fillStyle = '#a83c30';
  for (const by of [268, 420, 572]) ctx.fillRect(towerX - 100, by, 200, 74);
  speckle(ctx, rng, towerX - 96, 190, 192, 610, 200, ['#000000', '#ffffff'], 3);
  ctx.restore();
  // lamp room at the top
  ctx.fillStyle = '#2e2a26';
  ctx.fillRect(towerX - 66, 176, 132, 18);
  if (st.lit) {
    glow(ctx, towerX, 128, 240, 'rgba(255,215,120,0.95)', 0.85);
    ctx.fillStyle = '#ffe9a8';
  } else {
    ctx.fillStyle = '#33465e';
  }
  rr(ctx, towerX - 48, 92, 96, 84, 8); ctx.fill();
  ctx.strokeStyle = '#2e2a26';
  ctx.lineWidth = 7;
  for (const dx of [-48, -16, 16, 48]) {
    ctx.beginPath(); ctx.moveTo(towerX + dx, 92); ctx.lineTo(towerX + dx, 176); ctx.stroke();
  }
  ctx.fillStyle = '#23201d';
  ctx.beginPath();
  ctx.moveTo(towerX - 70, 94);
  ctx.quadraticCurveTo(towerX, 34, towerX + 70, 94);
  ctx.closePath(); ctx.fill();
  if (st.lit) {
    // great rotating beam over the sea
    const beamA = Math.sin(t * 0.45) * 0.34 + 0.12;
    ctx.save();
    ctx.translate(towerX, 132);
    ctx.rotate(beamA);
    const beam = grad(ctx, 0, 0, 1150, 0, [[0, 'rgba(255,236,170,0.55)'], [1, 'rgba(255,236,170,0)']]);
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(0, 0); ctx.lineTo(1150, -150); ctx.lineTo(1150, 190);
    ctx.closePath(); ctx.fill();
    ctx.restore();
  }
  // cottage door in the tower base
  ctx.fillStyle = '#3d5a4a';
  rr(ctx, towerX + 6, 560, 74, 150, 34); ctx.fill();
  ctx.fillStyle = '#c9a24d';
  ctx.beginPath(); ctx.arc(towerX + 66, 640, 7, 0, TAU); ctx.fill();
  glow(ctx, towerX + 43, 596, 60, 'rgba(255,200,110,0.8)', 0.5);
  ctx.fillStyle = '#ffd98a';
  rr(ctx, towerX + 28, 580, 30, 34, 14); ctx.fill();
  // rocky shore
  ctx.fillStyle = '#2c3442';
  ctx.beginPath();
  ctx.moveTo(0, 800);
  ctx.lineTo(0, 660);
  ctx.quadraticCurveTo(240, 596, 470, 640);
  ctx.quadraticCurveTo(700, 684, 900, 700);
  ctx.quadraticCurveTo(1120, 716, 1280, 700);
  ctx.lineTo(1280, 800);
  ctx.closePath(); ctx.fill();
  for (let i = 0; i < 26; i++) {
    const rx = rng() * 1280;
    const ry = 646 + rng() * 130;
    ctx.fillStyle = ['#39445a', '#232b3a', '#46536c'][(rng() * 3) | 0];
    ctx.beginPath();
    ctx.ellipse(rx, ry, 34 + rng() * 70, 13 + rng() * 20, rng() * 0.4 - 0.2, 0, TAU);
    ctx.fill();
  }
  // foam where waves hit the rocks
  for (let i = 0; i < 20; i++) {
    const fx = 420 + rng() * 860;
    const fy = 664 + Math.sin(t * 2 + i) * 6 + rng() * 26;
    ctx.fillStyle = 'rgba(235,248,255,0.75)';
    ctx.beginPath();
    ctx.ellipse(fx, fy, 26 + rng() * 44, 6 + rng() * 7, 0, 0, TAU);
    ctx.fill();
  }
  // wooden jetty
  ctx.save();
  ctx.translate(560, 668);
  ctx.rotate(0.035);
  woodPlanks(ctx, rng, 0, 0, 520, 44, ['#5d4630', '#543f2b', '#654c34']);
  ctx.fillStyle = '#3d2c1c';
  for (const px of [30, 180, 330, 480]) ctx.fillRect(px, 40, 18, 66);
  ctx.restore();
  // crates and barrels on the shore, clear of the dialogue panel
  drawCrate(ctx, 252, 596, 92, st.crateOpen);
  drawBarrel(ctx, 176, 618);
  drawBarrel(ctx, 1128, 646);
  // rope coil
  ctx.strokeStyle = '#a8875a';
  ctx.lineWidth = 7;
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.ellipse(742, 706, 44 - i * 11, 13 - i * 3, 0, 0, TAU);
    ctx.stroke();
  }
  // lantern post, clear of the ship
  ctx.fillStyle = '#2c2118';
  ctx.fillRect(1146, 470, 12, 196);
  ctx.fillRect(1118, 462, 68, 12);
  glow(ctx, 1178, 506, 110, 'rgba(255,200,110,0.9)', 0.65);
  ctx.fillStyle = '#3a2c14';
  rr(ctx, 1160, 482, 36, 46, 6); ctx.fill();
  ctx.fillStyle = '#ffd98a';
  rr(ctx, 1166, 488, 24, 34, 4); ctx.fill();
  // gulls wheeling
  ctx.strokeStyle = 'rgba(230,240,250,0.9)';
  ctx.lineWidth = 3.4;
  for (let i = 0; i < 5; i++) {
    const gx = 560 + i * 130 + Math.sin(t * 0.7 + i * 2) * 34;
    const gy = 196 + (i % 3) * 44 + Math.cos(t * 0.9 + i) * 12;
    const flap = Math.sin(t * 7 + i * 1.7) * 8;
    ctx.beginPath();
    ctx.moveTo(gx - 20, gy + flap);
    ctx.quadraticCurveTo(gx - 6, gy - 7, gx, gy);
    ctx.quadraticCurveTo(gx + 6, gy - 7, gx + 20, gy + flap);
    ctx.stroke();
  }
  rain(ctx, rng, t, 150, 0.42, 0.55);
  const vig = ctx.createRadialGradient(640, 380, 400, 640, 400, 920);
  vig.addColorStop(0, 'rgba(0,0,0,0)');
  vig.addColorStop(1, 'rgba(4,6,16,0.5)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, 1280, 800);
}

function drawCrate(ctx, x, y, size, open) {
  ctx.fillStyle = '#7a5a38';
  ctx.fillRect(x, y, size, size * 0.82);
  ctx.strokeStyle = '#4e3820';
  ctx.lineWidth = 5;
  ctx.strokeRect(x + 3, y + 3, size - 6, size * 0.82 - 6);
  ctx.beginPath();
  ctx.moveTo(x, y); ctx.lineTo(x + size, y + size * 0.82);
  ctx.moveTo(x + size, y); ctx.lineTo(x, y + size * 0.82);
  ctx.stroke();
  if (open) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(-0.85);
    ctx.fillStyle = '#8a6a42';
    ctx.fillRect(0, -16, size, 16);
    ctx.restore();
    ctx.fillStyle = '#2c1e10';
    ctx.fillRect(x + 6, y + 2, size - 12, 14);
  }
}

function drawBarrel(ctx, x, y) {
  ctx.fillStyle = '#6e4c2c';
  ctx.beginPath();
  ctx.ellipse(x + 34, y + 42, 36, 44, 0, 0, TAU);
  ctx.fill();
  ctx.strokeStyle = '#3a2c1a';
  ctx.lineWidth = 5;
  for (const dy of [8, 42, 76]) {
    ctx.beginPath();
    ctx.ellipse(x + 34, y + dy, 35 - Math.abs(dy - 42) * 0.22, 9, 0, 0, Math.PI);
    ctx.stroke();
  }
  ctx.fillStyle = '#8a6238';
  ctx.beginPath(); ctx.ellipse(x + 34, y + 2, 27, 8, 0, 0, TAU); ctx.fill();
}

function drawCat(ctx, x, y, t) {
  const breathe = Math.sin(t * 1.6) * 1.6;
  ctx.fillStyle = '#3a3f4a';
  ctx.beginPath();
  ctx.ellipse(x, y, 52, 24 + breathe, 0, 0, TAU);
  ctx.fill();
  ctx.beginPath(); ctx.arc(x + 44, y - 8, 19, 0, TAU); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x + 32, y - 22); ctx.lineTo(x + 36, y - 38); ctx.lineTo(x + 46, y - 24);
  ctx.moveTo(x + 48, y - 24); ctx.lineTo(x + 58, y - 38); ctx.lineTo(x + 60, y - 20);
  ctx.fill();
  ctx.strokeStyle = '#3a3f4a';
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.moveTo(x - 48, y + 6);
  ctx.quadraticCurveTo(x - 78, y - 6, x - 70, y - 26 + Math.sin(t * 2.2) * 4);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(230,235,245,0.75)';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(x + 38, y - 8); ctx.lineTo(x + 46, y - 8);
  ctx.stroke();
  ctx.fillStyle = 'rgba(230,235,245,0.8)';
  ctx.font = 'italic 17px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText('z', x + 66, y - 34 + Math.sin(t * 1.6) * 3);
  ctx.font = 'italic 13px Georgia, serif';
  ctx.fillText('z', x + 80, y - 50 + Math.sin(t * 1.6 + 1) * 3);
}

function drawMaraHead(ctx, x, y, t) {
  // Keeper Mara: grey bun, spectacles, kind tired face
  ctx.fillStyle = '#e8b48f';
  ctx.beginPath(); ctx.arc(x, y, 27, 0, TAU); ctx.fill();
  ctx.fillStyle = '#b9bcc4';
  ctx.beginPath(); ctx.arc(x - 4, y - 20, 24, Math.PI * 0.95, Math.PI * 2.05); ctx.fill();
  ctx.beginPath(); ctx.arc(x - 26, y - 26, 11, 0, TAU); ctx.fill();
  // closed resting eyes, small smile
  ctx.strokeStyle = '#5d4030';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(x - 4, y + 1); ctx.quadraticCurveTo(x + 3, y + 5, x + 10, y + 1);
  ctx.moveTo(x + 16, y + 1); ctx.quadraticCurveTo(x + 22, y + 5, x + 27, y + 1);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x + 12, y + 13, 8, 0.15 * Math.PI, 0.8 * Math.PI);
  ctx.stroke();
  ctx.fillStyle = 'rgba(232,130,110,0.5)';
  ctx.beginPath(); ctx.arc(x + 26, y + 10, 6, 0, TAU); ctx.fill();
  // breathing shoulder under the quilt edge
  ctx.fillStyle = '#7a9c8c';
  ctx.beginPath();
  ctx.ellipse(x + 34, y + 26 + Math.sin(t * 1.3) * 1.6, 30, 15, 0, 0, TAU);
  ctx.fill();
}

// Wren, the apprentice: yellow oilskin, red scarf, storm lantern in hand.
export function drawWren(ctx, x, feetY, facing, walkPhase, t, scale = 1) {
  const h = 188 * scale;
  const bob = walkPhase > 0 ? Math.abs(Math.sin(walkPhase)) * 6 : Math.sin(t * 1.8) * 1.6;
  const topY = feetY - h - bob;
  ctx.save();
  ctx.translate(x, 0);
  ctx.scale(facing * scale, scale);
  // soft shadow
  ctx.fillStyle = 'rgba(6,8,18,0.4)';
  ctx.beginPath(); ctx.ellipse(0, feetY / scale + 4, 44, 10, 0, 0, TAU); ctx.fill();
  const legSwing = walkPhase > 0 ? Math.sin(walkPhase) * 26 : 0;
  // boots and legs
  ctx.strokeStyle = '#33404f';
  ctx.lineWidth = 15;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-8, feetY / scale - 62);
  ctx.lineTo(-8 + legSwing, feetY / scale - 8);
  ctx.moveTo(10, feetY / scale - 62);
  ctx.lineTo(10 - legSwing, feetY / scale - 8);
  ctx.stroke();
  ctx.fillStyle = '#241a12';
  for (const [bx] of [[-8 + legSwing], [10 - legSwing]]) {
    rr(ctx, bx - 8, feetY / scale - 16, 30, 14, 5);
    ctx.fill();
  }
  // oilskin coat
  const coatTop = topY / scale + 58;
  ctx.fillStyle = grad(ctx, 0, coatTop, 0, feetY / scale - 40, [[0, '#e3ac3c'], [1, '#c78d27']]);
  ctx.beginPath();
  ctx.moveTo(-30, coatTop);
  ctx.quadraticCurveTo(-40, coatTop + 66, -34, feetY / scale - 44);
  ctx.quadraticCurveTo(0, feetY / scale - 34, 36, feetY / scale - 44);
  ctx.quadraticCurveTo(42, coatTop + 66, 30, coatTop);
  ctx.quadraticCurveTo(0, coatTop - 14, -30, coatTop);
  ctx.fill();
  ctx.strokeStyle = 'rgba(120,78,16,0.7)';
  ctx.lineWidth = 3.4;
  ctx.beginPath(); ctx.moveTo(2, coatTop + 4); ctx.lineTo(2, feetY / scale - 42); ctx.stroke();
  ctx.fillStyle = '#6e4c14';
  for (let i = 0; i < 3; i++) {
    ctx.beginPath(); ctx.arc(12, coatTop + 26 + i * 30, 4.4, 0, TAU); ctx.fill();
  }
  // belt
  ctx.fillStyle = '#5d4030';
  ctx.fillRect(-36, coatTop + 74, 74, 11);
  ctx.fillStyle = '#c9a24d';
  ctx.fillRect(-4, coatTop + 75, 15, 9);
  // arms: front arm swings, back arm holds the lantern up
  const armSwing = walkPhase > 0 ? Math.sin(walkPhase) * 18 : Math.sin(t * 1.8) * 3;
  ctx.strokeStyle = '#d29c2e';
  ctx.lineWidth = 14;
  ctx.beginPath();
  ctx.moveTo(24, coatTop + 16);
  ctx.quadraticCurveTo(44, coatTop + 52, 38 + armSwing, coatTop + 88);
  ctx.stroke();
  ctx.fillStyle = '#eebd96';
  ctx.beginPath(); ctx.arc(38 + armSwing, coatTop + 92, 8.5, 0, TAU); ctx.fill();
  ctx.strokeStyle = '#c78d27';
  ctx.beginPath();
  ctx.moveTo(-24, coatTop + 16);
  ctx.quadraticCurveTo(-52, coatTop + 44, -58, coatTop + 78);
  ctx.stroke();
  // storm lantern
  const lx = -58, ly = coatTop + 96;
  glow(ctx, lx, ly + 16, 92, 'rgba(255,205,110,0.9)', 0.55);
  ctx.strokeStyle = '#2c2118';
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.arc(lx, ly - 12, 10, Math.PI, 0); ctx.stroke();
  ctx.fillStyle = '#3a2c14';
  rr(ctx, lx - 15, ly - 8, 30, 42, 6); ctx.fill();
  ctx.fillStyle = '#ffd98a';
  rr(ctx, lx - 9, ly - 2, 18, 30, 4); ctx.fill();
  ctx.fillStyle = '#fff3c4';
  ctx.beginPath();
  ctx.ellipse(lx, ly + 14, 5, 10 + Math.sin(t * 13) * 1.6, 0, 0, TAU);
  ctx.fill();
  // scarf
  ctx.fillStyle = '#b0402e';
  rr(ctx, -24, coatTop - 16, 50, 20, 9); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-20, coatTop + 2);
  ctx.quadraticCurveTo(-40 - Math.sin(t * 3.1) * 6, coatTop + 34, -30, coatTop + 58);
  ctx.lineTo(-12, coatTop + 52);
  ctx.quadraticCurveTo(-16, coatTop + 26, -8, coatTop + 4);
  ctx.closePath(); ctx.fill();
  // head: bob hair behind the face, fringe above the eyes
  const headY = topY / scale + 30;
  ctx.fillStyle = '#3a2a20';
  ctx.beginPath();
  ctx.ellipse(-2, headY + 1, 29, 33, 0, 0, TAU);
  ctx.fill();
  ctx.fillStyle = '#eebd96';
  ctx.beginPath(); ctx.arc(4, headY, 24, 0, TAU); ctx.fill();
  ctx.fillStyle = '#3a2a20';
  ctx.beginPath();
  ctx.arc(2, headY - 8, 25, Math.PI * 1.02, Math.PI * 1.98);
  ctx.quadraticCurveTo(14, headY - 16, 2, headY - 13);
  ctx.quadraticCurveTo(-12, headY - 16, -22, headY - 6);
  ctx.closePath(); ctx.fill();
  // sou'wester hat brim
  ctx.fillStyle = '#e3ac3c';
  ctx.beginPath(); ctx.ellipse(0, headY - 20, 40, 10, -0.06, 0, TAU); ctx.fill();
  ctx.beginPath(); ctx.ellipse(0, headY - 30, 25, 15, 0, Math.PI, 0); ctx.fill();
  // eyes looking toward facing, brows, mouth
  ctx.fillStyle = '#2c2118';
  ctx.beginPath(); ctx.arc(12, headY + 2, 3.2, 0, TAU); ctx.fill();
  ctx.beginPath(); ctx.arc(23, headY + 2, 3.2, 0, TAU); ctx.fill();
  ctx.strokeStyle = '#5d4030';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(7, headY - 5); ctx.lineTo(16, headY - 3);
  ctx.moveTo(19, headY - 3); ctx.lineTo(27, headY - 5);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(17, headY + 13, 6, 0.1 * Math.PI, 0.75 * Math.PI);
  ctx.stroke();
  ctx.fillStyle = 'rgba(232,130,110,0.55)';
  ctx.beginPath(); ctx.arc(26, headY + 10, 5.4, 0, TAU); ctx.fill();
  ctx.restore();
}

export function drawBrassKey(ctx, x, y, s = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.strokeStyle = '#c9a24d';
  ctx.lineWidth = 6;
  ctx.beginPath(); ctx.arc(0, -16, 11, 0, TAU); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(0, -5); ctx.lineTo(0, 26); ctx.stroke();
  ctx.lineWidth = 5.4;
  ctx.beginPath();
  ctx.moveTo(0, 14); ctx.lineTo(13, 14);
  ctx.moveTo(0, 25); ctx.lineTo(11, 25);
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,240,190,0.85)';
  ctx.beginPath(); ctx.arc(-4, -20, 3, 0, TAU); ctx.fill();
  ctx.restore();
}

export function drawOilCan(ctx, x, y, s = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.fillStyle = '#8c4a3a';
  rr(ctx, -24, -30, 48, 58, 9); ctx.fill();
  ctx.fillStyle = '#a85c46';
  rr(ctx, -24, -30, 48, 16, 9); ctx.fill();
  // spout
  ctx.strokeStyle = '#6e382a';
  ctx.lineWidth = 9;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(16, -26);
  ctx.quadraticCurveTo(40, -44, 52, -58);
  ctx.stroke();
  ctx.fillStyle = '#c9a24d';
  ctx.beginPath(); ctx.arc(54, -60, 6, 0, TAU); ctx.fill();
  // handle
  ctx.strokeStyle = '#5d2f22';
  ctx.lineWidth = 7;
  ctx.beginPath(); ctx.arc(-26, 0, 17, Math.PI * 0.5, Math.PI * 1.5); ctx.stroke();
  ctx.fillStyle = '#efe3c2';
  ctx.font = 'bold 14px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('OIL', 0, 6);
  ctx.restore();
}

export function drawItemIcon(ctx, item, x, y, s = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  if (item === 'key') {
    ctx.rotate(0.5);
    drawBrassKey(ctx, 0, 2, 1.05);
  } else if (item === 'oil') {
    drawOilCan(ctx, -8, 8, 0.92);
  } else if (item === 'cloth') {
    ctx.fillStyle = '#e8f0f2';
    ctx.beginPath();
    ctx.moveTo(-24, -26);
    ctx.quadraticCurveTo(0, -16, 24, -26);
    ctx.lineTo(20, 26);
    ctx.quadraticCurveTo(0, 34, -20, 26);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#9db8c4';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-18, 8); ctx.quadraticCurveTo(0, 16, 18, 8);
    ctx.moveTo(-16, 20); ctx.quadraticCurveTo(0, 27, 16, 20);
    ctx.stroke();
    ctx.fillStyle = '#7a9c6e';
    ctx.beginPath(); ctx.arc(10, -12, 5, 0, TAU); ctx.fill();
  } else if (item === 'matches') {
    ctx.fillStyle = '#b0402e';
    rr(ctx, -33, -14, 66, 30, 4); ctx.fill();
    ctx.fillStyle = '#efe3c2';
    ctx.fillRect(-28, -8, 56, 18);
    ctx.fillStyle = '#8c3b2e';
    ctx.font = 'bold 10.5px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('MATCHES', 0, 5);
    // one match leaning on the box
    ctx.strokeStyle = '#d9b078';
    ctx.lineWidth = 4.4;
    ctx.beginPath(); ctx.moveTo(16, -14); ctx.lineTo(34, -38); ctx.stroke();
    ctx.fillStyle = '#8c3b2e';
    ctx.beginPath(); ctx.arc(35, -40, 5.4, 0, TAU); ctx.fill();
  } else if (item === 'crank') {
    ctx.strokeStyle = '#c9a24d';
    ctx.lineWidth = 9;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-30, 18); ctx.lineTo(6, 18); ctx.lineTo(6, -16); ctx.lineTo(32, -16);
    ctx.stroke();
    ctx.fillStyle = '#6e4526';
    rr(ctx, 20, -25, 26, 17, 7); ctx.fill();
    ctx.fillStyle = '#8a6a34';
    ctx.beginPath(); ctx.arc(-30, 18, 10, 0, TAU); ctx.fill();
    ctx.fillStyle = '#2c2118';
    ctx.beginPath(); ctx.arc(-30, 18, 4.4, 0, TAU); ctx.fill();
  }
  ctx.restore();
}

export function drawPortrait(ctx, who, x, y, size) {
  ctx.save();
  ctx.translate(x, y);
  const r = size / 2;
  ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.clip();
  ctx.fillStyle = who === 'mara' ? '#5d4a3a' : '#27405e';
  ctx.fillRect(-r, -r, size, size);
  if (who === 'mara') {
    ctx.fillStyle = '#7a9c8c';
    ctx.beginPath(); ctx.ellipse(0, r * 0.95, r * 0.85, r * 0.55, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#e8b48f';
    ctx.beginPath(); ctx.arc(0, -r * 0.08, r * 0.52, 0, TAU); ctx.fill();
    ctx.fillStyle = '#b9bcc4';
    ctx.beginPath(); ctx.arc(-r * 0.06, -r * 0.42, r * 0.5, Math.PI * 0.95, Math.PI * 2.05); ctx.fill();
    ctx.beginPath(); ctx.arc(-r * 0.52, -r * 0.52, r * 0.22, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#5d4030';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-r * 0.3, -r * 0.06); ctx.quadraticCurveTo(-r * 0.18, r * 0.02, -r * 0.06, -r * 0.06);
    ctx.moveTo(r * 0.12, -r * 0.06); ctx.quadraticCurveTo(r * 0.24, r * 0.02, r * 0.36, -r * 0.06);
    ctx.stroke();
    ctx.beginPath(); ctx.arc(r * 0.04, r * 0.2, r * 0.18, 0.15 * Math.PI, 0.8 * Math.PI); ctx.stroke();
  } else {
    // Wren
    ctx.fillStyle = '#e3ac3c';
    ctx.beginPath(); ctx.ellipse(0, r * 1.0, r * 0.9, r * 0.6, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#b0402e';
    rr(ctx, -r * 0.5, r * 0.42, r, r * 0.34, r * 0.16); ctx.fill();
    ctx.fillStyle = '#3a2a20';
    ctx.beginPath();
    ctx.ellipse(-r * 0.06, -r * 0.08, r * 0.58, r * 0.62, 0, 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#eebd96';
    ctx.beginPath(); ctx.arc(r * 0.04, -r * 0.1, r * 0.5, 0, TAU); ctx.fill();
    ctx.fillStyle = '#3a2a20';
    ctx.beginPath();
    ctx.arc(0, -r * 0.24, r * 0.52, Math.PI * 1.02, Math.PI * 1.98);
    ctx.quadraticCurveTo(r * 0.24, -r * 0.4, 0, -r * 0.34);
    ctx.quadraticCurveTo(-r * 0.28, -r * 0.4, -r * 0.5, -r * 0.2);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#e3ac3c';
    ctx.beginPath(); ctx.ellipse(0, -r * 0.52, r * 0.82, r * 0.2, -0.05, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.ellipse(0, -r * 0.68, r * 0.5, r * 0.3, 0, Math.PI, 0); ctx.fill();
    ctx.fillStyle = '#2c2118';
    ctx.beginPath(); ctx.arc(r * 0.14, -r * 0.08, 3.6, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.arc(r * 0.38, -r * 0.08, 3.6, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#5d4030';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(r * 0.24, r * 0.16, r * 0.15, 0.1 * Math.PI, 0.75 * Math.PI); ctx.stroke();
    ctx.fillStyle = 'rgba(232,130,110,0.55)';
    ctx.beginPath(); ctx.arc(r * 0.46, r * 0.1, r * 0.11, 0, TAU); ctx.fill();
  }
  ctx.restore();
  ctx.strokeStyle = '#c9a24d';
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.arc(x, y, size / 2, 0, TAU); ctx.stroke();
}

export function drawTitleScene(ctx, st, t, seed) {
  // Reuse the dock painting as the title backdrop, darkened for text.
  drawDock(ctx, st, t, seed);
  ctx.fillStyle = 'rgba(6,10,24,0.42)';
  ctx.fillRect(0, 0, 1280, 800);
}
