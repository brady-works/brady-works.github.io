'use strict';
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const wait = ms => new Promise(r => setTimeout(r, ms));
const visible = el => { const r = el.getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight && !document.hidden; };
// What the robot is doing. The demos set these and the 3D code reads them.
const bot = { stopped: false, busy: false, talk: 0, nod: 0, jump: 0, wire: false, hide: false, apart: 0 };

// ---------- Plain view ----------
$('#plain').onclick = e => {
  const on = document.body.classList.toggle('plain');
  e.target.setAttribute('aria-pressed', on); e.target.textContent = on ? 'Interactive view' : 'Plain view';
  scrollTo({ top: 0, behavior: 'instant' });
};

// ---------- CareSignals ----------
{
  const kinds = ['Surgery prep reminder', 'Wellness visit reminder', 'Surgery follow up', 'Screening reminder', 'Care team check in'];
  let n = 0, sent = 0, blocked = 0;
  const add = () => {
    const li = document.createElement('li'); if (bot.stopped) li.className = 'x';
    li.innerHTML = `<span>${kinds[n++ % kinds.length]}</span><b>${bot.stopped ? 'Blocked and logged' : 'Sent'}</b>`;
    bot.stopped ? blocked++ : sent++;
    $('#log').append(li); while ($('#log').children.length > 6) $('#log').firstChild.remove();
    $('#sent').textContent = sent; $('#blk').textContent = blocked;
  };
  for (let i = 0; i < 6; i++) add();
  setInterval(() => visible($('#log')) && add(), 1300);
  $('#kill').onclick = () => {
    bot.stopped = !bot.stopped;
    $('#kill').setAttribute('aria-checked', bot.stopped); $('#care').classList.toggle('off', bot.stopped);
    $('#kt').textContent = bot.stopped ? 'Everything is stopped' : 'Stop all messages'; add();
  };
}

