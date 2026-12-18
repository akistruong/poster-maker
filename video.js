// Tạo video: ghép các đoạn ngắn, zoom-in mượt từng đoạn, tiêu đề theo đoạn, xuất MP4 (WebCodecs + mp4-muxer)
import { FONTS, ANIMS, fontOf, drawTitle as drawTitleFx } from './titles.js';
const $ = id => document.getElementById(id);
const clips = [];           // {id,file,url,el,dur,vw,vh,start,len,zoom,fx,fy,title,main,sub,thumb}
let uid = 0;
const FPS = 30;

/* ---------------- helpers ---------------- */
const num = (v, d) => { const n = parseFloat(String(v).replace(',', '.')); return isFinite(n) ? n : d; };
const fmt = t => { t = Math.max(0, t); const m = Math.floor(t / 60), s = Math.floor(t % 60); return `${m}:${String(s).padStart(2, '0')}`; };
const ease = p => (1 - Math.cos(Math.PI * Math.min(1, Math.max(0, p)))) / 2;   // easeInOutSine – zoom mượt
const easeOut = p => 1 - Math.pow(1 - Math.min(1, Math.max(0, p)), 3);
function size() { const [W, H] = $('vRatio').value.split('x').map(Number); return { W, H }; }
function totalDur() { return clips.reduce((a, c) => a + c.len, 0); }
function locate(t) {            // -> {i, local}
  let acc = 0;
  for (let i = 0; i < clips.length; i++) {
    if (t < acc + clips[i].len || i === clips.length - 1) return { i, local: Math.min(clips[i].len, Math.max(0, t - acc)) };
    acc += clips[i].len;
  }
  return { i: -1, local: 0 };
}
function clipStart(i) { let a = 0; for (let k = 0; k < i; k++) a += clips[k].len; return a; }
function seekEl(el, t) {
  return new Promise(res => {
    if (Math.abs(el.currentTime - t) < 0.002 && el.readyState >= 2) return res();
    const done = () => { el.removeEventListener('seeked', done); res(); };
    el.addEventListener('seeked', done);
    el.currentTime = t;
  });
}

/* ---------------- drawing ---------------- */
function drawClip(ctx, W, H, c, local) {
  const el = c.el, vw = el.videoWidth || c.vw, vh = el.videoHeight || c.vh;
  const p = c.len > 0 ? local / c.len : 0;
  const s = 1 + (c.zoom - 1) * ease(p);
  const base = Math.max(W / vw, H / vh);
  const dw0 = vw * base, dh0 = vh * base, x0 = (W - dw0) / 2, y0 = (H - dh0) / 2;
  const Fx = x0 + c.fx * dw0, Fy = y0 + c.fy * dh0;           // điểm zoom trên màn hình
  let x = Fx + (x0 - Fx) * s, y = Fy + (y0 - Fy) * s;
  const dw = dw0 * s, dh = dh0 * s;
  x = Math.min(0, Math.max(W - dw, x)); y = Math.min(0, Math.max(H - dh, y));   // luôn phủ kín khung
  ctx.drawImage(el, x, y, dw, dh);
  if (c.title && (c.main || c.sub)) drawTitle(ctx, W, H, c, local);
}
function drawTitle(ctx, W, H, c, local) {
  drawTitleFx(ctx, W, H, c, local, { size: num($('vSize').value, 1), pos: $('vPos').value, mainFont: $('vFontMain').value, subFont: $('vFontSub').value });
}
// hiệu ứng của đoạn: riêng đoạn > chung; "random" = mỗi đoạn một kiểu khác nhau
function animOf(c) {
  const g = c.anim || $('vAnim').value;
  if (g !== 'random') return g;
  const i = clips.indexOf(c); const pool = ANIMS.map(a => a[0]).filter(a => a !== 'fade');
  return pool[(i * 7 + 3) % pool.length];
}
function fontsReady() {
  return Promise.all([fontOf($('vFontMain').value), fontOf($('vFontSub').value)]
    .map(f => document.fonts.load(`${f.weight} 100px "${f.family}"`).catch(() => {})));
}

