// Each sculpture is a flat picture whose pixels are pushed to random depths,
// so its shadow only makes sense from one direction.
const ART = {
    heart: '.XX.XX. XXXXXXX XXXXXXX XXXXXXX .XXXXX. ..XXX.. ...X...',
    house: '...X.... ..XXX... .XXXXX.. XXXXXXX. .XXXXX.. .XX.XX.. .XX.XX..',
    cat: 'X...X.... XXXXX.... X.X.X...X XXXXX...X .XXXXXXXX ..XXXXXX. ..X.XX.X. ..X.X..X.',
    fish: '...XXX..X ..XXXXX.X .XX.XXXXX XXXXXXXXX .XXXXXXXX ..XXXXX.X ...XXX..X',
    tree: '...X... ..XXX.. .XXXXX. ..XXX.. .XXXXX. XXXXXXX ...X... ...X...',
    rocket: '...X... ..XXX.. ..X.X.. ..XXX.. ..XXX.. .XXXXX. XXXXXXX X.X.X.X ..X.X..',
    duck: '..XXX.... ..X.XX... XXXXXX... ..XXX...X ..XXXXXXX ..XXXXXX. ...XXXXX. ....XX...',
    key: '.XXX..... XX.XX.... X...XXXXX XX.XX.X.X .XXX..X.X',
    umbrella: '....X.... ..XXXXX.. .XXXXXXX. XXXXXXXXX X.X.X.X.X ....X.... ....X.... ..X.X.... ..XXX....',
    boat: '....X.... ....XX... ....XXX.. ....XXXX. ....X.... XXXXXXXXX .XXXXXXX. ..XXXXX..',
    rabbit: '.X.X..... .X.X..... .XXX..... XX.XX.... XXXXX.... .XXXXXX.. .XXXXXXXX .XXXXXXX. .XX..XX..',
    star: '....X.... ....X.... ...XXX... XXXXXXXXX .XXXXXXX. ..XXXXX.. ..XXXXX.. .XXX.XXX. .X.....X.'
};
const NAMES = Object.keys(ART), s = {}, Q = () => new THREE.Quaternion(), HOME = Q(), FLIP = Q().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI);
const off = () => Math.min(s.obj.quaternion.angleTo(HOME), s.obj.quaternion.angleTo(FLIP));
Arcade({
    title: 'Shadow Theatre', about: 'A floating pile of rubble casts a shadow. Turn it until the shadow becomes a picture.',
    controls: [['Drag', 'Turn the sculpture'], ['Q / E', 'Roll it'], ['Arrows', 'Fine turning']], pad: ['stick'],
    accent: '#ffc98a', sky: ['#3a2430', '#1a0f16'], env: .15, ambient: .35, sun: 4.2, sunColor: '#ffdcae', sunPos: [0, 0, 30], shadow: 11, fov: 42, bloom: .15,
    begin() { s.n = 0; s.order = g.shuffle([...NAMES]); },
    start() {
        s.done = false; const rows = ART[s.order[s.n]].split(' '), H = rows.length, W = Math.max(...rows.map(r => r.length)), u = .78, hue = s.n / 12;
        const wall = g.box(60, 34, 1, '#c98f6a', { at: [0, 0, -13], cast: false, rough: 1, sharp: true }); g.add(wall);
        g.add(g.box(60, .8, 34, '#6d3d2c', { at: [0, -8.5, 0], cast: false, sharp: true }));
        s.obj = g.group(); g.add(s.obj);
        const cells = []; rows.forEach((r, y) => [...r].forEach((c, x) => { if (c === 'X') cells.push([(x - (W - 1) / 2) * u, ((H - 1) / 2 - y) * u]); }));
        const cols = [g.hsl(hue, .55, .55), g.hsl(hue + .08, .6, .62), g.hsl(hue + .5, .35, .6)];
        cells.forEach(([x, y]) => { const lim = Math.sqrt(Math.max(1, 20 - x * x - y * y)); s.obj.add(g.box(u * 1.02, u * 1.02, u * g.rand(.7, 1.6), g.pickOne(cols), { at: [x, y, g.rand(-lim, lim)], round: .06, rough: .45 })); });
        do s.obj.quaternion.random(); while (off() < 1.1);
        g.look([15, 3.2, 13], [2.5, -.3, -6]); s.name = s.order[s.n]; s.warm = 0;
        g.hud({ Sculpture: `${s.n + 1} / 12`, Time: Math.floor(g.time) + 's' }); if (g.state === 'play' && !s.n) g.hint('The lamp glows brighter as you get closer');
        s.lamp = g.add(g.group(g.cyl(.5, .9, 1, '#3b2a24'), g.ball(.42, '#ffd28a', { at: [0, -.4, 0], glow: 1 })), -4.8, 6.6, 3);
        s.bulb = s.lamp.children[1].material; s.point = g.glow('#ffb866', 5, 24); s.lamp.add(s.point); s.point.position.y = -1;
    },
    turn(dx, dy, r = 0) { if (s.done) return; const q = Q().setFromEuler(new THREE.Euler(dy, dx, r)); s.obj.quaternion.premultiply(q); },
    move(p) { if (p.down) this.turn(p.dx * .008, p.dy * .008); },
    update(dt, t) {
        const a = g.axis(), k = g.keys; this.turn(a.x * dt * .9, -a.y * dt * .9, ((k.KeyQ ? 1 : 0) - (k.KeyE ? 1 : 0)) * dt * .9);
        const d = off(); s.warm = g.ease(s.warm, Math.max(0, 1 - d / 1.5) ** 2, 6, dt); s.bulb.emissiveIntensity = .3 + s.warm * 5; s.point.intensity = 2 + s.warm * 60;
        g.hud({ Time: Math.floor(g.time) + 's' });
        if (!s.done && d < .13) {
            s.done = true; const from = s.obj.quaternion.clone(), to = from.angleTo(HOME) < from.angleTo(FLIP) ? HOME : FLIP; g.hint('');
            g.tween(.5, e => s.obj.quaternion.slerpQuaternions(from, to, e)); g.msg(`A ${s.name}!`, 2); g.sfx('win'); g.burst(g.v(4, 0, -9), ['#ffd28a', '#fff'], 40);
            g.after(2.3, () => { if (++s.n >= 12) { s.n = 11; g.over({ win: true, title: 'The curtain falls', score: Math.floor(g.time), text: 'All twelve shadows found.' }); } else g.rebuild(); });
        }
    },
    lowIsBest: true, unit: 's'
});