// ---------- PAN ----------
{
  const apps = { calculator: [0, `<div id="scr">0</div><div class="keys">${[...'789/456*123-C0=+'].map(k => `<span data-k="${k}">${k === '*' ? '×' : k === '/' ? '÷' : k}</span>`).join('')}</div>`],
    notes: [1, 'Ship the resume.<br>Email the hiring team.'], music: [2, 'Now playing<br><b>Focus mix</b>'], browser: [3, 'github.com/<wbr>brady-works'] };
  const spot = [[6, 8], [38, 22], [58, 6], [24, 40]];
  $('#desk').innerHTML = Object.entries(apps).map(([k, [i, h]]) => `<div class="win gone" id="w-${k}" style="left:${spot[i][0]}%;top:${spot[i][1]}%"><header>${k[0].toUpperCase() + k.slice(1)}</header><div>${h}</div></div>`).join('');
  const list = ['Open Notes', 'Work out 12 times 8', 'Put Calculator and Notes side by side', 'Close everything'];
  $('#cmds').innerHTML = list.map(c => `<button type="button">${c}</button>`).join('');
  let top = 1, run = 0;
  const win = k => $('#w-' + k), isOpen = k => !win(k).classList.contains('gone');
  const open = k => { win(k).classList.remove('gone'); win(k).style.zIndex = ++top; };
  const place = (k, x, y) => { win(k).style.left = x; win(k).style.top = y; };
  async function go(raw) {
    const id = ++run, t = raw.toLowerCase().replace(/^\s*hey pan[,\s]*/, '').trim(); if (!t) return;
    $('#steps').textContent = ''; bot.busy = true;
    const say = async (s, ms = 650) => { if (id !== run) throw 0; const li = document.createElement('li'); li.textContent = s; $('#steps').append(li); await wait(ms); if (id !== run) throw 0; };
    const verify = async (ok, yes) => { await say(ok ? `Checked: ${yes}` : 'Checked: that did not work', 0); if (ok) bot.nod = 1; };
    try {
      await say(`Heard “${raw.trim()}”`, 450);
      const m = t.match(/^(open|close|start|play)\s+(?:the\s+)?(calculator|notes|music|browser)$/), sum = t.match(/(\d{1,4})\s*(times|x|\*|plus|\+|minus|-|divided by|\/)\s*(\d{1,4})/);
      if (m || /^close (everything|all)/.test(t)) {
        await say('Simple command, so it skips the AI model', 450);
        if (!m) { Object.keys(apps).forEach(k => win(k).classList.add('gone')); await verify(!Object.keys(apps).some(isOpen), 'every window is closed'); }
        else { const c = m[1] === 'close'; c ? win(m[2]).classList.add('gone') : open(m[2]); await wait(300); await verify(isOpen(m[2]) !== c, `${m[2]} is ${c ? 'closed' : 'open'}`); }
      } else if (sum) {
        await say('Needs several steps, so the AI model takes over');
        place('calculator', '6%', '8%'); open('calculator'); await say('Tool: open Calculator');
        const op = /t|x|\*/.test(sum[2][0]) ? '*' : /p|\+/.test(sum[2][0]) ? '+' : /m|-/.test(sum[2][0]) ? '-' : '/';
        await say('Tool: click the buttons', 100); $('#scr').textContent = '';
        for (const k of [...sum[1], op, ...sum[3], '=']) {
          const b = $(`#desk [data-k="${k}"]`); b.classList.add('hit'); if (k !== '=') $('#scr').textContent += b.textContent;
          await wait(230); b.classList.remove('hit'); if (id !== run) throw 0;
        }
        const a = +sum[1], b = +sum[3], r = op === '*' ? a * b : op === '+' ? a + b : op === '-' ? a - b : a / b;
        $('#scr').textContent = Number.isFinite(r) ? +r.toFixed(6) : 'Error'; await wait(300);
        await verify(Number.isFinite(r), `Calculator shows ${$('#scr').textContent}`);
      } else if (/side by side/.test(t)) {
        const ks = Object.keys(apps).filter(k => t.includes(k)); if (ks.length < 2) ks.splice(0, 9, 'calculator', 'notes');
        await say('Needs several steps, so the AI model takes over');
        for (const k of ks.slice(0, 2)) if (!isOpen(k)) { open(k); await say(`Tool: open ${k}`); }
        place(ks[0], '4%', '10%'); place(ks[1], '54%', '10%'); open(ks[0]); open(ks[1]); await say('Tool: move both windows');
        await verify(true, 'both windows are in place');
      } else await say('This demo only knows a few commands. The real PAN sends this one to its AI model.', 0);
    } catch (e) { if (e) throw e; } finally { if (id === run) bot.busy = false; }
  }
  $('#cmds').onclick = e => e.target.matches('button') && go(e.target.textContent);
  $('#pf').onsubmit = e => { e.preventDefault(); go($('#pi').value); };
  open('music');
  $('#gifb').onclick = e => { const g = $('#gif'); g.hidden = !g.hidden; if (!g.src) g.src = 'pan-demo.gif'; e.target.setAttribute('aria-expanded', !g.hidden); e.target.textContent = g.hidden ? 'Watch the real app' : 'Hide the recording'; };
}

// ---------- AgentForge ----------
$('#modes').onclick = e => {
  const m = e.target.dataset.m; if (!m) return;
  $$('#modes button').forEach(b => b.setAttribute('aria-pressed', b === e.target));
  bot.wire = m === 'wire'; bot.hide = m === 'pic'; $('#forge').classList.toggle('pic', m === 'pic');
};
$('#ex').oninput = e => { bot.apart = e.target.value / 100; if (bot.hide) $('#modes [data-m=solid]').click(); };

