/* ---------------- fonts & title animations ---------------- */
export const FONTS = [
  { id: 'anton', label: 'Anton – đứng, đậm (streetwear)', family: 'Anton', weight: 400 },
  { id: 'oswald', label: 'Oswald – đứng, thể thao', family: 'Oswald', weight: 700 },
  { id: 'bigshoulders', label: 'Big Shoulders – cao, đô thị', family: 'Big Shoulders Display', weight: 900 },
  { id: 'barlow', label: 'Barlow Condensed – gọn, hiện đại', family: 'Barlow Condensed', weight: 800 },
  { id: 'montserrat', label: 'Montserrat Black – thương hiệu', family: 'Montserrat', weight: 900 },
  { id: 'spartan', label: 'League Spartan – hình học, mạnh', family: 'League Spartan', weight: 800 },
  { id: 'unbounded', label: 'Unbounded – bè ngang, Gen Z', family: 'Unbounded', weight: 800 },
  { id: 'bevietnam', label: 'Be Vietnam Pro – sạch, dễ đọc', family: 'Be Vietnam Pro', weight: 800 },
  { id: 'playfair', label: 'Playfair Display – sang, tạp chí', family: 'Playfair Display', weight: 800 },
  { id: 'prata', label: 'Prata – thanh lịch, high-fashion', family: 'Prata', weight: 400 },
  { id: 'cormorant', label: 'Cormorant – cao cấp, mảnh', family: 'Cormorant Garamond', weight: 700 },
  { id: 'dancing', label: 'Dancing Script – chữ viết tay', family: 'Dancing Script', weight: 700 },
  { id: 'poppins', label: 'Poppins – trơn, gọn', family: 'Poppins', weight: 600 },
];
export const fontOf = id => FONTS.find(f => f.id === id) || FONTS[0];
export const fontCss = (f, px) => `${f.weight} ${px}px "${f.family}", Impact, sans-serif`;

export const ANIMS = [
  ['fade', 'Mờ dần + thu nhỏ'], ['accordion', 'Accordion – xếp ly mở ra'], ['bounce', 'Bounce – rơi nảy'],
  ['boxed', 'Boxed – hộp trắng'], ['clock', 'Clock – xoay kim đồng hồ'], ['conveyor', 'Conveyor – băng chuyền'],
  ['elastic', 'Elastic – co giãn'], ['expand', 'Expand – giãn chữ'], ['flicker', 'Flicker – chập chờn'],
  ['flooded', 'Flooded – nước dâng'], ['hangman', 'Hangman – gõ chữ'], ['interlock', 'Interlock – đan xen'],
  ['outline', 'Outline – khung viền'], ['peakup', 'Peak Up – trồi lên'], ['radiate', 'Radiate – tỏa sóng'],
  ['repeat', 'Repeat – lặp nền'], ['rolling', 'Rolling – lăn'], ['shuffle', 'Shuffle – xáo chữ'],
  ['sliced', 'Sliced – cắt đôi'], ['springy', 'Springy – lò xo'], ['uncover', 'Uncover – thanh quét'],
];

const cl = v => Math.min(1, Math.max(0, v));
const eOut = p => 1 - Math.pow(1 - cl(p), 3);
const eBack = p => { p = cl(p); const s = 1.70158; return 1 + (s + 1) * Math.pow(p - 1, 3) + s * Math.pow(p - 1, 2); };
const eElastic = p => { p = cl(p); if (p === 0 || p === 1) return p; return Math.pow(2, -10 * p) * Math.sin((p * 10 - 0.75) * (2 * Math.PI / 3)) + 1; };
const eBounce = p => { p = cl(p); const n = 7.5625, d = 2.75;
  if (p < 1 / d) return n * p * p; if (p < 2 / d) return n * (p -= 1.5 / d) * p + .75;
  if (p < 2.5 / d) return n * (p -= 2.25 / d) * p + .9375; return n * (p -= 2.625 / d) * p + .984375; };
const rnd = (a, b) => { const x = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return x - Math.floor(x); };
const stag = (i, n, p, spread = 0.5) => cl((p - (n > 1 ? i / (n - 1) : 0) * spread) / (1 - spread));
const GLYPHS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#%&*';