/* ---------------- clip list UI ---------------- */
async function addFiles(files) {
  const vids = [...files].filter(f => f.type.startsWith('video/') || /\.(mp4|mov|webm|m4v|mkv)$/i.test(f.name));
  for (const file of vids) {
    const url = URL.createObjectURL(file);
    const el = document.createElement('video');
    el.muted = true; el.playsInline = true; el.preload = 'auto'; el.src = url;
    try {
      await new Promise((res, rej) => { el.onloadedmetadata = res; el.onerror = () => rej(new Error('Không đọc được video')); });
    } catch (e) { status(`Không mở được ${file.name}`); continue; }
    const dur = el.duration;
    const c = {
      id: ++uid, file, url, el, dur, vw: el.videoWidth, vh: el.videoHeight,
      start: 0, len: Math.min(num($('vLen').value, 1.5), dur), zoom: num($('vZoom').value, 1.2),
      fx: 0.5, fy: 0.45, title: clips.length === 0, main: '', sub: '', anim: '', thumb: null
    };
    clips.push(c);
    await seekEl(el, Math.min(dur * 0.3, 0.5));
    c.thumb = document.createElement('canvas'); c.thumb.width = 144; c.thumb.height = 256;
    const tc = c.thumb.getContext('2d'); const b = Math.max(144 / c.vw, 256 / c.vh);
    tc.drawImage(el, (144 - c.vw * b) / 2, (256 - c.vh * b) / 2, c.vw * b, c.vh * b);
    renderList(); refresh();
  }
}
function renderList() {
  const box = $('vClips'); box.innerHTML = '';
  $('vEmpty').style.display = clips.length ? 'none' : 'block';
  clips.forEach((c, i) => {
    const d = document.createElement('div'); d.className = 'clip'; d.dataset.id = c.id;
    d.innerHTML = `
      <div class="num">${i + 1}</div>
      <canvas width="144" height="256" title="Bấm để chọn điểm zoom"></canvas>
      <div>
        <div class="name">${c.file.name.replace(/</g, '&lt;')} <span class="hint">(${c.dur.toFixed(1)}s)</span></div>
        <div class="grid2">
          <div><label>Bắt đầu từ (giây)</label><input type="number" step="0.1" min="0" data-k="start" value="${c.start.toFixed(1)}"></div>
          <div><label>Độ dài (giây)</label><input type="number" step="0.1" min="0.2" data-k="len" value="${c.len.toFixed(1)}"></div>
          <div style="grid-column:1/3"><label>Zoom-in</label><select data-k="zoom">
            ${[[1, 'Không zoom'], [1.1, 'Nhẹ (110%)'], [1.2, 'Vừa (120%)'], [1.35, 'Mạnh (135%)'], [1.5, 'Rất mạnh (150%)']]
              .map(([v, t]) => `<option value="${v}" ${Math.abs(v - c.zoom) < 1e-6 ? 'selected' : ''}>${t}</option>`).join('')}
          </select></div>
        </div>
        <div class="titlebox">
          <label class="check" style="margin:0;font-size:13px"><input type="checkbox" data-k="title" ${c.title ? 'checked' : ''}> Tiêu đề ở đoạn này</label>
          <div class="grid2" style="display:${c.title ? 'grid' : 'none'}">
            <div><label>Dòng chính</label><input type="text" data-k="main" value="${(c.main || '').replace(/"/g, '&quot;')}" placeholder="${$('vMain').value.replace(/"/g, '&quot;')}"></div>
            <div><label>Dòng phụ</label><input type="text" data-k="sub" value="${(c.sub || '').replace(/"/g, '&quot;')}" placeholder="${$('vSub').value.replace(/"/g, '&quot;')}"></div>
            <div style="grid-column:1/3"><label>Hiệu ứng chữ</label><select data-k="anim">
              <option value="">Theo cài đặt chung</option>
              ${ANIMS.map(([v, t]) => `<option value="${v}" ${c.anim === v ? 'selected' : ''}>${t}</option>`).join('')}
            </select></div>
          </div>
        </div>
      </div>
      <div class="acts">
        <button data-a="up" title="Lên">↑</button>
        <button data-a="down" title="Xuống">↓</button>
        <button data-a="del" title="Xóa">✕</button>
      </div>`;
    const cv = d.querySelector('canvas'); drawThumb(cv, c);
    cv.onclick = e => { const r = cv.getBoundingClientRect(); c.fx = (e.clientX - r.left) / r.width; c.fy = (e.clientY - r.top) / r.height; drawThumb(cv, c); previewAt(clipStart(i) + c.len * 0.9); };
    d.querySelectorAll('[data-k]').forEach(inp => {
      inp.addEventListener(inp.type === 'checkbox' || inp.tagName === 'SELECT' ? 'change' : 'input', () => {
        const k = inp.dataset.k;
        if (k === 'title') { c.title = inp.checked; d.querySelector('.titlebox .grid2').style.display = c.title ? 'grid' : 'none'; }
        else if (k === 'main' || k === 'sub' || k === 'anim') c[k] = inp.value;
        else if (k === 'zoom') c.zoom = num(inp.value, 1);
        else if (k === 'start') c.start = Math.min(Math.max(0, num(inp.value, 0)), Math.max(0, c.dur - 0.2));
        else if (k === 'len') c.len = Math.max(0.2, num(inp.value, 1.5));
        if (c.start + c.len > c.dur) c.len = Math.max(0.2, c.dur - c.start);
        refresh(); previewAt(clipStart(i) + (k === 'zoom' ? c.len * 0.9 : k === 'anim' ? 0.3 : 0.4));
      });
    });
    d.querySelectorAll('[data-a]').forEach(b => b.onclick = () => {
      const a = b.dataset.a;
      if (a === 'up' && i > 0) [clips[i - 1], clips[i]] = [clips[i], clips[i - 1]];
      if (a === 'down' && i < clips.length - 1) [clips[i + 1], clips[i]] = [clips[i], clips[i + 1]];
      if (a === 'del') { stop(); URL.revokeObjectURL(c.url); clips.splice(i, 1); }
      renderList(); refresh();
    });
    box.appendChild(d);
  });
}
function drawThumb(cv, c) {
  const x = cv.getContext('2d'); x.clearRect(0, 0, 144, 256); if (c.thumb) x.drawImage(c.thumb, 0, 0);
  const px = c.fx * 144, py = c.fy * 256;
  x.strokeStyle = '#fff'; x.lineWidth = 3; x.shadowColor = '#000'; x.shadowBlur = 4;
  x.beginPath(); x.moveTo(px - 14, py); x.lineTo(px + 14, py); x.moveTo(px, py - 14); x.lineTo(px, py + 14); x.stroke();
}
// tiêu đề mặc định lấy từ ô chung nếu đoạn chưa sửa riêng
function resolved(c) { return { ...c, main: c.main || $('vMain').value.trim(), sub: c.sub || $('vSub').value.trim(), anim: animOf(c) }; }

