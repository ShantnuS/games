// A ball rolls down a loss landscape in fog. Only the ground near it is lit.
const s = {}, R = 26;
function height(x, z) { let h = 7 + .012 * (x * x + z * z) + s.wave * Math.sin(x * .55 + s.p1) * Math.cos(z * .5 + s.p2); for (const w of s.wells) h -= w.d * Math.exp(-((x - w.x) ** 2 + (z - w.z) ** 2) / (2 * w.r * w.r)); return h; }
const slope = (x, z) => { const e = .05; return [(height(x + e, z) - height(x - e, z)) / (2 * e), (height(x, z + e) - height(x, z - e)) / (2 * e)]; };
function settle(x, z) { for (let i = 0; i < 600; i++) { const [a, b] = slope(x, z); x -= a * .06; z -= b * .06; } return [x, z, height(x, z)]; }
const loss = h => Math.max(0, (h - s.best[2]) / (s.top - s.best[2]));
function submit() {
    if (s.done) return; s.done = true; const l = loss(height(s.x, s.z)), ok = l < .04; s.reveal = 1; g.sfx(ok ? 'win' : 'bad');
    g.msg(ok ? 'Global minimum!' : 'Stuck in a local minimum', 2.6); if (ok) { g.score += 100 + s.kicks * 10 + Math.ceil(s.time); g.burst(s.ball.position, ['#fff', '#8affd2'], 50, { up: 4 }); }
    g.tween(2.4, k => { s.u.reveal.value = 8 + k * 60; const a = k * 1.2; g.camera.position.set(Math.sin(a) * 34, 34, Math.cos(a) * 34); g.camera.lookAt(0, 0, 0); }, () => { if (ok) { s.n++; g.rebuild(); } else g.over({ title: 'Converged', text: `Final loss ${l.toFixed(3)}. The flag marks where the real minimum was. Landscapes solved: ${s.n - 1}.`, delay: 1400 }); });
}
Arcade({
    title: 'Gradient Descent', about: 'You are a ball looking for the lowest point of a landscape you cannot see. Gravity will take you to a valley. It may not be the right one.',
    controls: [['Arrows / WASD', 'Nudge the ball'], ['Space', 'Kick in the direction you are holding'], ['Enter', 'Submit this valley as the lowest']], pad: ['stick', 'Space:Kick', 'Enter:Submit'],
    accent: '#8affd2', sky: ['#0b1030', '#04050f'], bloom: .5, bloomAt: .6, fov: 50,
    begin() { s.n = 1; },
    start() {
        s.wave = Math.min(.9, .25 + s.n * .08); s.p1 = g.rand(6); s.p2 = g.rand(6);
        for (;;) {
            s.wells = []; const n = 3 + Math.min(5, s.n); for (let i = 0; i < n * 20 && s.wells.length < n; i++) { const w = { x: g.rand(-18, 18), z: g.rand(-18, 18), r: g.rand(2.6, 4), d: g.rand(3, 5.5) }; if (s.wells.every(o => Math.hypot(o.x - w.x, o.z - w.z) > 7.5)) s.wells.push(w); }
            s.wells[0].d = 7.6; const mins = s.wells.map(w => settle(w.x, w.z)).sort((a, b) => a[2] - b[2]); s.best = mins[0];
            for (let k = 0; k < 40; k++) { s.x = g.rand(-20, 20); s.z = g.rand(-20, 20); const e = settle(s.x, s.z); if (Math.hypot(e[0] - s.best[0], e[1] - s.best[1]) > 9 && Math.hypot(s.x - s.best[0], s.z - s.best[1]) > 14) { s.top = 11; break; } s.top = 0; }
            if (s.top && mins[1][2] - mins[0][2] > .9) break;
        }
        const geo = new THREE.PlaneGeometry(R * 2, R * 2, 170, 170); geo.rotateX(-Math.PI / 2); const p = geo.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, height(p.getX(i), p.getZ(i)));
        geo.computeVertexNormals();
        s.u = { ball: { value: g.v() }, reveal: { value: 8 }, low: { value: s.best[2] }, top: { value: 13 }, trail: { value: Array.from({ length: 48 }, () => g.v(999, 0, 999)) } }; s.ti = 0; s.tt = 0;
        g.add(new THREE.Mesh(geo, new THREE.ShaderMaterial({ uniforms: s.u, side: THREE.DoubleSide,
            vertexShader: 'varying vec3 w; varying vec3 n; void main(){ w=position; n=normal; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
            fragmentShader: `uniform vec3 ball; uniform float reveal, low, top; uniform vec3 trail[48]; varying vec3 w; varying vec3 n;
            void main(){ float h=clamp((w.y-low)/(top-low),0.,1.); vec3 c = h<.33? mix(vec3(.1,.9,.7),vec3(.15,.4,1.),h*3.) : h<.66? mix(vec3(.15,.4,1.),vec3(.65,.2,.9),h*3.-1.) : mix(vec3(.65,.2,.9),vec3(1.,.35,.35),h*3.-2.);
              float f=w.y*1.6, line=1.-smoothstep(0.,1.6,abs(fract(f)-.5)/max(fwidth(f),.0001)); float sh=.35+.65*max(0.,dot(normalize(n),normalize(vec3(.4,.8,.3))));
              float v=1.-smoothstep(reveal*.35,reveal,distance(w.xz,ball.xz)), m=0.; for(int i=0;i<48;i++) m=max(m,1.-smoothstep(1.,4.,distance(w.xz,trail[i].xz)));
              v=max(v,m*.28); gl_FragColor=vec4(c*(sh*.4+line*.95)*v,1.); }` })));
        s.ball = g.add(g.group(g.ball(.5, '#ffffff', { glow: 1.4 }), g.glow('#c9fff0', 25, 12, [0, 1.5, 0])));
        const fy = s.best[2]; s.flag = g.add(g.group(g.cyl(.06, .06, 3, '#fff', { glow: 1, at: [0, 1.5, 0] }), g.box(1.2, .7, .06, '#8affd2', { glow: 1.6, at: [.6, 2.6, 0] })), s.best[0], fy, s.best[1]); s.flag.visible = false;
        Object.assign(s, { vx: 0, vz: 0, kicks: 5, time: 60, done: false, ang: 0 }); g.stars(400); this.update(0, 0);
        if (g.state === 'play') { g.msg(`Landscape ${s.n}`); g.hint('Teal is low, red is high. Kick to escape a shallow valley, press Enter when you are sure'); }
    },
    key(c) {
        if (s.done) return; if (c === 'Enter') submit();
        if (c === 'Space' && s.kicks > 0) { const a = g.axis(); let l = Math.hypot(a.x, a.y), x = a.x, z = -a.y; if (!l) { x = s.vx; z = s.vz; l = Math.hypot(x, z) || 1; } s.vx += x / l * 13; s.vz += z / l * 13; s.kicks--; g.sfx('jump'); g.burst(s.ball.position, '#8affd2', 16); }
    },
    update(dt) {
        if (s.done) { s.flag.visible = true; return; }
        const a = g.axis(), [sx, sz] = slope(s.x, s.z); s.vx += (-sx * 9 + a.x * 5.5) * dt; s.vz += (-sz * 9 - a.y * 5.5) * dt; const f = Math.exp(-.75 * dt); s.vx *= f; s.vz *= f; s.x += s.vx * dt; s.z += s.vz * dt;
        const l = Math.hypot(s.x, s.z); if (l > R - 2) { s.x *= (R - 2) / l; s.z *= (R - 2) / l; s.vx *= -.4; s.vz *= -.4; }
        const h = height(s.x, s.z); s.ball.position.set(s.x, h + .5, s.z); s.u.ball.value.copy(s.ball.position); if ((s.tt -= dt) < 0) { s.tt = .35; s.u.trail.value[s.ti++ % 48].copy(s.ball.position); }
        const at = s.ball.position; g.follow(g.v(at.x, at.y + 11, at.z + 11), at, 5, dt || undefined); s.time -= dt;
        g.hud({ Score: g.score, Landscape: s.n, Loss: loss(h).toFixed(3), Kicks: s.kicks, Time: Math.ceil(s.time) }); if (s.time <= 0) submit();
    }
});