// ---------- Transformer: the forward pass, written out by hand ----------
{
  const S = window.LOVECRAFT;
  if (!S) { $('#lnote').textContent = 'The model could not load.'; $('#lg').disabled = true; }
  else {
    const W = {}; // weights are stored as 16 bit integers with one scale per tensor
    for (const [k, [scale, b64]] of Object.entries(S.w)) {
      const raw = Uint8Array.from(atob(b64), c => c.charCodeAt(0)), q = new Int16Array(raw.buffer);
      W[k] = Float32Array.from(q, v => v * scale);
    }
    const L = 100, D = 64, H = 4, K = 64, V = S.chars.length;
    // y = x·kernel + bias for `rows` rows
    const dense = (x, rows, a, b, k, bias, relu) => {
      const y = new Float32Array(rows * b);
      for (let r = 0; r < rows; r++) {
        const o = r * b; for (let j = 0; j < b; j++) y[o + j] = bias[j];
        for (let i = 0; i < a; i++) { const v = x[r * a + i]; if (v) for (let j = 0, p = i * b; j < b; j++) y[o + j] += v * k[p + j]; }
        if (relu) for (let j = 0; j < b; j++) if (y[o + j] < 0) y[o + j] = 0;
      }
      return y;
    };
    const norm = (x, rows, g, b) => {
      for (let r = 0; r < rows; r++) {
        let m = 0, v = 0; const o = r * D;
        for (let i = 0; i < D; i++) m += x[o + i]; m /= D;
        for (let i = 0; i < D; i++) v += (x[o + i] - m) ** 2; const s = 1 / Math.sqrt(v / D + .001);
        for (let i = 0; i < D; i++) x[o + i] = (x[o + i] - m) * s * g[i] + b[i];
      }
      return x;
    };
    const softmax = a => { let m = -Infinity, s = 0; for (const v of a) if (v > m) m = v; for (let i = 0; i < a.length; i++) s += a[i] = Math.exp(a[i] - m); for (let i = 0; i < a.length; i++) a[i] /= s; return a; };
    // one transformer block. qx holds the rows that ask, x the rows they look at
    const block = (n, qx, qr, x) => {
      const w = k => W[n + k], q = dense(qx, qr, D, H * K, w('qk'), w('qb')), k = dense(x, L, D, H * K, w('kk'), w('kb')), v = dense(x, L, D, H * K, w('vk'), w('vb'));
      const mix = new Float32Array(qr * H * K), a = new Float32Array(L);
      for (let r = 0; r < qr; r++) for (let h = 0; h < H; h++) {
        const qo = r * H * K + h * K;
        for (let t = 0; t < L; t++) { let s = 0; const ko = t * H * K + h * K; for (let i = 0; i < K; i++) s += q[qo + i] * k[ko + i]; a[t] = s / 8; }
        softmax(a);
        for (let t = 0; t < L; t++) { const vo = t * H * K + h * K, p = a[t]; for (let i = 0; i < K; i++) mix[qo + i] += p * v[vo + i]; }
      }
      const y = dense(mix, qr, H * K, D, w('ok'), w('ob')); for (let i = 0; i < y.length; i++) y[i] += qx[i];
      norm(y, qr, w('g1'), w('b1'));
      const f = dense(dense(y, qr, D, 128, w('f1k'), w('f1b'), true), qr, 128, D, w('f2k'), w('f2b')); for (let i = 0; i < f.length; i++) f[i] += y[i];
      return norm(f, qr, w('g2'), w('b2'));
    };
    const predict = ids => {
      const s = ids.slice(-L); while (s.length < L) s.unshift(0);
      const x = new Float32Array(L * D); s.forEach((c, t) => { for (let i = 0; i < D; i++) x[t * D + i] = W.emb[c * D + i] + W.pos[t * D + i]; });
      const h = block('a', x, L, x), last = block('b', h.slice(-D), 1, h);
      return softmax(dense(dense(last, 1, D, 128, W.d1k, W.d1b, true), 1, 128, V, W.d2k, W.d2b));
    };
    window.predictNext = predict; window.lovecraftVocab = S.chars; // used by the check script
    const temp = () => $('#lt').value / 10, name = c => c === ' ' ? 'space' : c === '\n' ? 'line' : c;
    const bars = p => { const o = [...p.keys()].sort((a, b) => p[b] - p[a]).slice(0, 5); $('#next').innerHTML = o.map(i => `<span><i style="height:${Math.max(3, p[i] * 100)}%"></i>${name(S.chars[i]).replace('"', '&quot;')}<br>${Math.round(p[i] * 100)}%</span>`).join(''); };
    let id = 0;
    async function write(max) {
      const me = ++id, start = $('#li').value || 'the ', ids = [...start.toLowerCase()].map(c => S.chars.indexOf(c)).filter(i => i >= 0);
      const out = $('#out'); out.innerHTML = '<mark></mark>'; out.firstChild.textContent = start; const text = out.appendChild(document.createTextNode(''));
      $('#lg').textContent = 'Stop'; 
      for (let n = 0; n < max && me === id; n++) {
        while (!visible(out) && me === id) await wait(300);
        const p = predict(ids), q = softmax(Float32Array.from(p, v => Math.log(v + 1e-8) / temp()));
        let r = Math.random(), c = 0; while (c < V - 1 && (r -= q[c]) > 0) c++;
        ids.push(c); text.data += S.chars[c]; bars(q); out.scrollTop = out.scrollHeight; bot.talk = 1; await wait(28);
      }
      if (me === id) { id++; $('#lg').textContent = 'Write'; }
    }
    $('#lf').onsubmit = e => { e.preventDefault(); if ($('#lg').textContent === 'Stop') { id++; $('#lg').textContent = 'Write'; } else write(500); };
    $('#lt').oninput = () => $('#lv').textContent = temp().toFixed(1);
    $('#lnote').textContent = S.note;
    setTimeout(() => write(420), 500);
  }
}