/* ---------------- preview player ---------------- */
const cv = $('vCanvas');
let playing = false, playT = 0, curIdx = -1, t0Wall = 0, t0Play = 0, music = null, musicUrl = null;
function refresh() {
  const { W, H } = size(); if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
  cv.style.aspectRatio = `${W}/${H}`;
  const T = totalDur(); $('vSeek').max = T.toFixed(2); $('vTime').textContent = `${fmt(playT)} / ${fmt(T)}`;
  $('vExport').disabled = !clips.length;
  document.querySelectorAll('.clip').forEach((d, i) => d.classList.toggle('cur', i === curIdx));
  if (!playing) previewAt(Math.min(playT, T));
}
let seekBusy = false, seekWant = null;
async function previewAt(t) {
  playT = t; $('vSeek').value = t;
  if (seekBusy) { seekWant = t; return; }
  seekBusy = true;
  const ctx = cv.getContext('2d'); const { W, H } = size();
  if (!clips.length) { ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H); seekBusy = false; return; }
  const { i, local } = locate(t); const c = clips[i];
  await seekEl(c.el, c.start + local);
  ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H); drawClip(ctx, W, H, resolved(c), local);
  curIdx = i; document.querySelectorAll('.clip').forEach((d, k) => d.classList.toggle('cur', k === i));
  $('vTime').textContent = `${fmt(t)} / ${fmt(totalDur())}`;
  seekBusy = false;
  if (seekWant !== null) { const w = seekWant; seekWant = null; previewAt(w); }
}
function stop() {
  playing = false; $('vPlay').textContent = '▶ Phát';
  clips.forEach(c => { c.el.pause(); c.el.muted = true; });
  if (music) music.pause();
}
async function play() {
  if (!clips.length) return;
  if (playT >= totalDur() - 0.05) playT = 0;
  playing = true; $('vPlay').textContent = '❚❚ Dừng';
  curIdx = -1; await enterClip(locate(playT).i, locate(playT).local);
  if (music) { music.currentTime = playT; music.volume = num($('vMusicVol').value, 0.9); music.play().catch(() => {}); }
  t0Wall = performance.now(); t0Play = playT;
  requestAnimationFrame(tick);
}
async function enterClip(i, local) {
  if (curIdx >= 0 && clips[curIdx]) { clips[curIdx].el.pause(); clips[curIdx].el.muted = true; }
  curIdx = i; const c = clips[i];
  c.el.muted = !$('vKeep').checked; c.el.volume = num($('vKeepVol').value, 0.8);
  await seekEl(c.el, c.start + local);
  if (playing) c.el.play().catch(() => {});
  const n = clips[i + 1]; if (n) seekEl(n.el, n.start);       // chuẩn bị sẵn đoạn sau
  document.querySelectorAll('.clip').forEach((d, k) => d.classList.toggle('cur', k === i));
}
function tick() {
  if (!playing) return;
  const T = totalDur();
  playT = t0Play + (performance.now() - t0Wall) / 1000;
  if (playT >= T) { playT = T; stop(); previewAt(T - 0.001); return; }
  const { i, local } = locate(playT);
  if (i !== curIdx) { enterClip(i, local); }
  const ctx = cv.getContext('2d'); const { W, H } = size();
  ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
  drawClip(ctx, W, H, resolved(clips[i]), local);
  $('vSeek').value = playT; $('vTime').textContent = `${fmt(playT)} / ${fmt(T)}`;
  requestAnimationFrame(tick);
}