// lays letters out centred on x=0 using current ctx.font
function lay(ctx, text) {
  const chars = [...text]; const ws = chars.map(ch => ctx.measureText(ch).width);
  const total = ws.reduce((a, b) => a + b, 0); let x = -total / 2;
  return { total, list: chars.map((ch, i) => { const o = { ch, w: ws[i], cx: x + ws[i] / 2 }; x += ws[i]; return o; }) };
}

/** Draws one animated line. ctx is translated so (0,0) is the line centre; p = 0..1 entry progress, t = seconds into clip. */
function drawLine(ctx, anim, text, size, p, t, W) {
  const L = lay(ctx, text), n = L.list.length, half = size * 0.62;
  const each = (fn) => L.list.forEach((l, i) => { ctx.save(); fn(l, i); ctx.restore(); });
  const put = l => ctx.fillText(l.ch, l.cx, 0);
  switch (anim) {
    case 'accordion': each((l, i) => { const e = eOut(stag(i, n, p)); if (e <= 0) return; ctx.translate(l.cx, 0); ctx.scale(e, 1); ctx.fillText(l.ch, 0, 0); }); break;
    case 'bounce': each((l, i) => { const q = stag(i, n, p, .55); if (q <= 0) return; ctx.translate(0, -(1 - eBounce(q)) * size * 1.4); put(l); }); break;
    case 'boxed': {
      const pad = size * 0.28, bw = L.total + pad * 2, bh = size * 1.15, g = eOut(p / 0.55);
      ctx.save(); ctx.shadowColor = 'transparent'; ctx.fillStyle = '#fff';
      ctx.translate(0, 0); ctx.rotate(-0.05 * (1 - eOut(p)));
      ctx.fillRect(-bw / 2, -bh / 2, bw * g, bh);
      ctx.fillStyle = '#111'; ctx.globalAlpha = cl((p - .35) / .4); ctx.fillText(text, 0, 0); ctx.restore(); break;
    }
    case 'clock': each((l, i) => { const q = eBack(stag(i, n, p)); if (stag(i, n, p) <= 0) return; ctx.translate(l.cx, 0); ctx.rotate(-(1 - q) * Math.PI / 2); ctx.globalAlpha *= cl(stag(i, n, p) * 3); ctx.fillText(l.ch, 0, 0); }); break;
    case 'conveyor': {
      ctx.save(); ctx.beginPath(); ctx.rect(-W / 2, -half * 1.3, W, half * 2.6); ctx.clip();
      each((l, i) => { const q = eOut(stag(i, n, p, .4)); ctx.translate((1 - q) * W * 0.9, 0); put(l); }); ctx.restore(); break;
    }
    case 'elastic': { const s = eElastic(p); ctx.scale(s, s); ctx.fillText(text, 0, 0); break; }
    case 'expand': { const e = eOut(p); ctx.globalAlpha *= cl(p * 2); each(l => { ctx.translate(l.cx * (0.15 + 0.85 * e), 0); ctx.scale(1.3 - 0.3 * e, 1.3 - 0.3 * e); ctx.fillText(l.ch, 0, 0); }); break; }
    case 'flicker': { const fr = Math.floor(t * 24); each((l, i) => { const th = rnd(i, 1) * 0.7;
      const on = p >= 1 || (p > th && rnd(i, fr) > 0.35); if (!on) return; ctx.globalAlpha *= p >= 1 ? 1 : 0.5 + 0.5 * rnd(i, fr + 7); put(l); }); break; }
    case 'flooded': {
      ctx.save(); ctx.lineWidth = Math.max(2, size * 0.03); ctx.strokeStyle = '#fff'; ctx.shadowColor = 'transparent';
      ctx.globalAlpha *= cl(p * 4); ctx.strokeText(text, 0, 0); ctx.restore();
      const lvl = half - eOut(p) * half * 2.2;           // mặt nước dâng từ dưới lên
      ctx.save(); ctx.beginPath(); ctx.moveTo(-L.total, half * 1.5);
      for (let x = -L.total; x <= L.total; x += size * 0.1) ctx.lineTo(x, lvl + Math.sin(x / size * 4 + t * 8) * size * 0.06 * (1 - p));
      ctx.lineTo(L.total, half * 1.5); ctx.closePath(); ctx.clip(); ctx.fillText(text, 0, 0); ctx.restore(); break;
    }
    case 'hangman': {
      const k = Math.floor(cl(p * 1.15) * n); L.list.slice(0, k).forEach(put);
      const blink = p < 1 || Math.floor(t * 2.5) % 2 === 0;
      if (blink && t < 2.2) { const last = k ? L.list[k - 1] : null; const x = last ? last.cx + last.w / 2 + size * 0.06 : -L.total / 2;
        ctx.save(); ctx.shadowColor = 'transparent'; ctx.fillRect(x, -half * 0.85, size * 0.12, half * 1.7); ctx.restore(); }
      break;
    }
    case 'interlock': each((l, i) => { const q = eOut(stag(i, n, p, .3)); ctx.translate(0, (i % 2 ? 1 : -1) * (1 - q) * size * 1.6); ctx.globalAlpha *= cl(q * 2); put(l); }); break;
    case 'outline': {
      const pad = size * 0.3, bw = L.total + pad * 2, bh = size * 1.2, per = 2 * (bw + bh), d = eOut(p / 0.65) * per;
      ctx.save(); ctx.shadowColor = 'transparent'; ctx.strokeStyle = '#fff'; ctx.lineWidth = Math.max(3, size * 0.05);
      ctx.setLineDash([d, per]); ctx.strokeRect(-bw / 2, -bh / 2, bw, bh); ctx.restore();
      ctx.globalAlpha *= cl((p - .3) / .5); ctx.fillText(text, 0, 0); break;
    }
    case 'peakup': {
      ctx.save(); ctx.beginPath(); ctx.rect(-W / 2, -half * 1.4, W, half * 2.35); ctx.clip();
      each((l, i) => { const q = eOut(stag(i, n, p, .5)); ctx.translate(0, (1 - q) * size * 1.3); put(l); }); ctx.restore(); break;
    }
    case 'radiate': {
      for (let k = 3; k >= 1; k--) { const s = 1 + (eOut(p) * 0.25 + k * 0.12) * (1 - p * 0.6);
        ctx.save(); ctx.scale(s, s); ctx.globalAlpha *= (1 - p) * 0.5 / k + (p >= 1 ? 0 : 0); ctx.lineWidth = Math.max(1.5, size * 0.02); ctx.strokeStyle = '#fff'; ctx.shadowColor = 'transparent'; ctx.strokeText(text, 0, 0); ctx.restore(); }
      const s = 0.85 + 0.15 * eBack(p); ctx.scale(s, s); ctx.globalAlpha *= cl(p * 2); ctx.fillText(text, 0, 0); break;
    }
    case 'repeat': {
      ctx.save(); ctx.shadowColor = 'transparent'; ctx.strokeStyle = 'rgba(255,255,255,.45)'; ctx.lineWidth = Math.max(1.5, size * 0.02);
      ctx.globalAlpha *= cl(p * 1.5); const rowH = size * 1.05, row = text + '   ' + text + '   ' + text + '   ' + text;
      const rw = ctx.measureText(text + '   ').width;
      for (let r = -3; r <= 3; r++) { if (r === 0) continue; const dir = r % 2 ? 1 : -1; const off = ((t * size * 0.8 * dir) % rw + rw) % rw;
        ctx.strokeText(row, -off + (dir > 0 ? 0 : -rw / 2), r * rowH); }
      ctx.restore(); const s = 1.15 - 0.15 * eOut(p); ctx.scale(s, s); ctx.globalAlpha *= cl(p * 2); ctx.fillText(text, 0, 0); break;
    }
    case 'rolling': {
      ctx.save(); ctx.beginPath(); ctx.rect(-W / 2, -half * 1.4, W, half * 2.35); ctx.clip();
      each((l, i) => { const q = eOut(stag(i, n, p, .45)); const ang = (1 - q) * Math.PI / 2;
        ctx.translate(l.cx, -(1 - q) * size * 0.6); ctx.scale(1, Math.max(0.001, Math.cos(ang))); ctx.fillText(l.ch, 0, 0); }); ctx.restore(); break;
    }
    case 'shuffle': { const fr = Math.floor(t * 20); each((l, i) => { const q = stag(i, n, p, .6); if (q <= 0) return;
      const ch = q >= 1 || l.ch === ' ' ? l.ch : GLYPHS[Math.floor(rnd(i, fr) * GLYPHS.length)]; ctx.fillText(ch, l.cx, 0); }); break; }
    case 'sliced': {
      const e = eOut(p);
      ctx.save(); ctx.beginPath(); ctx.rect(-W, -half * 1.5, W * 2, half * 1.5); ctx.clip(); ctx.translate(-(1 - e) * W * 0.8, 0); ctx.fillText(text, 0, 0); ctx.restore();
      ctx.save(); ctx.beginPath(); ctx.rect(-W, 0, W * 2, half * 1.5); ctx.clip(); ctx.translate((1 - e) * W * 0.8, 0); ctx.fillText(text, 0, 0); ctx.restore(); break;
    }
    case 'springy': each((l, i) => { const q = stag(i, n, p, .5); if (q <= 0) return; const s = eElastic(q); ctx.translate(l.cx, 0); ctx.scale(s, s); ctx.fillText(l.ch, 0, 0); }); break;
    case 'uncover': {
      const bw = L.total + size * 0.4, bh = size * 1.15, x0 = -bw / 2;
      if (p < 0.5) { const g = eOut(p / 0.5); ctx.save(); ctx.shadowColor = 'transparent'; ctx.fillRect(x0, -bh / 2, bw * g, bh); ctx.restore(); }
      else { const g = eOut((p - 0.5) / 0.5); ctx.fillText(text, 0, 0);
        if (g < 1) { ctx.save(); ctx.shadowColor = 'transparent'; ctx.fillRect(x0 + bw * g, -bh / 2, bw * (1 - g), bh); ctx.restore(); } }
      break;
    }
    default: { const a = eOut(p); ctx.globalAlpha *= a; const s = 1.12 - 0.12 * a; ctx.scale(s, s); ctx.fillText(text, 0, 0); }
  }
}