// ---------- Capstone content loader ----------
{ const show = () => { $('#prev b').textContent = $('#c1').value; $('#prev span').textContent = $('#c2').value; }; $('#c1').oninput = $('#c2').oninput = show; show(); }

// ---------- Skills ----------
{
  const P = { c: 'CareSignals', p: 'PAN voice assistant', a: 'AgentForge', t: 'Lovecraft transformer', w: 'Chronic pain web app', m: 'Peer service marketplace, a university team project', s: 'Plattsmouth Community Schools' };
  const G = { 'AI': { PyTorch: 'p', TensorFlow: 't', Keras: 't', NumPy: 't', Ollama: 'p', 'AI agents': 'pa', 'Model fine tuning': 'p', n8n: 'c' },
    'Programming': { Python: 'cpat', TypeScript: 'pa', JavaScript: 'w', HTML: 'w', CSS: 'w', SQLite: 'pa', Git: 'cpatw', 'GitHub Actions': 'w' },
    'Web and desktop': { React: 'paw', FastAPI: 'cpa', Django: 'm', Electron: 'p' },
    'IT support': { 'Device and app management': 's', Troubleshooting: 's', 'Basic networking': 's', Wiring: 's' } };
  $('#sk').insertAdjacentHTML('beforeend', Object.entries(G).map(([g, o]) => `<div><h3>${g}</h3><div class="row">${Object.entries(o).map(([k, v]) => `<button data-v="${v}" aria-pressed="false">${k}</button>`).join('')}</div></div>`).join(''));
  const pick = b => { $$('#sk button').forEach(x => x.setAttribute('aria-pressed', x === b)); $('#uses').innerHTML = `<h3>${b.textContent}</h3><p>Where I used it</p><ul>${[...b.dataset.v].map(k => `<li>${P[k]}</li>`).join('')}</ul>`; };
  $('#sk').onclick = e => e.target.matches('button') && pick(e.target); pick($('#sk [data-v=cpat]'));
}

// ---------- Experience ----------
$('#jacks').innerHTML = ['Managed technology for the entire middle school, including all devices and applications', 'Helped implement a new phone system for the school in partnership with an outside vendor', 'Diagnosed and resolved device issues and basic network problems', 'Installed wiring throughout the school']
  .map(t => `<li><svg viewBox="0 0 108 108" aria-hidden="true"><rect width="108" height="108" rx="16" fill="#fff"/><rect x="24" y="24" width="60" height="60" rx="6" fill="#d5dcdf"/><path d="M32 32h44v32H66v10H42V64H32z" fill="#11191d"/><path d="M38 32v12m6-12v12m6-12v12m8-12v12m6-12v12m6-12v12" stroke="#f9a24f" stroke-width="3"/><circle cx="30" cy="92" r="5" fill="#0c9c5a"/><circle cx="78" cy="92" r="5" fill="#f9a24f"/></svg>${t}</li>`).join('');