/* ---------------- export MP4 ---------------- */
function status(m) { $('vStatus').textContent = m || ''; }
function progress(p) { $('vBar').style.display = p == null ? 'none' : 'block'; $('vBar').firstElementChild.style.width = `${Math.round((p || 0) * 100)}%`; }

async function mixAudio(T) {
  const SR = 48000, len = Math.ceil(T * SR);
  const hasMusic = !!$('vMusic').files[0], keep = $('vKeep').checked;
  if (!hasMusic && !keep) return null;
  const off = new OfflineAudioContext(2, len, SR);
  const decode = async f => { try { return await off.decodeAudioData(await f.arrayBuffer()); } catch { return null; } };
  if (hasMusic) {
    const buf = await decode($('vMusic').files[0]);
    if (buf) {
      const src = off.createBufferSource(); src.buffer = buf;
      const g = off.createGain(); const v = num($('vMusicVol').value, 0.9);
      g.gain.setValueAtTime(v, 0); g.gain.setValueAtTime(v, Math.max(0, T - 0.6)); g.gain.linearRampToValueAtTime(0, T);
      src.connect(g).connect(off.destination); src.start(0);
    }
  }
  if (keep) {
    const cache = new Map(); let at = 0;
    for (const c of clips) {
      if (!cache.has(c.file)) cache.set(c.file, await decode(c.file));
      const buf = cache.get(c.file);
      if (buf) {
        const src = off.createBufferSource(); src.buffer = buf;
        const g = off.createGain(); g.gain.value = num($('vKeepVol').value, 0.8);
        src.connect(g).connect(off.destination); src.start(at, c.start, c.len);
      }
      at += c.len;
    }
  }
  return await off.startRendering();
}