/** c: {main, sub, anim, len}; opts: {size, pos, mainFont, subFont} */
export function drawTitle(ctx, W, H, c, local, opts) {
  const k = opts.size, pos = opts.pos;
  const cy = pos === 'top' ? H * 0.2 : pos === 'bot' ? H * 0.74 : H * 0.48;
  const fM = fontOf(opts.mainFont), fS = fontOf(opts.subFont);
  let mainSize = Math.min(W * 0.13, H * 0.075) * k, subSize = mainSize * 0.38;
  const main = (c.main || '').normalize('NFC'), sub = (c.sub || '').normalize('NFC');
  const T = Math.min(0.8, c.len * 0.6), p = cl(local / T);
  ctx.save();
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#fff';
  ctx.shadowColor = 'rgba(0,0,0,.55)';
  const max = W * 0.86;
  if (main) {
    ctx.font = fontCss(fM, mainSize); const w = ctx.measureText(main).width;
    if (w > max) { mainSize *= max / w; ctx.font = fontCss(fM, mainSize); }
    ctx.shadowBlur = mainSize * 0.25; ctx.shadowOffsetY = mainSize * 0.04;
    ctx.save(); ctx.translate(W / 2, cy + (sub ? -subSize * 0.75 : 0));
    drawLine(ctx, c.anim, main, mainSize, p, local, W); ctx.restore();
  }
  if (sub) {
    ctx.font = fontCss(fS, subSize); const w = ctx.measureText(sub).width;
    if (w > max) { subSize *= max / w; ctx.font = fontCss(fS, subSize); }
    ctx.shadowBlur = subSize * 0.25; ctx.shadowOffsetY = subSize * 0.04;
    const ps = main ? cl((local - T * 0.45) / (T * 0.6)) : p, e = eOut(ps);
    ctx.globalAlpha = e;
    ctx.translate(W / 2, cy + (main ? mainSize * 0.5 + subSize * 0.35 : 0) + (1 - e) * subSize * 0.8);
    ctx.fillText(sub, 0, 0);
  }
  ctx.restore();
}
