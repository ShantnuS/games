// Falling blocks seen from above, down a well. Fill a whole layer to clear it.
const s = {}, N = 5, DEPTH = 11;
const SHAPES = [[[0, 0, 0]], [[0, 0, 0], [1, 0, 0]], [[-1, 0, 0], [0, 0, 0], [1, 0, 0]], [[0, 0, 0], [1, 0, 0], [0, 0, 1]], [[-1, 0, 0], [0, 0, 0], [1, 0, 0], [1, 0, 1]], [[-1, 0, 0], [0, 0, 0], [1, 0, 0], [0, 0, 1]], [[0, 0, 0], [1, 0, 0], [0, 0, 1], [-1, 0, 1]], [[0, 0, 0], [1, 0, 0], [0, 0, 1], [1, 0, 1]], [[0, 0, 0], [1, 0, 0], [0, 0, 1], [0, 1, 0]]];
const colour = y => g.hsl(.95 - y * .085, .75, .58), idx = (x, y, z) => y * N * N + z * N + x, pos = (x, y, z) => [x - (N - 1) / 2, y + .5, z - (N - 1) / 2];
const ok = (cells, x, y, z) => cells.every(c => { const a = x + c[0], b = y + c[1], d = z + c[2]; return a >= 0 && d >= 0 && a < N && d < N && b >= 0 && (b >= DEPTH || !s.grid[idx(a, b, d)]); });
function draw() {
    let i = 0; for (let y = 0; y < DEPTH; y++) for (let z = 0; z < N; z++) for (let x = 0; x < N; x++) if (s.grid[idx(x, y, z)]) { const p = pos(x, y, z); s.solid.put(i++, { x: p[0], y: p[1], z: p[2], c: colour(y) }); } s.solid.count = i;
    let d = s.y; while (ok(s.cells, s.x, d - 1, s.z)) d--; s.cells.forEach((c, k) => { const p = pos(s.x + c[0], d + c[1], s.z + c[2]); s.ghost.put(k, { x: p[0], y: p[1], z: p[2] }); }); s.ghost.count = s.cells.length; s.live.count = s.cells.length; s.drop = d;
}
function spawn() { s.cells = s.bag.pop().map(c => [...c]); if (!s.bag.length) refill(); s.x = 2; s.z = 2; s.y = DEPTH - 1; s.vy = s.y + 1; s.vx = 2; s.vz = 2; s.acc = 0; if (!ok(s.cells, s.x, s.y, s.z)) { draw(); g.over({ title: 'The well is full', text: `${s.layers} layers cleared.` }); return; } draw(); }
function refill() { s.bag = g.shuffle(SHAPES.slice(s.layers < 2 ? 1 : 0, s.layers < 3 ? 8 : 9).concat(SHAPES.slice(1, 5))); }
function land() {
    s.cells.forEach(c => { const y = s.y + c[1]; if (y < DEPTH) s.grid[idx(s.x + c[0], y, s.z + c[2])] = 1; }); g.score += 5; g.sfx('hit'); g.shake(.08); let n = 0;
    for (let y = 0; y < DEPTH; y++) if (s.grid.slice(y * N * N, (y + 1) * N * N).every(Boolean)) { for (let i = 0; i < 26; i++) g.burst(g.v(g.rand(-2.5, 2.5), y + n + .5, g.rand(-2.5, 2.5)), colour(y), 3, { gravity: -4, speed: 3 }); s.grid.splice(y * N * N, N * N); s.grid.push(...Array(N * N).fill(0)); y--; n++; }
    if (n) { s.layers += n; g.score += [0, 100, 300, 700, 1500][n]; g.sfx('win'); g.msg(['', 'Layer clear', 'Double', 'Triple', 'Quadruple'][n]); } g.hud({ Score: g.score, Layers: s.layers, Speed: 1 + Math.floor(s.layers / 3) }); spawn();
}
function rotate(ax) { const r = s.cells.map(([x, y, z]) => ax === 'x' ? [x, -z, y] : ax === 'y' ? [-z, y, x] : [-y, x, z]); for (const [dx, dy, dz] of [[0, 0, 0], [1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1], [0, 1, 0], [0, -1, 0]]) if (ok(r, s.x + dx, s.y + dy, s.z + dz)) { s.cells = r; s.x += dx; s.y += dy; s.z += dz; s.spin = .2; s.axis = ax; g.sfx('move', 7); draw(); return; } g.sfx('tick', -12); }
Arcade({
    title: 'The Well', about: 'Falling blocks, looking straight down. Fill every square of a layer to clear it, and do not let the pile reach you.',
    controls: [['Arrows', 'Slide'], ['Q / W / E', 'Rotate on each axis'], ['Space', 'Drop']], pad: ['steps', 'KeyQ:Tip', 'KeyW:Turn', 'KeyE:Roll', 'Space:Drop'], accent: '#c9a2ff', sky: ['#1a1230', '#0a0716'], bloom: .35, fov: 62, shadow: 9, sunPos: [3, 20, 2], minAspect: 1.2,
    start() {
        s.grid = Array(N * N * DEPTH).fill(0); s.layers = 0; const l = (w, h, d, x, y, z) => g.add(g.box(w, h, d, '#7a5ad0', { glow: .5, cast: false, sharp: true }), x, y, z), H = N / 2; for (let y = 0; y <= DEPTH; y++) { const w = y === DEPTH ? .08 : .025; l(N, w, w, 0, y, H); l(N, w, w, 0, y, -H); l(w, w, N, H, y, 0); l(w, w, N, -H, y, 0); } for (let i = 0; i <= N; i++) { const a = i - H; l(.025, DEPTH, .025, a, DEPTH / 2, H); l(.025, DEPTH, .025, a, DEPTH / 2, -H); l(.025, DEPTH, .025, H, DEPTH / 2, a); l(.025, DEPTH, .025, -H, DEPTH / 2, a); l(N, .025, .025, 0, 0, a); l(.025, .025, N, a, 0, 0); }
        g.add(g.box(N, .1, N, '#241a45', { sharp: true, cast: false }), 0, -.07, 0); [[H, 0], [-H, 0], [0, H], [0, -H]].forEach(([x, z]) => g.add(g.box(x ? .1 : N, DEPTH, x ? N : .1, '#1c1438', { sharp: true, cast: false }), x * 1.03, DEPTH / 2, z * 1.03));
        const geo = new THREE.RoundedBoxGeometry(.97, .97, .97, 2, .08); s.solid = g.many(geo, '#fff', Array.from({ length: N * N * DEPTH }, () => ({ s: 1 })), { rough: .4 }); s.live = g.many(geo.clone(), '#b07cff', Array.from({ length: 4 }, () => ({})), { alpha: .7, glow: .25, cast: false }); s.ghost = g.many(new THREE.BoxGeometry(1.01, 1.01, 1.01), new THREE.MeshBasicMaterial({ color: '#ffffff', wireframe: true, transparent: true, opacity: .35 }), Array.from({ length: 4 }, () => ({})), { cast: false });
        refill(); spawn(); g.camera.up.set(0, 0, -1); g.camera.position.set(0, DEPTH + 6.2, .01); g.camera.lookAt(0, 0, 0); g.hud({ Score: 0, Layers: 0, Speed: 1 }); this.pose(1);
    },
    pose(dt) { s.vx = g.ease(s.vx, s.x, 22, dt); s.vz = g.ease(s.vz, s.z, 22, dt); s.vy = g.ease(s.vy, s.y, 16, dt); s.cells.forEach((c, i) => { const p = pos(s.vx + c[0], s.vy + c[1], s.vz + c[2]); s.live.put(i, { x: p[0], y: p[1], z: p[2] }); }); },
    key(c) { const k = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[c]; if (k) { if (ok(s.cells, s.x + k[0], s.y, s.z + k[1])) { s.x += k[0]; s.z += k[1]; g.sfx('tick'); draw(); } } else if (c === 'KeyQ') rotate('x'); else if (c === 'KeyW') rotate('y'); else if (c === 'KeyE') rotate('z'); else if (c === 'Space') { g.score += s.y - s.drop; s.y = s.drop; g.sfx('whoosh'); land(); } },
    update(dt) { s.acc += dt; const every = Math.max(.18, 1.5 * .84 ** Math.floor(s.layers / 3)); if (s.acc > every) { s.acc = 0; if (ok(s.cells, s.x, s.y - 1, s.z)) { s.y--; draw(); } else land(); } this.pose(dt); }
});