async function exportMp4() {
  if (!('VideoEncoder' in window)) { alert('Trình duyệt này chưa hỗ trợ xuất video. Hãy dùng Chrome hoặc Edge bản mới.'); return; }
  stop();
  const btn = $('vExport'); btn.disabled = true;
  try {
    const { W, H } = size(); const T = totalDur(); const N = Math.round(T * FPS);
    status('Đang chuẩn bị…'); progress(0); await fontsReady();
    const { Muxer, ArrayBufferTarget } = await import('https://cdn.jsdelivr.net/npm/mp4-muxer@5.2.2/+esm');

    // video codec
    const bitrate = W * H > 1e6 ? 12e6 : 6e6;
    let vcfg = null;
    for (const codec of ['avc1.640033', 'avc1.640028', 'avc1.4d0033', 'avc1.42e033']) {
      const cfg = { codec, width: W, height: H, bitrate, framerate: FPS };
      try { if ((await VideoEncoder.isConfigSupported(cfg)).supported) { vcfg = cfg; break; } } catch {}
    }
    if (!vcfg) throw new Error('Máy không hỗ trợ mã hóa H.264.');

    // audio
    status('Đang trộn âm thanh…');
    const audio = await mixAudio(T);
    let acfg = null, acodec = null;
    if (audio) {
      for (const [codec, mux] of [['mp4a.40.2', 'aac'], ['opus', 'opus']]) {
        const cfg = { codec, sampleRate: 48000, numberOfChannels: 2, bitrate: 192000 };
        try { if ((await AudioEncoder.isConfigSupported(cfg)).supported) { acfg = cfg; acodec = mux; break; } } catch {}
      }
    }

    const target = new ArrayBufferTarget();
    const muxer = new Muxer({
      target, fastStart: 'in-memory', firstTimestampBehavior: 'offset',
      video: { codec: 'avc', width: W, height: H, frameRate: FPS },
      audio: acfg ? { codec: acodec, numberOfChannels: 2, sampleRate: 48000 } : undefined
    });
    let encErr = null;
    const venc = new VideoEncoder({ output: (ch, meta) => muxer.addVideoChunk(ch, meta), error: e => encErr = e });
    venc.configure(vcfg);

    const can = document.createElement('canvas'); can.width = W; can.height = H;
    const ctx = can.getContext('2d');
    const rc = clips.map(resolved);
    for (let f = 0; f < N; f++) {
      if (encErr) throw encErr;
      const t = f / FPS; const { i, local } = locate(t); const c = rc[i];
      await seekEl(clips[i].el, Math.min(c.start + local, c.dur - 0.001));
      ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
      drawClip(ctx, W, H, c, local);
      const frame = new VideoFrame(can, { timestamp: Math.round(f * 1e6 / FPS), duration: Math.round(1e6 / FPS) });
      venc.encode(frame, { keyFrame: f % (FPS * 2) === 0 });
      frame.close();
      while (venc.encodeQueueSize > 8) await new Promise(r => setTimeout(r, 5));
      if (f % 5 === 0) { progress(0.05 + 0.85 * f / N); status(`Đang dựng video… ${Math.round(f / N * 100)}%`); }
    }
    await venc.flush(); venc.close();

    if (acfg) {
      status('Đang mã hóa âm thanh…');
      const aenc = new AudioEncoder({ output: (ch, meta) => muxer.addAudioChunk(ch, meta), error: e => encErr = e });
      aenc.configure(acfg);
      const L = audio.getChannelData(0), R = audio.getChannelData(1), CH = 1024;
      for (let s = 0; s < audio.length; s += CH) {
        const n = Math.min(CH, audio.length - s); const data = new Float32Array(n * 2);
        data.set(L.subarray(s, s + n), 0); data.set(R.subarray(s, s + n), n);
        const ad = new AudioData({ format: 'f32-planar', sampleRate: 48000, numberOfFrames: n, numberOfChannels: 2, timestamp: Math.round(s * 1e6 / 48000), data });
        aenc.encode(ad); ad.close();
      }
      await aenc.flush(); aenc.close();
      if (encErr) throw encErr;
    }
    muxer.finalize();
    progress(1);
    const blob = new Blob([target.buffer], { type: 'video/mp4' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob);
    const name = ($('vMain').value || 'video').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/gi, 'd').replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '').toLowerCase();
    a.download = `video_${name || 'clip'}.mp4`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 10000);
    status(`Xong! Đã tải video (${(blob.size / 1048576).toFixed(1)} MB, ${T.toFixed(1)} giây).`);
  } catch (e) {
    console.error(e); status('Lỗi khi xuất video: ' + (e.message || e));
  } finally {
    btn.disabled = !clips.length; setTimeout(() => progress(null), 1500);
    previewAt(playT);
  }
}

