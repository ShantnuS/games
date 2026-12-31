// Turn-based time loops. Earlier runs replay their moves beside you.
// a-c are plates, A-C the doors they hold open. S start, E exit.
const LEVELS = [
    { loops: 2, name: 'Hold the door', map: ['#######', '#S...a#', '#.#####', '#..A.E#', '#######'] },
    { loops: 2, name: 'The long way', map: ['#########', '#a..S...#', '#######.#', '#.......#', '#.#######', '#...A..E#', '#########'] },
    { loops: 3, name: 'Two of me', map: ['#########', '#a..S..b#', '####.####', '####A####', '####.####', '#...B..E#', '#########'] },
    { loops: 3, name: 'Relay', map: ['#########', '#S..a...#', '#.#######', '#.A...b.#', '#.#######', '#...B..E#', '#########'] },
    { loops: 2, name: 'Timing', map: ['###########', '#S..a....b#', '#.#########', '#..A..B..E#', '###########'] },
    { loops: 3, name: 'Chain', map: ['###########', '#a...S...b#', '#####.#####', '#c.A...B..#', '#########.#', '#E...C....#', '###########'] },
    { loops: 2, name: 'There and back', map: ['##########', '#b..S...a#', '####.#####', '#...A..B.#', '########.#', '#E..A....#', '##########'] },
    { loops: 3, name: 'Everyone, together', map: ['#############', '#a....S....b#', '######.######', '#c..A...B...#', '###########.#', '#E.A..C..B..#', '#############'] }
];
const s = {}, COL = { a: '#ff7a59', b: '#5ad1ff', c: '#ffe066' }, GH = ['#b48cff', '#7dffc4', '#ff9ad0'];
const cell = (x, y) => (LEVELS[s.l].map[y] || '')[x] || '#';
const held = c => s.actors.some(a => cell(a.x, a.y) === c);
const isDoor = c => c >= 'A' && c <= 'C';
const free = (x, y) => { const c = cell(x, y); return c !== '#' && !(isDoor(c) && !held(c.toLowerCase())); };
const wx = x => (x - s.W / 2 + .5) * 1.5, wz = y => (y - s.H / 2 + .5) * 1.5;
function person(color, ghost) {
    const o = ghost ? { alpha: .55, glow: .6 } : { glow: .15 }, k = g.group(g.cyl(.24, .38, .75, color, { ...o, at: [0, .45, 0] }), g.ball(.27, ghost ? color : '#ffe0c2', { ...o, at: [0, 1.02, 0] }));
    if (!ghost) k.add(g.cone(.3, .5, '#ff5f7e', { at: [0, 1.38, 0] })); return k;
}
function resetRun() { // everyone back to the start, clock to zero
    s.turn = 0; s.moves = []; s.busy = false; s.actors.forEach(a => { a.x = s.sx; a.y = s.sy; a.m.position.set(wx(a.x), 0, wz(a.y)); }); doors(true); hud();
}
function hud() { g.hud({ Level: `${s.l + 1} / ${LEVELS.length}`, Turn: s.turn, 'Loops left': LEVELS[s.l].loops - s.actors.length }); }
function doors(now) { s.doors.forEach(d => { const open = held(d.c) || s.actors.some(a => a.x === d.x && a.y === d.y), y = open ? -.95 : .65; if (now) d.m.position.y = y; else if (d.open !== open) { const f = d.m.position.y; g.tween(.2, k => { d.m.position.y = g.lerp(f, y, k); }); g.sfx('tick', open ? 5 : -5); } d.open = open; }); s.plates.forEach(p => { p.m.position.y = held(p.c) ? .02 : .1; p.m.material.emissiveIntensity = held(p.c) ? 2 : .35; }); }
function act(dx, dy) {
    if (s.busy || s.won) return; const me = s.actors[s.actors.length - 1], plan = s.actors.map((a, i) => { const m = a === me ? [dx, dy] : s.past[i][s.turn] || [0, 0]; return free(a.x + m[0], a.y + m[1]) ? m : [0, 0]; });
    if ((dx || dy) && !plan[plan.length - 1][0] && !plan[plan.length - 1][1]) { g.sfx('tick', -14); return; }
    s.moves.push([dx, dy]); s.turn++; s.busy = true; g.sfx('move', s.turn % 5);
    s.actors.forEach((a, i) => { const [mx, my] = plan[i], x0 = a.m.position.x, z0 = a.m.position.z, off = a === me ? 0 : (i % 2 ? .14 : -.14); a.x += mx; a.y += my; g.tween(.15, (k, r) => { a.m.position.set(g.lerp(x0, wx(a.x) + off, k), Math.sin(r * Math.PI) * (mx || my ? .22 : 0), g.lerp(z0, wz(a.y) + off, k)); }); });
    doors(); hud();
    g.after(.16, () => { s.busy = false; if (cell(me.x, me.y) === 'E') { s.won = true; g.sfx('win'); g.msg('Out of the loop'); g.burst(me.m.position, ['#fff', '#7dffc4', '#ffe066'], 40, { up: 3 }); g.after(1.3, () => { if (++s.l >= LEVELS.length) { s.l--; g.over({ win: true, title: 'Loop closed', score: null, text: 'You could not have done it without yourself.' }); } else { g.save('level', s.l); s.past = []; g.rebuild(); } }); } });
}
function rewind() {
    if (s.busy || s.won) return; if (s.actors.length >= LEVELS[s.l].loops) { g.msg('No loops left. Press R to restart the level'); g.sfx('bad'); return; }
    s.past.push(s.moves); s.busy = true; g.sfx('whoosh'); g.msg('Rewind'); const from = s.actors.map(a => a.m.position.clone());
    g.tween(.5, k => s.actors.forEach((a, i) => a.m.position.lerpVectors(from[i], g.v(wx(s.sx), 0, wz(s.sy)), k)), () => g.rebuild());
}
Arcade({
    title: "Yesterday's Me", about: 'Doors only stay open while someone stands on the plate. Nobody else is here, so rewind time and let your earlier self hold it.',
    controls: [['Arrows / WASD', 'Move'], ['X', 'Wait a turn'], ['Space', 'Rewind: this run becomes a ghost'], ['R', 'Restart the level']], pad: ['steps', 'Space:Rewind', 'KeyX:Wait'],
    accent: '#b48cff', sky: ['#34246b', '#120d2b'], bloom: .45, bloomAt: .8, fov: 40,
    begin() { s.l = g.load('level', 0) % LEVELS.length; s.past = []; },
    start() {
        const map = LEVELS[s.l].map; s.H = map.length; s.W = map[0].length; s.doors = []; s.plates = []; s.actors = []; s.won = false; const walls = [], tiles = [];
        map.forEach((r, y) => [...r].forEach((c, x) => { const X = wx(x), Z = wz(y);
            if (c === '#') { if ([-1, 0, 1].some(i => [-1, 0, 1].some(j => cell(x + i, y + j) !== '#'))) walls.push({ x: X, y: -.1 + ((x * 7 + y * 3) % 4) * .05, z: Z, c: g.hsl(.7 + ((x * 5 + y) % 5) * .012, .35, .42) }); return; }
            tiles.push({ x: X, y: -.1, z: Z, c: (x + y) % 2 ? '#5d5391' : '#685ca3' }); if (c === 'S') { s.sx = x; s.sy = y; }
            if (COL[c]) s.plates.push({ c, m: g.add(g.cyl(.5, .55, .16, COL[c], { glow: .35 }), X, .1, Z) });
            if (isDoor(c)) { const k = c.toLowerCase(), m = g.box(1.4, 1.4, .5, COL[k], { glow: .3 }); if (cell(x, y - 1) !== '#' && cell(x, y + 1) !== '#') m.rotation.y = 0; else if (cell(x - 1, y) !== '#') m.rotation.y = Math.PI / 2; g.add(m, X, .65, Z); s.doors.push({ c: k, x, y, m }); }
            if (c === 'E') { s.exit = g.add(g.group(g.ring(.55, .09, '#7dffc4', { glow: 2, at: [0, .75, 0] }), g.glow('#7dffc4', 6, 6, [0, .8, 0])), X, 0, Z); }
        }));
        g.many(new THREE.RoundedBoxGeometry(1.46, 1.3, 1.46, 2, .1), '#ffffff', walls); g.many(new THREE.BoxGeometry(1.46, .2, 1.46), '#ffffff', tiles, { cast: false });
        for (let i = 0; i <= s.past.length; i++) { const me = i === s.past.length, a = { x: s.sx, y: s.sy, m: person(me ? '#4f8dff' : GH[i % 3], !me) }; g.add(a.m); s.actors.push(a); }
        const k = Math.max(s.W * .95, s.H * 1.45); g.look([0, k * 1.35, k * .85], [0, 0, .3]); resetRun();
        if (g.state === 'play') { if (!s.past.length) g.msg(LEVELS[s.l].name, 1.8); g.hint(s.l === 0 ? (s.past.length ? 'Your past self is walking to the plate. Head for the door' : 'Walk to the orange plate, then press Space') : 'Space: rewind   X: wait   R: restart level'); }
    },
    key(c) { const d = g.dir(c); if (d) act(...d); else if (c === 'KeyX') act(0, 0); else if (c === 'Space') rewind(); else if (c === 'KeyR') { s.past = []; g.rebuild(); } },
    update(dt, t) { s.exit.children[0].rotation.y = t * 1.5; }
});