$('#copy').onclick = async e => { try { await navigator.clipboard.writeText('bestillman05@gmail.com'); e.target.textContent = 'Copied'; } catch { e.target.textContent = 'Select the address to copy it'; } setTimeout(() => e.target.textContent = 'Copy email', 1800); };

// ---------- The robot ----------
try {
  const T = THREE, R = new T.WebGLRenderer({ canvas: $('#gl'), alpha: true, antialias: true });
  R.outputEncoding = T.sRGBEncoding; R.setPixelRatio(Math.min(devicePixelRatio, 1.75));
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(18, 1, 10, 20000), root = new T.Group(); scene.add(root);
  scene.add(new T.HemisphereLight(0xffffff, 0x6f8c96, .85)); const sun = new T.DirectionalLight(0xffffff, .75); sun.position.set(-3, 5, 6); scene.add(sun); const rim = new T.DirectionalLight(0x9befff, .5); rim.position.set(5, 2, -3); scene.add(rim);
  const mat = (r, g, b, rough, metal = 0) => new T.MeshStandardMaterial({ color: new T.Color(r, g, b), roughness: rough, metalness: metal, side: T.DoubleSide });
  const M = { Paint: mat(.95, .36, .08, .35), Cream: mat(.86, .8, .68, .45), Eye: mat(.1, .75, .9, .5), Rubber: mat(.035, .04, .05, .6), Steel: mat(.5, .53, .57, .35, .25) };
  M.Eye.emissive = new T.Color(.1, .7, .85);
  const pivots = [[0, 0, 0], [0, .42, 0], [-.48, .2, 0], [.48, .2, 0], [0, 0, 0]], G = pivots.map(p => { const g = new T.Group(); g.position.set(...p); root.add(g); return g; }), chest = [];
  const bytes = s => Uint8Array.from(atob(s), c => c.charCodeAt(0)).buffer;
  for (const o of window.ROBOT) {
    const g = new T.BufferGeometry(), v = pivots[o.part], p = Float32Array.from(new Int16Array(bytes(o.p)), (x, i) => x / 20000 - v[i % 3]);
    g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('normal', new T.BufferAttribute(new Int8Array(bytes(o.n)), 3, true)); g.setIndex(new T.BufferAttribute(new Uint16Array(bytes(o.i)), 1));
    const m = new T.Mesh(g, M[o.m]); m.frustumCulled = false; G[o.part].add(m); if (!o.part && /Cream|Eye|Rubber/.test(o.m)) chest.push(m);
  }
  let w, h; const size = () => { w = innerWidth; h = innerHeight; R.setSize(w, h, false); cam.aspect = w / h; cam.position.z = h / 2 / Math.tan(cam.fov * Math.PI / 360); cam.updateProjectionMatrix(); }; size(); addEventListener('resize', size);
  const slots = $$('.slot'); let cur = slots[0], old = cur, t = 1, spin = 0, turn = 0, mx = 0, my = 0, last = performance.now(), hello = 2.6, ap = 0, stop = 0, blink = 0;
  addEventListener('pointermove', e => { mx = e.clientX; my = e.clientY; });
  for (const s of slots) {
    let x = null, moved = 0;
    s.onpointerdown = e => { x = e.clientX; moved = 0; s.setPointerCapture(e.pointerId); };
    s.onpointermove = e => { if (x === null) return; const d = e.clientX - x; x = e.clientX; moved += Math.abs(d); spin += d * .011; };
    s.onpointerup = () => { if (moved < 5) { bot.jump = 1; hello = 1.8; } x = null; }; s.onpointercancel = () => x = null;
    s.onkeydown = e => { const d = { ArrowLeft: -.35, ArrowRight: .35 }[e.key]; if (d) { spin += d; e.preventDefault(); } };
  }
  const face = { hero: -.35, care: -.3, pan: .45, forge: -.45, lm: .4, cap: .15, bye: -.35 };
  const box = s => { const r = s.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2, Math.min(r.height / 2.45, r.width / 1.55)]; };
  const frame = now => {
    requestAnimationFrame(frame);
    const dt = Math.min(.05, (now - last) / 1000), s = now / 1000; last = now; if (document.body.classList.contains('plain')) return;
    if (t >= 1) { // travel to whichever stage is nearest the middle of the screen
      let best = cur, bd = 1e9; for (const x of slots) { const r = x.getBoundingClientRect(), d = Math.abs(r.top + r.height / 2 - h / 2); if (d < bd) bd = d, best = x; }
      if (best !== cur) { old = cur; cur = best; t = calm ? 1 : 0; spin = Math.atan2(Math.sin(spin), Math.cos(spin)); }
    }
    t = Math.min(1, t + dt / .8); const e = t * t * (3 - 2 * t), a = box(old), b = box(cur), mix = i => a[i] + (b[i] - a[i]) * e, pose = cur.dataset.pose, forge = pose === 'forge';
    const k = Math.min(1, dt * 7); ap += ((forge ? bot.apart : 0) - ap) * k; stop += ((pose === 'care' && bot.stopped ? 1 : 0) - stop) * k; turn += ((face[pose] || 0) - turn) * k;
    if (!forge && pose !== 'hero') spin *= 1 - k * .35;
    const X = mix(0), Y = mix(1), Z = mix(2) / (1 + ap * .55), bob = calm ? 0 : Math.sin(s * 1.9) * .025 * (1 - stop);
    bot.jump = Math.max(0, bot.jump - dt * 1.6); bot.nod = Math.max(0, bot.nod - dt * 1.1); bot.talk = Math.max(0, bot.talk - dt * 3); hello = Math.max(0, hello - dt); const hop = calm ? 0 : Math.sin(bot.jump * Math.PI) * .3;
    root.visible = Y > -h * .6 && Y < h * 1.6 && !(forge && bot.hide && t > .5); root.scale.setScalar(Z); root.position.set(X - w / 2, h / 2 - Y + (bob + hop - .295) * Z, 0);
    root.rotation.set(.1, turn + spin + (calm ? 0 : Math.sin(e * Math.PI) * 1.2), 0);
    const lx = Math.max(-1, Math.min(1, (mx - X) / 500)), ly = Math.max(-1, Math.min(1, (my - Y) / 500)), hd = G[1].rotation, live = mx ? 1 - stop : 0;
    hd.y += ((lx * .6 - turn * .5) * live - hd.y) * k; hd.x += (ly * .22 * live + stop * .38 + (calm ? 0 : Math.sin(bot.nod * 12) * .2 * (bot.nod > 0) + bot.talk * Math.sin(s * 15) * .045) - hd.x) * k * 1.6; hd.z += ((bot.busy && pose === 'pan' ? .17 : 0) - hd.z) * k;
    const wave = (hello > 0 || pose === 'bye') && !calm && t >= 1, ty = pose === 'lm' && bot.talk > 0 && !calm;
    G[3].rotation.z += ((wave ? 2.35 + Math.sin(s * 9) * .3 : 0) - G[3].rotation.z) * k; G[2].rotation.x += ((ty ? -1 + Math.sin(s * 19) * .18 : 0) - G[2].rotation.x) * k; G[3].rotation.x += ((ty ? -1 + Math.cos(s * 19) * .18 : 0) - G[3].rotation.x) * k;
    G[1].position.y = .42 + ap * .55; G[2].position.x = -.48 - ap * .55; G[3].position.x = .48 + ap * .55; G[4].position.y = -ap * .5; chest.forEach(m => m.position.z = ap * .55);
    blink = calm ? 1 : (s % 4.3 < .12 ? .15 : 1); const glow = blink * (bot.busy ? .75 + Math.sin(s * 14) * .35 : 1);
    M.Eye.color.setRGB(.1 + .8 * stop, .75 * (1 - stop) + .03, .9 * (1 - stop) + .03); M.Eye.emissive.setRGB((.1 + .8 * stop) * glow, .7 * (1 - stop) * glow, .85 * (1 - stop) * glow);
    const wire = forge && bot.wire; for (const m of Object.values(M)) m.wireframe = wire;
    R.render(scene, cam);
  };
  requestAnimationFrame(frame);
} catch (e) { document.body.classList.add('no3d'); console.warn('3D is off:', e); }