/* ---------------- events ---------------- */
const drop = $('vDrop');
drop.onclick = () => $('vFiles').click();
$('vFiles').onchange = e => { addFiles(e.target.files); e.target.value = ''; };
['dragenter', 'dragover'].forEach(ev => drop.addEventListener(ev, e => { e.preventDefault(); drop.classList.add('over'); }));
['dragleave', 'drop'].forEach(ev => drop.addEventListener(ev, e => { e.preventDefault(); drop.classList.remove('over'); }));
drop.addEventListener('drop', e => addFiles(e.dataTransfer.files));
$('vApplyAll').onclick = () => {
  const L = num($('vLen').value, 1.5), Z = num($('vZoom').value, 1.2);
  clips.forEach(c => { c.len = Math.max(0.2, Math.min(L, c.dur - c.start)); c.zoom = Z; });
  renderList(); refresh();
};
['vMain', 'vSub'].forEach(id => $(id).addEventListener('input', () => { renderList(); refresh(); }));
['vPos', 'vSize', 'vRatio'].forEach(id => $(id).addEventListener('input', refresh));
$('vAnim').innerHTML = ANIMS.map(([v, t]) => `<option value="${v}">${t}</option>`).join('') + '<option value="random">Ngẫu nhiên – mỗi đoạn một kiểu</option>';
$('vFontMain').innerHTML = FONTS.map(f => `<option value="${f.id}">${f.label}</option>`).join('');
$('vFontSub').innerHTML = FONTS.map(f => `<option value="${f.id}" ${f.id === 'poppins' ? 'selected' : ''}>${f.label}</option>`).join('');
['vFontMain', 'vFontSub'].forEach(id => $(id).addEventListener('change', () => fontsReady().then(refresh)));
$('vAnim').addEventListener('change', () => { refresh(); const i = Math.max(0, clips.findIndex(c => c.title)); if (clips.length) previewAt(clipStart(i) + 0.3); });
let demoT = null;
$('vDemo').onclick = () => {           // phát thử hiệu ứng chữ của đoạn có tiêu đề đầu tiên
  const i = clips.findIndex(c => c.title); if (i < 0) { status('Hãy tick "Tiêu đề" ở ít nhất một đoạn.'); return; }
  stop(); cancelAnimationFrame(demoT); const t0 = performance.now(), st = clipStart(i), len = Math.min(1.2, clips[i].len);
  const step = () => { const t = (performance.now() - t0) / 1000; if (t > len) return; previewAt(st + t); demoT = requestAnimationFrame(step); };
  step();
};
$('vMusic').onchange = () => {
  if (music) { music.pause(); URL.revokeObjectURL(musicUrl); music = null; }
  const f = $('vMusic').files[0]; if (!f) return;
  musicUrl = URL.createObjectURL(f); music = new Audio(musicUrl);
};
$('vMusicVol').oninput = () => { if (music) music.volume = num($('vMusicVol').value, 0.9); };
$('vPlay').onclick = () => playing ? stop() : play();
$('vSeek').oninput = e => { if (playing) stop(); previewAt(num(e.target.value, 0)); };
$('vExport').onclick = exportMp4;

fontsReady().finally(refresh);
refresh();

// cho phép kiểm thử
window.__video = { clips, addFiles, previewAt, exportMp4, totalDur };
