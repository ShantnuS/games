/*
 * Small shared engine for the 3D games: scene, lights, bloom, input, sound,
 * particles, HUD and the start / game over screens. A game calls Arcade({...})
 * and supplies start(), which builds the world, and update(dt, t).
 * Plain script (no modules) so games also run when opened from disk.
 */
function Arcade(cfg) {
    const g = window.game = window.g = { cfg, state: 'ready', score: 0, time: 0, keys: {}, level: 1 };
    const accent = cfg.accent || '#8fd3ff';
    const id = location.pathname.split('/').filter(Boolean).slice(-2)[0] || cfg.title;
    document.title = cfg.title;
    document.documentElement.style.setProperty('--accent', accent);

    /* ---------- storage ---------- */
    g.save = (k, v) => { try { localStorage.setItem(`games.${id}.${k}`, JSON.stringify(v)); } catch (e) { /* private mode */ } };
    g.load = (k, d) => { try { const v = localStorage.getItem(`games.${id}.${k}`); return v === null ? d : JSON.parse(v); } catch (e) { return d; } };

    /* ---------- renderer ---------- */
    const renderer = g.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.domElement.className = 'stage';
    document.body.appendChild(renderer.domElement);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    renderer.toneMapping = THREE.NeutralToneMapping;
    renderer.toneMappingExposure = cfg.exposure || 1;
    const scene = g.scene = new THREE.Scene();
    const camera = g.camera = new THREE.PerspectiveCamera(cfg.fov || 50, 1, 0.1, 900);
    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new THREE.RoomEnvironment(), 0.04).texture;
    scene.environmentIntensity = cfg.env === undefined ? 0.25 : cfg.env;

    const sky = cfg.sky || ['#1b2350', '#0a0c1e'];
    const skyMat = new THREE.ShaderMaterial({
        side: THREE.BackSide, depthWrite: false, fog: false,
        uniforms: { a: { value: new THREE.Color(sky[0]) }, b: { value: new THREE.Color(sky[1]) } },
        vertexShader: 'varying vec3 p; void main(){ p = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
        fragmentShader: 'uniform vec3 a,b; varying vec3 p; void main(){ float h = smoothstep(-.35,.75,normalize(p).y); gl_FragColor = vec4(mix(b,a,h),1.); }'
    });
    const skyMesh = new THREE.Mesh(new THREE.SphereGeometry(600, 24, 16), skyMat);
    skyMesh.renderOrder = -1; skyMesh.frustumCulled = false;
    scene.add(skyMesh);
    g.setSky = (top, bottom) => { skyMat.uniforms.a.value.set(top); skyMat.uniforms.b.value.set(bottom); if (scene.fog) scene.fog.color.set(bottom); };
    if (cfg.fog) scene.fog = new THREE.Fog(sky[1], cfg.fog[0], cfg.fog[1]);

    const hemi = g.hemi = new THREE.HemisphereLight(cfg.hemi ? cfg.hemi[0] : '#dfe8ff', cfg.hemi ? cfg.hemi[1] : '#4a3f55', cfg.ambient === undefined ? 0.75 : cfg.ambient);
    const sun = g.sun = new THREE.DirectionalLight(cfg.sunColor || '#fff1d8', cfg.sun === undefined ? 1.9 : cfg.sun);
    const sunAt = new THREE.Vector3(...(cfg.sunPos || [12, 24, 10]));
    const area = cfg.shadow || 22;
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    Object.assign(sun.shadow.camera, { left: -area, right: area, top: area, bottom: -area, near: 1, far: 140 });
    sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.04;
    scene.add(hemi, sun, sun.target);
    // Keeps the shadowed area centred on whatever the camera is following.
    g.lightAt = p => { sun.target.position.copy(p); sun.position.copy(p).add(sunAt); };
    g.lightAt(new THREE.Vector3());

    const composer = new THREE.EffectComposer(renderer, new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 }));
    composer.addPass(new THREE.RenderPass(scene, camera));
    const bloom = g.bloom = new THREE.UnrealBloomPass(new THREE.Vector2(4, 4), cfg.bloom === undefined ? 0.35 : cfg.bloom, 0.6, cfg.bloomAt === undefined ? 0.9 : cfg.bloomAt);
    composer.addPass(bloom);
    composer.addPass(new THREE.OutputPass());
    function resize() {
        const w = innerWidth, h = innerHeight, r = Math.min(devicePixelRatio || 1, 1.75);
        renderer.setPixelRatio(r); renderer.setSize(w, h, false);
        composer.setPixelRatio(r); composer.setSize(w, h);
        camera.aspect = w / h;
        // Keep at least the designed horizontal view on narrow windows.
        const f = cfg.fov || 50, want = cfg.minAspect || 1.35;
        camera.fov = camera.aspect >= want ? f : Math.min(100, 2 * Math.atan(Math.tan(f * Math.PI / 360) * want / camera.aspect) * 180 / Math.PI);
        camera.updateProjectionMatrix();
    }
    addEventListener('resize', resize); resize();

    /* ---------- building blocks ---------- */
    g.root = new THREE.Group(); scene.add(g.root);
    g.add = (o, x, y, z) => { if (x !== undefined) o.position.set(x, y, z); g.root.add(o); return o; };
    g.remove = o => { if (o && o.parent) o.parent.remove(o); };
    g.mat = (color, o = {}) => new THREE.MeshStandardMaterial({
        color, roughness: o.rough === undefined ? 0.6 : o.rough, metalness: o.metal || 0, flatShading: !!o.flat,
        emissive: o.glow ? (o.glowColor || color) : 0, emissiveIntensity: o.glow || 0,
        transparent: o.alpha !== undefined, opacity: o.alpha === undefined ? 1 : o.alpha, side: o.side || THREE.FrontSide, map: o.map || null
    });
    g.mesh = (geo, color, o = {}) => {
        const m = new THREE.Mesh(geo, color && color.isMaterial ? color : g.mat(color, o));
        m.castShadow = o.cast !== false && o.alpha === undefined; m.receiveShadow = o.receive !== false;
        if (o.at) m.position.set(...o.at);
        if (o.rot) m.rotation.set(...o.rot);
        return m;
    };
    g.box = (w, h, d, c, o = {}) => g.mesh(o.sharp ? new THREE.BoxGeometry(w, h, d) : new THREE.RoundedBoxGeometry(w, h, d, 3, Math.min(w, h, d) * (o.round || 0.12)), c, o);
    g.ball = (r, c, o = {}) => g.mesh(o.flat ? new THREE.IcosahedronGeometry(r, o.detail || 1) : new THREE.SphereGeometry(r, 28, 20), c, o);
    g.cyl = (r1, r2, h, c, o = {}) => g.mesh(new THREE.CylinderGeometry(r1, r2, h, o.seg || 28), c, o);
    g.cone = (r, h, c, o = {}) => g.mesh(new THREE.ConeGeometry(r, h, o.seg || 24), c, o);
    g.ring = (r, t, c, o = {}) => g.mesh(new THREE.TorusGeometry(r, t, 12, o.seg || 48, o.arc || Math.PI * 2), c, o);
    g.group = (...kids) => { const o = new THREE.Group(); kids.forEach(k => o.add(k)); return o; };
    g.floor = (size, c, y = 0, o = {}) => { const m = g.mesh(new THREE.PlaneGeometry(size, size), c, { rough: 0.95, cast: false, ...o }); m.rotation.x = -Math.PI / 2; m.position.y = y; return g.add(m); };
    g.glow = (color, intensity, dist, at) => { const l = new THREE.PointLight(color, intensity, dist, 1.6); if (at) l.position.set(...at); return l; };
    // Text on a small sprite that always faces the camera.
    g.label = (text, o = {}) => {
        const c = document.createElement('canvas'), x = c.getContext('2d'), size = 96;
        const font = `700 ${size}px 'Segoe UI', Tahoma, Verdana, sans-serif`;
        const s = new THREE.Sprite(new THREE.SpriteMaterial({ transparent: true, depthTest: o.depth !== false, depthWrite: false, fog: false }));
        s.setText = (t, color = o.color || '#fff') => {
            x.font = font; const w = Math.ceil(x.measureText(t).width) + 40;
            c.width = w; c.height = size * 1.35; x.font = font; x.textAlign = 'center'; x.textBaseline = 'middle';
            if (o.bg) { x.fillStyle = o.bg; x.beginPath(); x.roundRect(0, 0, w, c.height, 30); x.fill(); }
            else { x.lineWidth = 10; x.strokeStyle = 'rgba(0,0,0,.55)'; x.lineJoin = 'round'; x.strokeText(t, w / 2, c.height / 2 + 4); }
            x.fillStyle = color; x.fillText(t, w / 2, c.height / 2 + 4);
            if (s.material.map) s.material.map.dispose();
            const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; s.material.map = tex; s.material.needsUpdate = true;
            const h = o.size || 1; s.scale.set(h * w / c.height, h, 1);
        };
        s.setText(String(text)); return s;
    };
    g.stars = (n = 900, r = 350, size = 1.6) => {
        const p = new Float32Array(n * 3), v = new THREE.Vector3();
        for (let i = 0; i < n; i++) { v.randomDirection().multiplyScalar(r * (0.7 + Math.random() * 0.3)); v.toArray(p, i * 3); }
        const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(p, 3));
        const s = new THREE.Points(geo, new THREE.PointsMaterial({ color: '#dfe9ff', size, sizeAttenuation: true, fog: false, transparent: true, opacity: 0.9 }));
        s.frustumCulled = false; return g.add(s);
    };
    // Many copies of one mesh. list items: {x,y,z,s|[sx,sy,sz],ry,rx,rz,c}
    g.many = (geo, material, list, o = {}) => {
        const m = new THREE.InstancedMesh(geo, material.isMaterial ? material : g.mat(material, o), Math.max(1, list.length)), d = new THREE.Object3D(), col = new THREE.Color();
        m.put = (i, e) => {
            d.position.set(e.x || 0, e.y || 0, e.z || 0); d.rotation.set(e.rx || 0, e.ry || 0, e.rz || 0);
            if (Array.isArray(e.s)) d.scale.set(...e.s); else d.scale.setScalar(e.s === undefined ? 1 : e.s);
            d.updateMatrix(); m.setMatrixAt(i, d.matrix); if (e.c) m.setColorAt(i, col.set(e.c));
            m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true;
        };
        list.forEach((e, i) => m.put(i, e));
        m.count = list.length; m.castShadow = o.cast !== false; m.receiveShadow = o.receive !== false; m.frustumCulled = false;
        return g.add(m);
    };

    /* ---------- helpers ---------- */
    g.rand = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
    g.int = (a, b) => Math.floor(g.rand(a, b + 1));
    g.pickOne = a => a[Math.floor(Math.random() * a.length)];
    g.shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
    g.clamp = (v, a, b) => Math.max(a, Math.min(b, v));
    g.lerp = (a, b, t) => a + (b - a) * t;
    g.ease = (a, b, rate, dt) => a + (b - a) * (1 - Math.exp(-rate * dt)); // frame-rate independent smoothing
    g.v = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
    g.hsl = (h, s = 0.7, l = 0.6) => '#' + new THREE.Color().setHSL(((h % 1) + 1) % 1, s, l).getHexString();
    g.seeded = s => () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    g.look = (pos, at) => { camBase.set(...pos); camera.position.copy(camBase); camera.lookAt(...at); };
    const camBase = new THREE.Vector3(), camGoal = new THREE.Vector3(), lookNow = new THREE.Vector3();
    // Smooth chase camera.
    g.follow = (pos, at, rate, dt) => {
        const k = dt === undefined ? 1 : 1 - Math.exp(-rate * dt);
        camera.position.lerp(camGoal.copy(pos), k); lookNow.lerp(at, k); if (dt === undefined) lookNow.copy(at); camera.lookAt(lookNow);
    };

    /* ---------- timers and tweens (run on game time) ---------- */
    let jobs = [];
    const curves = { linear: x => x, out: x => 1 - (1 - x) ** 3, inout: x => x < .5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2, back: x => 1 + 2.7 * (x - 1) ** 3 + 1.7 * (x - 1) ** 2,
        bounce: x => { const n = 7.5625, d = 2.75; if (x < 1 / d) return n * x * x; if (x < 2 / d) return n * (x -= 1.5 / d) * x + .75; if (x < 2.5 / d) return n * (x -= 2.25 / d) * x + .9375; return n * (x -= 2.625 / d) * x + .984375; } };
    g.tween = (dur, fn, done, curve = 'inout') => { const j = { t: 0, dur, fn, done, c: curves[curve] }; jobs.push(j); return j; };
    g.after = (dur, done) => g.tween(dur, null, done);
    g.busy = () => jobs.some(j => j.fn && !j.free);
    function runJobs(dt) {
        for (const j of jobs.slice()) {
            j.t += dt; const k = Math.min(1, j.t / j.dur);
            if (j.fn) j.fn(j.c(k), k);
            if (k >= 1) { jobs = jobs.filter(x => x !== j); if (j.done) j.done(); }
        }
    }

    /* ---------- particles ---------- */
    const PN = 700, parts = [], pmesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ toneMapped: true }), PN);
    pmesh.frustumCulled = false; scene.add(pmesh);
    const pd = new THREE.Object3D(), pc = new THREE.Color(); let pi = 0;
    pd.scale.setScalar(0); pd.updateMatrix(); for (let i = 0; i < PN; i++) { pmesh.setMatrixAt(i, pd.matrix); pmesh.setColorAt(i, pc.set('#fff')); }
    g.burst = (pos, color, n = 16, o = {}) => {
        for (let i = 0; i < n; i++) {
            const k = pi++ % PN, v = new THREE.Vector3().randomDirection().multiplyScalar((o.speed || 5) * (0.3 + Math.random() * 0.7));
            if (o.up) v.y = Math.abs(v.y) + o.up; if (o.vel) v.add(o.vel);
            parts[k] = { p: new THREE.Vector3().copy(pos), v, life: (o.life || 0.8) * (0.6 + Math.random() * 0.4), t: 0, s: (o.size || 0.16) * (0.5 + Math.random() * 0.8), g: o.gravity === undefined ? 9 : o.gravity, drag: o.drag || 0 };
            pmesh.setColorAt(k, pc.set(Array.isArray(color) ? g.pickOne(color) : color).multiplyScalar(o.bright || 1.3));
        }
        pmesh.instanceColor.needsUpdate = true;
    };
    function runParts(dt) {
        for (let i = 0; i < PN; i++) {
            const p = parts[i]; if (!p) continue;
            p.t += dt; const k = 1 - p.t / p.life;
            if (k <= 0) { parts[i] = null; pd.scale.setScalar(0); } else {
                p.v.y -= p.g * dt; if (p.drag) p.v.multiplyScalar(Math.exp(-p.drag * dt)); p.p.addScaledVector(p.v, dt);
                pd.position.copy(p.p); pd.rotation.set(p.t * 6, p.t * 5, 0); pd.scale.setScalar(p.s * Math.min(1, k * 1.6));
            }
            pd.updateMatrix(); pmesh.setMatrixAt(i, pd.matrix);
        }
        pmesh.instanceMatrix.needsUpdate = true;
    }
    let shakeAmt = 0; g.shake = (a = 0.3) => { shakeAmt = Math.max(shakeAmt, a); };

    /* ---------- sound (all synthesised) ---------- */
    let ac = null, master = null, muted = g.load('muted', false);
    function audio() {
        if (!ac) { try { ac = new (window.AudioContext || window.webkitAudioContext)(); master = ac.createGain(); master.gain.value = muted ? 0 : 0.5; master.connect(ac.destination); } catch (e) { return null; } }
        if (ac.state === 'suspended') ac.resume().catch(() => {});
        return ac;
    }
    g.note = (freq, dur = 0.2, type = 'sine', vol = 0.25, delay = 0, slide = 0) => {
        if (!ac || g.manual) return; const t = ac.currentTime + delay, o = ac.createOscillator(), v = ac.createGain();
        o.type = type; o.frequency.setValueAtTime(freq, t); if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, freq * slide), t + dur);
        v.gain.setValueAtTime(0.0001, t); v.gain.exponentialRampToValueAtTime(vol, t + 0.012); v.gain.exponentialRampToValueAtTime(0.0001, t + dur);
        o.connect(v).connect(master); o.start(t); o.stop(t + dur + 0.05);
    };
    g.noise = (dur = 0.3, vol = 0.3, freq = 900) => {
        if (!ac || g.manual) return; const b = ac.createBuffer(1, ac.sampleRate * dur, ac.sampleRate), d = b.getChannelData(0);
        for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 2;
        const s = ac.createBufferSource(), f = ac.createBiquadFilter(), v = ac.createGain(); s.buffer = b; f.type = 'lowpass'; f.frequency.value = freq; v.gain.value = vol;
        s.connect(f).connect(v).connect(master); s.start();
    };
    g.sfx = (name, k = 0) => {
        const n = g.note;
        ({ coin: () => { n(660 * 2 ** (k / 12), .1, 'triangle', .25); n(990 * 2 ** (k / 12), .22, 'triangle', .25, .07); },
            tick: () => n(520 * 2 ** (k / 12), .06, 'square', .06), move: () => n(260 * 2 ** (k / 12), .08, 'triangle', .18),
            jump: () => n(300, .18, 'triangle', .22, 0, 2), hit: () => { g.noise(.18, .4, 700); n(120, .15, 'triangle', .3, 0, .5); },
            boom: () => { g.noise(.6, .7, 420); n(70, .5, 'sine', .5, 0, .4); }, bad: () => { n(200, .16, 'sawtooth', .12); n(150, .26, 'sawtooth', .12, .12); },
            win: () => [0, 4, 7, 12].forEach((s, i) => n(523 * 2 ** (s / 12), .32, 'triangle', .22, i * .1)),
            lose: () => [0, -3, -7].forEach((s, i) => n(330 * 2 ** (s / 12), .4, 'triangle', .22, i * .16)), whoosh: () => g.noise(.35, .25, 1500) }[name] || (() => {}))();
    };

    /* ---------- HUD ---------- */
    const el = (tag, cls, parent = document.body) => { const e = document.createElement(tag); e.className = cls; parent.appendChild(e); return e; };
    const hud = el('div', 'hud'), back = el('a', 'chip', hud); back.href = '../index.html'; back.textContent = '← Games';
    const chips = {}, gap = el('div', 'gap', hud), again = el('button', 'chip', hud), mute = el('button', 'chip', hud);
    again.textContent = 'Restart'; again.onclick = () => { again.blur(); g.play(); };
    const showMute = () => { mute.textContent = muted ? 'Sound off' : 'Sound on'; }; showMute();
    mute.onclick = () => { muted = !muted; g.save('muted', muted); audio(); if (master) master.gain.value = muted ? 0 : 0.5; showMute(); mute.blur(); };
    g.hud = o => { for (const k in o) { if (!chips[k]) { const c = el('div', 'chip'); hud.insertBefore(c, gap); c.innerHTML = '<span></span><b></b>'; c.firstChild.textContent = k; chips[k] = c; } const v = String(o[k]); if (chips[k].lastChild.textContent !== v) chips[k].lastChild.textContent = v; chips[k].style.display = o[k] === null ? 'none' : ''; } };
    const toast = el('div', 'toast'), hint = el('div', cfg.hintTop ? 'hint top' : 'hint'); let toastT = 0;
    toast.setAttribute('role', 'status');
    g.msg = (t, s = 1.4) => { toast.textContent = t; toast.classList.add('on'); toastT = s; };
    g.hint = t => { if (hint.textContent !== t) hint.textContent = t; };
    const panel = el('div', 'panel'), card = el('div', 'card', panel);
    function show(html, label, fn) { card.innerHTML = html; const b = el('button', '', card); b.textContent = label; b.onclick = fn; panel.classList.remove('off'); b.focus({ preventScroll: true }); }
    const esc = s => String(s).replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));

    /* ---------- flow ---------- */
    function clear() {
        jobs = []; parts.length = 0; pd.scale.setScalar(0); pd.updateMatrix(); for (let i = 0; i < PN; i++) pmesh.setMatrixAt(i, pd.matrix); pmesh.instanceMatrix.needsUpdate = true;
        g.root.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material && o.material.map) o.material.map.dispose(); if (o.material && o.material.dispose) o.material.dispose(); if (o.isInstancedMesh) o.dispose(); });
        scene.remove(g.root); g.root = new THREE.Group(); scene.add(g.root); g.hint('');
    }
    // Rebuild the world without leaving play. Used when a level changes.
    g.rebuild = () => { clear(); cfg.start(g); };
    g.play = () => { audio(); clear(); g.score = 0; g.time = 0; g.keys = {}; g.state = 'play'; if (cfg.begin) cfg.begin(g); cfg.start(g); panel.classList.add('off'); renderer.domElement.focus({ preventScroll: true }); };
    g.over = (o = {}) => {
        if (g.state !== 'play') return; g.state = 'over'; g.result = o; g.sfx(o.win ? 'win' : 'lose');
        const s = o.score === undefined ? g.score : o.score, low = cfg.lowIsBest; let best = g.load('best', null), record = false;
        if (s !== null && !(low && !o.win) && (best === null || (low ? s < best : s > best)) && (low || s > 0)) { best = s; record = true; g.save('best', s); }
        const unit = cfg.unit || '';
        setTimeout(() => { if (g.state !== 'over') return; show(`<h1>${esc(o.title || (o.win ? 'You did it!' : 'Game over'))}</h1>${s === null ? '' : `<div class="big">${esc(s)}${esc(unit)}</div>`}<p>${o.text ? esc(o.text) + '<br>' : ''}${s === null || best === null ? '' : record ? 'New best!' : 'Best: ' + esc(best) + esc(unit)}</p>`, o.button || 'Play again', g.play); }, g.manual ? 0 : (o.delay === undefined ? 900 : o.delay));
    };
    g.pause = () => { if (g.state === 'play') { g.state = 'pause'; g.keys = {}; show('<h1>Paused</h1><p>Take your time.</p>', 'Resume', () => { g.state = 'play'; panel.classList.add('off'); }); } };

    /* ---------- input ---------- */
    const p = g.pointer = { x: 0, y: 0, px: 0, py: 0, down: false, dx: 0, dy: 0, on: false }, cv = renderer.domElement; cv.tabIndex = 0;
    const setP = e => { const nx = e.clientX, ny = e.clientY; p.dx = nx - p.px; p.dy = ny - p.py; p.px = nx; p.py = ny; p.x = nx / innerWidth * 2 - 1; p.y = 1 - ny / innerHeight * 2; p.on = true; };
    cv.addEventListener('pointerdown', e => { setP(e); if (g.state !== 'play') return; audio(); p.down = true; p.button = e.button; try { cv.setPointerCapture(e.pointerId); } catch (x) { /* synthetic event */ } if (cfg.down) cfg.down(p, g); });
    cv.addEventListener('pointermove', e => { setP(e); if (g.state === 'play' && cfg.move) cfg.move(p, g); });
    const up = e => { if (!p.down) return; setP(e); p.down = false; if (g.state === 'play' && cfg.up) cfg.up(p, g); };
    cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
    cv.addEventListener('contextmenu', e => e.preventDefault());
    cv.addEventListener('wheel', e => { e.preventDefault(); if (g.state === 'play' && cfg.wheel) cfg.wheel(e.deltaY, g); }, { passive: false });
    const press = (code, key) => { if (g.state !== 'play') return; g.keys[code] = true; if (cfg.key) cfg.key(code, key || '', g); };
    addEventListener('keydown', e => {
        if (e.metaKey || e.ctrlKey || e.altKey) return;
        if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code) && g.state === 'play') e.preventDefault();
        if (e.code === 'Escape' || (e.code === 'KeyP' && !cfg.typing)) { g.pause(); return; }
        if (e.repeat) return; press(e.code, e.key);
    });
    addEventListener('keyup', e => { g.keys[e.code] = false; if (g.state === 'play' && cfg.keyup) cfg.keyup(e.code, g); });
    addEventListener('blur', () => { g.keys = {}; });
    document.addEventListener('visibilitychange', () => { if (document.hidden && !g.manual) g.pause(); });
    let sx = 0, sy = 0;
    g.axis = () => { const k = g.keys; return { x: g.clamp((k.ArrowRight || k.KeyD ? 1 : 0) - (k.ArrowLeft || k.KeyA ? 1 : 0) + sx, -1, 1), y: g.clamp((k.ArrowUp || k.KeyW ? 1 : 0) - (k.ArrowDown || k.KeyS ? 1 : 0) + sy, -1, 1) }; };
    // Turns arrow keys / WASD into a step, for turn-based games.
    g.dir = code => ({ ArrowUp: [0, -1], KeyW: [0, -1], ArrowDown: [0, 1], KeyS: [0, 1], ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowRight: [1, 0], KeyD: [1, 0] }[code]);
    const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
    g.hit = (objs, deep = true) => { camera.updateMatrixWorld(); objs.forEach(o => o.updateWorldMatrix(true, true)); ray.setFromCamera(ndc.set(p.x, p.y), camera); return ray.intersectObjects(objs, deep)[0] || null; };
    // Finds which entry of a list was clicked, even if a child mesh was hit.
    g.which = (list, get = o => o) => { const h = g.hit(list.map(get)); if (!h) return null; return list.find(o => { let n = h.object; while (n) { if (n === get(o)) return true; n = n.parent; } return false; }) || null; };
    const plane = new THREE.Plane(), pt = new THREE.Vector3();
    g.onPlane = (normal = [0, 1, 0], d = 0) => { camera.updateMatrixWorld(); ray.setFromCamera(ndc.set(p.x, p.y), camera); plane.normal.set(...normal); plane.constant = -d; return ray.ray.intersectPlane(plane, pt) ? pt.clone() : null; };

    // On-screen controls for touch: pad: ['stick', 'Space:Jump'] or ['steps'] for one key press per flick.
    if (matchMedia('(pointer: coarse)').matches && cfg.pad) {
        document.body.classList.add('touch'); const steps = cfg.pad.includes('steps');
        if (steps || cfg.pad.includes('stick')) {
            const s = el('div', 'pad stick'), knob = document.createElement('i'); s.appendChild(knob); let last = '';
            const mv = e => { const r = s.getBoundingClientRect(); let x = (e.clientX - r.left - 63) / 50, y = (e.clientY - r.top - 63) / 50; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; }
                knob.style.transform = `translate(${x * 38}px,${y * 38}px)`;
                if (steps) { const c = l < .5 ? '' : Math.abs(x) > Math.abs(y) ? (x > 0 ? 'ArrowRight' : 'ArrowLeft') : (y > 0 ? 'ArrowDown' : 'ArrowUp'); if (c !== last) { if (last) g.keys[last] = false; if (c) press(c); last = c; } } else { sx = x; sy = -y; } };
            const end = () => { sx = sy = 0; if (last) g.keys[last] = false; last = ''; knob.style.transform = ''; };
            s.onpointerdown = e => { s.setPointerCapture(e.pointerId); mv(e); }; s.onpointermove = e => { if (s.hasPointerCapture(e.pointerId)) mv(e); }; s.onpointerup = s.onpointercancel = end;
        }
        const box = el('div', 'pad btns');
        cfg.pad.filter(b => b.includes(':')).forEach(b => { const [code, name] = b.split(':'), d = document.createElement('div'); d.textContent = name; box.appendChild(d); d.onpointerdown = e => { e.preventDefault(); d.setPointerCapture(e.pointerId); press(code); }; d.onpointerup = d.onpointercancel = () => { g.keys[code] = false; if (g.state === 'play' && cfg.keyup) cfg.keyup(code, g); }; });
    }

    /* ---------- loop ---------- */
    function tick(dt) {
        if (g.state === 'play') { g.time += dt; runJobs(dt); if (g.state === 'play') cfg.update(dt, g.time, g); }
        else if (g.state === 'over') runJobs(dt);
        if (cfg.always) cfg.always(dt, performance.now() / 1000, g);
        if (g.state !== 'pause') runParts(dt);
        if (toastT > 0 && (toastT -= dt) <= 0) toast.classList.remove('on');
    }
    g.step = (n = 1, dt = 1 / 60) => { for (let i = 0; i < n; i++) tick(dt); }; // for automated tests
    g.render = () => {
        skyMesh.position.copy(camera.position);
        const ox = camera.position.x, oy = camera.position.y;
        if (shakeAmt > 0.002) { camera.position.x += (Math.random() - .5) * shakeAmt; camera.position.y += (Math.random() - .5) * shakeAmt; shakeAmt *= 0.9; }
        composer.render(); camera.position.x = ox; camera.position.y = oy;
    };
    let prev = 0;
    function frame(now) { const dt = Math.min(0.05, (now - prev) / 1000 || 0); prev = now; if (!g.manual) { tick(dt); g.render(); } requestAnimationFrame(frame); }

    if (cfg.begin) cfg.begin(g);
    cfg.start(g);
    show(`<h1>${esc(cfg.title)}</h1><p>${esc(cfg.about)}</p><table>${cfg.controls.map(c => `<tr><td>${esc(c[0])}</td><td>${esc(c[1])}</td></tr>`).join('')}</table>`, 'Start Game', g.play);
    requestAnimationFrame(frame);
    return g;
}
