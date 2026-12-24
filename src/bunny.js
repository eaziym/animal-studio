// Made by rabbit/studio.sh from the game's src/game/trial/bun.js and src/game/dandan/gait.js. Do not edit.

// src/math.js
var PI = Math.PI, TAU = 2 * PI, { min, max, floor, abs, sin, cos, sqrt, pow, hypot, exp } = Math, clamp = (v, lo = 0, hi = 1) => max(lo, min(hi, v)), mix = (a, b, t) => a + (b - a) * t;
function smooth(a, b, v) {
  let t = clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
}

// src/game/trial/bun.js
var size = 0.92, rad = PI / 180, at = (f, q) => [0, 1, 2].map((i) => f.x[i] * q[0] + f.y[i] * q[1] + f.z[i] * q[2] + f.p[i]), turned = (f, q) => [0, 1, 2].map((i) => f.x[i] * q[0] + f.y[i] * q[1] + f.z[i] * q[2]), into = (a, b) => ({ x: turned(a, b.x), y: turned(a, b.y), z: turned(a, b.z), p: at(a, b.p) });
function spin(pitch = 0, yaw = 0, roll = 0) {
  let [a, b, c] = [pitch, yaw, roll].map((v) => v * rad), [ca, sa, cb, sb, cc, sc] = [cos(a), sin(a), cos(b), sin(b), cos(c), sin(c)], P = { x: [1, 0, 0], y: [0, ca, -sa], z: [0, sa, ca], p: [0, 0, 0] }, Y = { x: [cb, 0, -sb], y: [0, 1, 0], z: [sb, 0, cb], p: [0, 0, 0] }, R = { x: [cc, -sc, 0], y: [sc, cc, 0], z: [0, 0, 1], p: [0, 0, 0] };
  return into(Y, into(P, R));
}
var hang = (r, q, to) => {
  let v = turned(r, q);
  return { ...r, p: to.map((n, i) => n - v[i]) };
}, sized = (f, k) => ({ ...f, x: f.x.map((v) => v * k[0]), y: f.y.map((v) => v * k[1]), z: f.z.map((v) => v * k[2]) }), angle = (a, b) => Math.atan2(b[1] - a[1], b[2] - a[2]) / rad, postures = {
  stand: [112, -93.3, 0, 122, 13.6, 0, 0, 0, 0],
  sit: [67, -99.7, 17, 107, -1, 15, 29, 6, -24],
  loaf: [75.1, -91.3, 15, 90.9, 5.9, -7, 0, 0, -10],
  tall: [64, -90, 32, 138, -8, 36, 44, 3, -28],
  low: [66, -96, 8, 82, 12, -6, -8, -3, -6],
  up: [70, -90, 44, 180, -58, 84, 74, 4, -30],
  reach: [92, -102, -8, 90, 24, -6, -10, 2, 10],
  side: [84, -116, -4, 92, 22, -2, 2, 2, -4]
}, blend = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
function rabbitBody(bones, mood = {}) {
  let J = Object.fromEntries(Object.entries(bones).map(([n, [h, t]]) => [n, { h, t }])), hip = J.thighL.h, chest0 = J.chest.h, back0 = J.lumbar.h, [rump, front] = [hip[2] + 93.34, chest0[2] - 13.6].map((v) => Math.abs(v) < 0.01 ? 0 : v), dist = (a, b) => Math.hypot(a[1] - b[1], a[2] - b[2]), fold0 = angle(J.thighL.h, J.thighL.t), knee0 = angle(J.shinL.h, J.shinL.t), curve = (a, b, ta, tb, u) => {
    let u2 = u * u, u3 = u2 * u;
    return [0, 1].map((i) => (2 * u3 - 3 * u2 + 1) * a[i] + (u3 - 2 * u2 + u) * ta[i] + (3 * u2 - 2 * u3) * b[i] + (u3 - u2) * tb[i]);
  }, slope = (a, b, ta, tb, u) => {
    let u2 = u * u, v = [0, 1].map((i) => (6 * u2 - 6 * u) * a[i] + (3 * u2 - 4 * u + 1) * ta[i] + (6 * u - 6 * u2) * b[i] + (3 * u2 - 2 * u) * tb[i]);
    return Math.atan2(v[0], v[1]) / rad;
  }, A0 = back0.slice(1), B0 = chest0.slice(1), run0 = Math.hypot(B0[0] - A0[0], B0[1] - A0[1]), ta0 = [28, run0 * 1.02], tb0 = [-46, run0 * 0.98], mids = ["back", "ribs"].map((n) => {
    let q = J[n].h.slice(1), u = (q[1] - A0[1]) / (B0[1] - A0[1]), c = curve(A0, B0, ta0, tb0, u);
    return { n, u, off: [q[0] - c[0], q[1] - c[1]], turn: slope(A0, B0, ta0, tb0, u) };
  });
  function limb(M, parent, upper, lower, target, bend, shift, long = 1) {
    let a = at(M[parent], J[upper].h), h = J[upper].h, k = J[lower].h, e = J[lower].t, l1 = dist(h, k) * long, l2 = dist(k, e) * long, v = [target[1] - a[1], target[2] - a[2]], far = Math.hypot(...v) || 1, L = clamp(far, Math.abs(l1 - l2) + 4, l1 + l2 - 0.4), n = v.map((q) => q / far), x = (l1 * l1 - l2 * l2 + L * L) / (2 * L), y = Math.sqrt(Math.max(0, l1 * l1 - x * x)), knee = [0, a[1] + n[0] * x + n[1] * y * bend, a[2] + n[1] * x - n[0] * y * bend], end = [0, a[1] + n[0] * L, a[2] + n[1] * L];
    return M[upper] = hang(sized(spin(angle(a, knee) - angle(h, k)), [1, long, long]), h, [a[0], a[1], a[2]]), M[lower] = hang(sized(spin(angle(knee, end) - angle(k, e)), [1, long, long]), k, [mix(a[0] + k[0] - h[0], k[0] + shift, 0.6), knee[1], knee[2]]), { far, most: l1 + l2, end };
  }
  let bulk = [["pelvis", [0, 100, -96], 56], ["back", [0, 98, -45], 62], ["ribs", [0, 92, 0], 60], ["chest", [0, 84, 40], 46], ["head", [0, 122, 104], 37]];
  for (let s of ["L", "R"]) for (let [n, r] of [["shin", 14], ["foot", 9], ["htoe", 7], ["hand", 8], ["ftoe", 7], ["ear2", 5], ["thigh", 24]]) bulk.push([n + s, J[n + s].t, r], [n + s, J[n + s].h, n === "thigh" ? 24 : r]);
  let held;
  return function(a, t, frames) {
    let { action, frame = 1 } = a, release2 = a.release, fade = release2 ? smooth(0, 12, release2.tick) : 1, when = (name, n = 21) => action === name ? fade * smooth(0, n, frame) : release2?.name === name ? (1 - fade) * smooth(0, n, release2.frame) : 0, fall = (i, j) => action === "flop" ? fade * smooth(i, j, frame) : release2?.name === "flop" ? (1 - fade) * smooth(i, j, release2.frame) : 0, up = when("look", 26), flat = when("freeze", 8), loaf = when("loaf", 34), quiet = when("rest", 30), prone = fall(0, 15), drop = fall(11, 19), flop = fall(12, 19), kick = fall(17, 30), yawn = action === "yawn" ? sin(PI * smooth(1, 66, frame)) : release2?.name === "yawn" ? (1 - fade) * sin(PI * smooth(1, 66, release2.frame)) : 0, joy = action === "joy" ? sin(PI * clamp((frame - 6) / 29)) : 0, hop = action === "hop" && a.feet ? a.feet : null, u = a.phase ?? 0, gait2 = a.gait, slow = gait2 === "slow", fast = gait2 === "gallop", wanted = Math.max(clamp(a.settle ?? (action === "sit" || action === "rest" ? 1 : 0)), hop ? 0 : smooth(0, 13, frame) * (action === "joy" ? 1 - joy : 1)), gone = (t - (held?.t ?? -9)) * 60, step = 0.12 * gone, settle = gone >= 0 && gone < 30 ? clamp(wanted, held.settle - step, held.settle + step) : wanted;
    held = { t, settle };
    let alert = clamp(1 - 0.75 * quiet - (action === "rest" ? 0.25 : 0)), P = postures.stand, seat = blend(postures.sit, postures.tall, 0.8 * alert);
    if (hop) {
      let { stretch = 0, ball = 0 } = a, k = fast ? 1 : clamp(stretch * 1.15), crouch = blend(postures.stand, postures.sit, slow ? 0.46 : 0.2);
      if (P = blend(crouch, seat, settle), slow) {
        let swing = sin(PI * smooth(0.62, 1.02, u)) ** 1.3, shut = smooth(0.76, 1, u);
        P = blend(P, [104, -93, -2, 112, 14, 0, 4, 1, 6], stretch * (1 - settle * 0.3)), P[1] -= 6 * stretch, P[4] += 27 * stretch, P[0] += 33 * swing, P[1] += 40 * swing, P[2] -= 24 * swing, P[3] += 5 * swing, P[4] -= 18 * swing, P[5] -= 6 * swing, P[8] += 34 * swing, P = blend(P, postures.sit, 0.62 * shut);
      } else {
        P = blend(P, [108, -95, -2, 113, 18, 2, 6, 2, 16], k), P[1] -= (fast ? 22 : 20) * stretch, P[4] += (fast ? 36 : 32) * stretch, P[2] += (fast ? 7 : 4) * stretch;
        let kicked = sin(PI * smooth(0.3, 0.78, u));
        P[0] += (fast ? 20 : 14) * ball + 10 * kicked, P[1] += (fast ? 15 : 30) * ball, P[2] += 15 * ball - 15 * kicked, P[3] += 4 * ball, P[4] -= 9 * ball, P[5] -= 15 * ball, P[6] -= 4 * ball, P[8] += 6 * ball + 34 * kicked + 12 * stretch;
      }
      if (Math.abs(a.grade ?? 0) > 9e-3) {
        let s = Math.sign(a.grade), q = sin(PI * clamp(u * 1.05));
        P[2] += s * 20 * q, P[5] += (s > 0 ? 17 : -9) * q, P[6] += (s > 0 ? 12 : -5) * q, P[3] += (s > 0 ? 14 : -1) * q, P[0] -= s * 2 * q;
      }
    } else P = blend(blend(postures.stand, postures.sit, 0.3), seat, settle);
    if (action === "thump") {
      let q = sin(PI * smooth(1, 12, frame));
      P[0] += 9 * q, P[2] -= 9 * q, P[7] += 3 * q;
    }
    P = blend(P, postures.loaf, loaf), P = blend(P, postures.low, flat), P = blend(P, postures.up, smooth(0, 1, up)), P = blend(P, postures.reach, yawn), P = blend(P, postures.side, prone);
    let pear = Math.max(up, 0.95 * settle * (1 - loaf) * (1 - 0.5 * quiet) * (1 - prone)), long = 1 + 0.5 * pear, breath = sin(t * 3.1 + 0.35 * cos(t * 0.85)), [hy, hz, hp, cy, cz, cp, np, dp, tp] = P;
    hz += rump, cz += front, cy += 0.9 * breath * (1 - flop), hy += 0.35 * breath * (1 - flop);
    let mark = {};
    for (let s of [-1, 1]) for (let fore of [!0, !1]) {
      let key = (s < 0 ? "L" : "R") + (fore ? "F" : "H"), f = frames[key], lift = f.pitch ?? 0, place = hop?.[key], pitch = (place?.pitch ?? 0) / rad, yaw = (place?.yaw ?? 0) / rad, w = fore ? 18 : 48, d = fore ? 48 : -58, tip = fore ? 32 : 50, p = place ? [...place.p] : [s * w, 0, d];
      place ? p[1] += f.seat ?? 0 : (p[1] += f.seat ?? 0, action === "thump" && key === "RH" && (p[1] += sin(PI * smooth(1, 12, frame)) * 44));
      let c = spin(pitch, yaw), nose = turned(c, [0, 0, tip + (fore ? -12 : 0)]), out = turned(c, [s * (fore ? 8 : -13), 0, 0]);
      mark[key] = { at: p.map((v, i) => (v + nose[i] + out[i]) / size), pitch, yaw, s, fore, rise: lift };
    }
    for (let m of Object.values(mark))
      m.at[2] += m.fore ? -17 * loaf - 6 * quiet + 34 * yawn + 12 * prone : 13 * loaf - 6 * yawn, m.at[2] += m.fore ? front : rump, m.free = m.fore ? up : 0;
    let hind = (mark.LH.at[2] + mark.RH.at[2]) / 2, hands = (mark.LF.at[2] + mark.RF.at[2]) / 2;
    if (hop) {
      let above = (v, w, k) => v + Math.log1p(Math.exp((w - v) / k)) * k, within = (v, a3, b, k) => -above(-above(v, a3, k), -b, k);
      hz = within(hz, hind - 124, hind + 92, 18), cz = within(cz, hands - 150, hands - 46, 18);
      let high = (k) => Math.max(0, (mark["L" + k].at[1] + mark["R" + k].at[1]) / 2), soft = (v, w) => v + Math.log1p(Math.exp((w - v) / 7)) * 7;
      cy = soft(cy, high("F") * 0.4 + 66), hy = soft(hy, high("H") + 46);
      let room = cz - hz;
      room > 160 && (hz += (room - 160) * 0.5, cz -= (room - 160) * 0.5), room < 88 && (hz -= (88 - room) * 0.5, cz += (88 - room) * 0.5);
    }
    let M = {}, lead = (a.lead ?? 0) / rad, sway = hop ? 0.16 * lead : 0, root = hang(spin(hp, -0.1 * lead), [0, hip[1], hip[2]], [0, hy, hz]);
    M.pelvis = root;
    let A = at(root, back0), chestTurn = spin(cp, sway);
    M.chest = hang(chestTurn, chest0, [0, cy, cz]);
    let a2 = A.slice(1), b2 = [cy, cz], gap2 = Math.hypot(b2[0] - a2[0], b2[1] - a2[1]), whole = mix(run0, gap2, gap2 > run0 ? 0.8 : 0.25), rot = (v, d) => {
      let c = cos(d * rad), s = sin(d * rad);
      return [v[0] * c + v[1] * s, v[1] * c - v[0] * s];
    }, ta = rot(ta0, hp).map((v) => v * whole / run0), tb = rot(tb0, cp).map((v) => v * whole / run0);
    M.lumbar = hang(spin(mix(hp, slope(a2, b2, ta, tb, 0.18) - slope(A0, B0, ta0, tb0, 0.18), 0.6), -0.04 * lead), back0, A);
    for (let { n, u: k, off, turn: turn2 } of mids) {
      let c = curve(a2, b2, ta, tb, k), d = slope(a2, b2, ta, tb, k) - turn2, o = rot(off, d);
      M[n] = hang(spin(d, mix(-0.04 * lead, sway, k)), J[n].h, [0, c[0] + o[0], c[1] + o[1]]);
    }
    let look = clamp((a.soundYaw ?? 0) / rad * 0.35, -26, 26) * (1 - flop) + (hop ? 0.18 * lead : 7 * sin(t * 0.41) * sin(t * 0.23) * alert), nod = a.watch ? 16 * up : 0, chin = 10 * (a.chin ?? 0), n1 = mix(cp, np, 0.55) + 0.4 * nod, n2 = np + 0.7 * nod + chin * 0.6;
    M.neck1 = hang(spin(n1, sway + look * 0.25), J.neck1.h, at(M.chest, J.neck1.h)), M.neck2 = hang(spin(n2, sway + look * 0.55), J.neck2.h, at(M.neck1, J.neck2.h));
    let tilt = dp + nod + chin + 26 * yawn + 1.6 * sin(t * 2.21) * (hop ? 0.3 : 1), wob = 2.4 * sin(t * 0.88) * (hop ? 0.3 : 1);
    M.head = hang(spin(tilt + (mood.nod ?? 0), sway + look, wob - (mood.lean ?? 0)), J.head.h, at(M.neck2, J.head.h)), M.tail = into(M.pelvis, hang(spin(tp), J.tail.h, J.tail.h));
    for (let s of [-1, 1]) {
      let k = s < 0 ? "R" : "L", listen = sin(1.87 * t + s * 2.8), aim = clamp((a.soundYaw ?? 0) / rad * 0.5, -28, 28), run = hop ? 0.45 * (a.ears ?? 0) + (fast ? 0.38 : 0.1) : 0, droop = (s < 0 ? mood.right : mood.left) ?? 0, low = 1 - droop, fly = droop * (hop ? 17 * smooth(0.32, 0.72, a.phase ?? 0) * smooth(1, 0.8, a.phase ?? 0) : 0), back = low * mix(6 + 5 * listen + 12 * quiet + 15 * loaf - 7 * up + 34 * run, 86, Math.max(flat, 0.9 * drop, mood.flat ?? 0)) - droop * clamp(0.6 * (tilt + (mood.nod ?? 0)), -34, 34), fan = mix(13 + 3 * listen + 13 * quiet + 18 * loaf - 3 * up, 5, Math.max(flat, drop, 0.7 * run)), e = spin(back, low * (aim + s * (5 + 3 * listen + 10 * quiet + 48 * (mood.turn ?? 0))), s * (low * fan - fly)), fold = spin(low * (5 * run + 3 * listen + 3), 0, -0.8 * s * fly);
      M["ear1" + k] = into(M.head, hang(e, J["ear1" + k].h, J["ear1" + k].h)), M["ear2" + k] = into(M["ear1" + k], hang(fold, J["ear2" + k].h, J["ear2" + k].h));
    }
    let sunk = 40, folds = {};
    for (let [key, m] of Object.entries(mark)) {
      let S = m.s < 0 ? "R" : "L", n = (b) => b + S;
      if (m.fore) {
        let toe = J[n("ftoe")].t, wrist = J[n("hand")].h, sole = dist(wrist, toe), pitch = m.pitch, tip = m.at, loose = Math.max(m.free, flop), off = spin(pitch, m.yaw), rel = turned(off, [wrist[0] - toe[0], wrist[1] - 0, wrist[2] - toe[2]]), goal = tip.map((v, i) => v + rel[i]), paw = pitch;
        if (loose) {
          let top2 = at(M.chest, J[n("arm")].h.map((v, i) => i === 2 ? v - sunk * m.free : v)), span2 = long * (dist(J[n("arm")].h, J[n("fore")].h) + dist(J[n("fore")].h, J[n("fore")].t)), h = flop > m.free ? at(M.chest, [m.s > 0 ? wrist[0] : -8, 46 + 6 * m.s, 98]) : [m.s * 11, top2[1] - span2 * 0.97, top2[2] + 27];
          goal = goal.map((v, i) => mix(v, h[i], loose)), paw = mix(pitch, flop > m.free ? cp - 40 : -46, loose);
        }
        let shoulder = at(M.chest, J[n("arm")].h), want = clamp((goal[2] - shoulder[2] + 10) * 0.42, -22, 34) * (1 - 0.6 * loose);
        M[n("scap")] = into(M.chest, hang(spin(want), J[n("scap")].h, J[n("scap")].h.map((v, i) => i === 2 ? v + clamp(want * 0.32, -6, 11) - sunk * m.free : i === 1 ? v - 19 * m.free : v)));
        let top = at(M[n("scap")], J[n("arm")].h), gap22 = Math.hypot(goal[1] - top[1], goal[2] - top[2]), span = long * (dist(J[n("arm")].h, J[n("fore")].h) + dist(J[n("fore")].h, J[n("fore")].t)), slide = Math.max(0, gap22 - span * 0.95);
        if (slide) {
          let f = M[n("scap")].p;
          f[1] += (goal[1] - top[1]) / gap22 * slide, f[2] += (goal[2] - top[2]) / gap22 * slide;
        }
        hop && (goal[1] = Math.min(goal[1], Math.max(wrist[1] + tip[1] * 0.3, top[1] - 26)));
        let reach = limb(M, n("scap"), n("arm"), n("fore"), goal, -1, goal[0] - wrist[0], long);
        M[n("hand")] = hang(spin(paw, m.yaw), wrist, [goal[0], Math.max(goal[1], reach.end[1]), reach.end[2]]);
        let j = J[n("ftoe")].h;
        M[n("ftoe")] = hang(spin(mix(paw * 0.55, -60, m.free), m.yaw), j, at(M[n("hand")], j)), folds[key] = reach.far / reach.most;
      } else {
        let toe = J[n("htoe")].t, ball = J[n("htoe")].h, hock = J[n("foot")].h, H = at(M.pelvis, J[n("thigh")].h), most = dist(J[n("thigh")].h, J[n("shin")].h) + dist(J[n("shin")].h, J[n("shin")].t), { yaw, at: tip } = m, pitch = m.pitch, goal, place = (d) => {
          let r = spin(d, yaw), b = [tip[0], tip[1] + ball[1], tip[2] + (ball[2] - toe[2])], v = turned(r, [hock[0] - ball[0], hock[1] - ball[1], hock[2] - ball[2]]);
          return b.map((q, i) => q + v[i]);
        };
        goal = place(pitch);
        for (let i = 0; i < 12 && pitch < -6 && goal[1] > H[1] - 52; i++) goal = place(pitch += 6);
        let far = () => Math.hypot(goal[1] - H[1], goal[2] - H[2]) / most;
        pitch -= 52 * smooth(0.7, 1.05, far()), goal = place(pitch);
        for (let i = 0; i < 14 && far() > 0.965 && pitch > -96; i++) goal = place(pitch -= 5);
        if (kick) {
          let h = at(M.pelvis, [m.s > 0 ? hock[0] : -10, 58 + 5 * m.s, -192 - 14 * (m.s > 0 ? 1 : 0)]);
          goal = goal.map((v, i) => mix(v, h[i], kick)), pitch = mix(pitch, -172, kick);
        }
        let reach = limb(M, "pelvis", n("thigh"), n("shin"), goal, 1, goal[0] - hock[0]);
        M[n("foot")] = hang(spin(pitch, yaw), hock, [goal[0], reach.end[1], reach.end[2]]), M[n("htoe")] = hang(spin(kick ? pitch : pitch * 0.7 * smooth(2, 24, tip[1]), yaw), ball, at(M[n("foot")], ball));
        let th = angle(at(M[n("thigh")], J[n("thigh")].h), at(M[n("thigh")], J[n("thigh")].t)) - fold0 - hp, sh = angle(at(M[n("shin")], J[n("shin")].h), at(M[n("shin")], J[n("shin")].t)) - knee0;
        folds[key] = { thigh: th, shin: (sh - (th + hp) + 540) % 360 - 180 };
      }
    }
    if (pear > 1e-3) {
      let girth = (n, x, y, q, k = pear) => {
        let f = M[n];
        M[n] = hang(sized(f, [mix(1, x, k), mix(1, y, k), 1]), q, at(f, q));
      };
      for (let [n, x, y] of [["chest", 0.8, 0.7], ["ribs", 0.95, 1]]) girth(n, x, y, J[n].h);
      for (let [n, x, y] of [["ribs", 1.06, 1.06], ["back", 1.16, 1.12], ["lumbar", 1.14, 1.1], ["pelvis", 1.04, 1.04]]) girth(n, x, y, J[n].h, up);
      for (let k of ["L", "R"])
        girth("scap" + k, 0.7, 0.66, J.chest.h), girth("arm" + k, 0.8, 0.9, J["arm" + k].h), girth("fore" + k, 0.9, 1, J["fore" + k].h), girth("thigh" + k, 0.94, 1, J["thigh" + k].h, up);
    }
    if (joy || flop) {
      let turn2 = spin(-8 * joy, 42 * joy, 24 * joy + 82 * flop), mid = [0, mix(95, 62, flop), -40], lift = hang(turn2, mid, [mid[0], mid[1] + 165 * joy, mid[2]]);
      for (let n of Object.keys(M)) M[n] = into(lift, M[n]);
    }
    if (flop || kick || prone) {
      let low = 1 / 0;
      for (let [n, q, r] of bulk) low = Math.min(low, at(M[n], q)[1] - r);
      let w = Math.max(smooth(0, 0.2, flop), low < 0 ? 1 : 0);
      for (let f of Object.values(M)) f.p[1] -= low * w;
    }
    if (a.slope) for (let f of Object.values(M)) for (let v of [f.p, f.x, f.y, f.z]) v[1] += a.slope * (v[0] * cos(a.yaw) + v[2] * sin(a.yaw));
    return { joints: M, folds, flop, joy, up, yawn, marks: mark };
  };
}

// src/game/trial/gait.js
var ported = new URLSearchParams(globalThis.location?.search).get("gait") === "ported", rabbit = [
  [0, 1.3, 0.74, 0.44, 0.6, 18, 20, 4, 10, 0.04],
  [0.35, 1.7, 0.62, 0.46, 0.6, 24, 28, 6, 16, 0.06],
  [0.7, 2.2, 0.34, 0.5, 0.62, 35, 45, 12, 20, 0.1],
  [1.8, 2.8, 0.26, 0.46, 0.58, 45, 55, 16, 24, 0.13],
  [3.2, 3.4, 0.2, 0.44, 0.54, 55, 60, 18, 26, 0.17],
  [6.5, 4, 0.16, 0.42, 0.52, 60, 65, 20, 28, 0.2]
];
function gait(rows, speed) {
  let i = 0;
  for (; i + 2 < rows.length && speed > rows[i + 1][0]; ) i++;
  let a = rows[i], b = rows[i + 1], t = smooth(a[0], b[0], speed), [, hz, duty, left, right, fore, hind, ribs, hips, flex] = a.map((v, j) => mix(v, b[j], t));
  return { hz, duty, left, right, fore, hind, ribs, hips, flex };
}
function rabbitStep(h, pose) {
  let { duration, from, to, contacts } = h, u = pose.phase, fast = h.gait === "gallop", slow = h.gait === "slow", speed = 60 * Math.hypot(to.x - from.x, to.z - from.z) / duration, g = gait(rabbit, speed), turn2 = Math.atan2(sin(to.yaw - from.yaw), cos(to.yaw - from.yaw)), curve = sin(PI * u) ** 2, flex = g.flex * curve * cos(2 * PI * (u - g.left));
  if (pose.back = { flex, ribs: g.ribs * curve, hips: g.hips * curve }, h.gait === "jump" || Math.abs(pose.grade) > 9e-3) return;
  let print = (p, x, z) => [
    1e3 * (p.x - pose.x) + x * cos(p.yaw) + z * sin(p.yaw),
    1e3 * (p.z - pose.z) + z * cos(p.yaw) - x * sin(p.yaw)
  ];
  for (let [key, foot] of Object.entries(pose.feet)) {
    let fore = key[1] === "F", s = key[0] === "L" ? -1 : 1, strike = s < 0 ? g.left : g.right;
    if (fast) {
      let touch = fore ? contacts[s < 0 ? 0 : 1] / duration : 1, swing2 = u <= touch ? u / touch : (u - touch) / (1 - touch), lift2 = sin(PI * swing2) ** 2, pitch2 = foot.pitch - (fore ? 0.24 : 0.17) * lift2, tip = fore ? 32 : 50;
      foot.p[1] += tip * (sin(foot.pitch) - sin(pitch2)) + lift2 * (fore ? g.fore - 32 : g.hind - 42) * 0.43, foot.p[2] += tip * (cos(foot.pitch) - cos(pitch2)) + lift2 * (fore ? 9 : -5), foot.pitch = pitch2;
      continue;
    }
    let bridge = fore && !slow && s < 0, release2 = slow ? Math.max(h.swing ?? 0.61, clamp(g.duty, 0.56, 0.71)) : clamp(g.duty, 0.31, 0.36), catchAt = slow ? release2 : clamp(g.right + g.duty * 0.52, 0.71, 0.77), start = fore ? s < 0 ? 0 : slow ? strike * 0.39 : 0.05 : release2, end = fore ? slow && s < 0 ? release2 * 0.66 : catchAt : 1, first = bridge && u <= catchAt, raw = bridge ? first ? smooth(0, release2, u) : smooth(catchAt, 1, u) : smooth(start, end, u), swing = raw < 2e-3 ? 0 : raw > 0.998 ? 1 : raw, t = bridge ? first ? 0.55 * swing : 0.55 + 0.45 * swing : swing, lift = sin(PI * swing), w = s * (fore ? 18 : 48), z = fore ? 48 : -58, a = print(from, w, z), b = print(to, w, z), xw = mix(a[0], b[0], t), zw = mix(a[1], b[1], t), pitch = -(fore ? 0.2 : slow ? 0.58 : 0.85) * lift;
    foot.p = [
      xw * cos(pose.yaw) - zw * sin(pose.yaw) + s * (fore ? 0 : 8) * lift,
      (fore ? g.fore : g.hind) * lift - (fore ? 32 : 50) * sin(pitch),
      xw * sin(pose.yaw) + zw * cos(pose.yaw) + (fore ? bridge ? -5 : -14 : 19) * lift
    ], foot.pitch = pitch, foot.yaw = from.yaw + turn2 * t - pose.yaw;
  }
}

// src/game/rails.js
var climbing = [[0, 0.076, 0.028, 0.33], [0.145, 0.064, 0.06, 0.355], [-0.092, 0.054, 0.042, 0.275]], release = climbing.concat([[-0.185, 0.087, -0.065, 0.215], [-0.252, 0.09, -0.069, 0.205]]), stations = [[0, 0.076, 0.028, 0.33], [0.174, 0.084, 0.06, 0.355], [-0.135, 0.079, 0.042, 0.275]], extended = stations.concat([[0.242, 0.083, 0.105, 0.26], [-0.237, 0.091, -0.058, 0.22]]);

// src/game/clearance.js
var body = [[0.19, 0.246, 0.092], [0.045, 0.215, 0.102], [-0.108, 0.206, 0.098]], tucked = [body[0], body[1], [-0.068, 0.184, 0.069], [-0.105, 0.183, 0.073], [-0.139, 0.185, 0.065]];

// src/game/dandan/path.js
var gap = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), turn = (a, b) => Math.atan2(sin(b - a), cos(b - a));

// src/game/dandan/gait.js
var stride = 0.376, slowStride = 0.192, topSpeed = 4, limit = (dy) => dy > 9e-3 ? 2.65 * 1.1 : dy < -9e-3 ? 2.36 * 1.1 : topSpeed, restFoot = (fore) => fore ? [18, 48] : [48, -58], offset = (p, x, z) => [p.x * 1e3 + x * cos(p.yaw) + z * sin(p.yaw), p.z * 1e3 + z * cos(p.yaw) - x * sin(p.yaw)], wave = (a, b, t) => sin(PI * smooth(a, b, t)), period = (speed) => Math.round(60 / clamp(3.5 + (speed - 10 / 3) * 0.46, 3, 4.5));
function flight(a, b, angle2, land) {
  let points = [{ ...a, d: 0 }], run = gap(a, b), dy = b.y - a.y, step = Math.abs(dy) > 9e-3, up = dy > 0;
  for (let i = 1; i <= 80; i++) {
    let t = i / 80, v = up ? t : 1 - t, lift = Math.abs(dy) > 0.3 ? 0.24 * clamp(v / 0.125) + 0.76 * clamp(v / 0.665) : !up && run > 0.67 ? clamp(v / 0.19) : 1 - (1 - v) ** (up ? 12 : 42), jump = step ? 9e-3 * sin(PI * v) : 0.033 * wave(0.09, land, t), bow = -angle2 * t * (1 - t) * 0.41, p = {
      x: mix(a.x, b.x, t) + bow * (b.z - a.z),
      y: a.y + dy * (step ? up ? lift : 1 - lift : t) + jump,
      z: mix(a.z, b.z, t) - bow * (b.x - a.x)
    }, prev = points.at(-1), d = Math.hypot(gap(prev, p), prev.y - p.y);
    d > 1e-9 && points.push({ ...p, d: prev.d + d });
  }
  return points;
}
function travelAt(points, u) {
  let d = u * points.at(-1).d, i = 1;
  for (; points[i].d < d; ) i++;
  let a = points[i - 1], b = points[i], t = (d - a.d) / (b.d - a.d);
  return { x: mix(a.x, b.x, t), y: mix(a.y, b.y, t), z: mix(a.z, b.z, t) };
}
function gallopFoot(h, u, fore, side) {
  let step = Math.abs(h.to.y - h.from.y) > 9e-3, plant = h.contacts[side < 0 ? 0 : 1] / h.duration, carry = wave(0.12, 0.98, u), sweep2 = wave(0.34, 0.94, u), reach = smooth(0.04, 0.44, u) * smooth(plant + 0.14, 0.44, u), fold = wave(plant - 0.08, 1, u), push = smooth(0, 0.33, u) * smooth(0.86, 0.36, u), pitch = fore ? -0.38 * wave(0.04, plant, u) : -0.98 * carry, tuck = h.to.y - h.from.y > 0.09 ? wave(-0.03, plant, u) * smooth(0, 0.105, u) : 0, y = fore ? 74 * tuck + 32 * wave(0, plant, u) + 21 * wave(plant, 1, u) : 37 * carry + 12 * sweep2 + 9 * wave(0, 0.26, u), z = fore ? 80 + (step ? 38 : 79) * reach - 57 * tuck - 69 * fold : -8 - (step ? 76 : 141) * push + 46 * wave(0.58, 1, u), tip = fore ? 32 : 50;
  return { p: [side * (fore ? 18 : 48 + 15 * sweep2), y - tip * sin(pitch), z - tip * cos(pitch)], pitch, yaw: 0 };
}
function stepPose(h, u) {
  let { from: a, to: b, gait: gait2 } = h, slow = gait2 === "slow", jump = gait2 === "jump", launch = gait2 === "launch", fast = gait2 === "gallop", angle2 = turn(a.yaw, b.yaw), yaw = a.yaw + angle2 * (u - 0.09 * sin(2 * PI * u) / (2 * PI)), lead = clamp(angle2, -1.5, 1.5) * sin(PI * u), off = slow ? h.swing ?? 0.61 : 0.32, s = slow ? u - 0.09 * sin(PI * u) : u, { x, y, z } = h.arc ? travelAt(h.arc, s) : { x: mix(a.x, b.x, s), y: mix(a.y, b.y, s), z: mix(a.z, b.z, s) }, reach = slow ? off : 0.4, amount = jump ? 0.32 : clamp(gap(a, b) / (slow ? slowStride : stride)), stretch = amount * smooth(0, reach, u) * smooth(slow ? 1 : 0.74, reach, u), ball = clamp(1.09 * amount) * wave(slow ? off : 0.57, 1, u), drive = slow ? 0 : amount * wave(0, 0.37, u), feet = {};
  for (let side of [-1, 1]) for (let fore of [!0, !1]) {
    let key = (side < 0 ? "L" : "R") + (fore ? "F" : "H");
    if (fast) {
      feet[key] = gallopFoot(h, u, fore, side);
      continue;
    }
    let [w, d] = restFoot(fore), bridge = !slow && !jump && fore && side < 0, begin = fore ? side < 0 ? 0 : slow ? off * 0.41 : 0.05 : off, end = fore ? slow ? off * (side < 0 ? 0.68 : 1) : 0.745 : 1, swing = bridge ? 0.55 * smooth(0, 0.32, u) + 0.45 * smooth(0.745, 1, u) : smooth(begin, end, u), t = bridge && Math.abs(swing - 0.55) < 1e-3 ? 0.55 : swing < 1e-3 ? 0 : swing > 0.999 ? 1 : swing, cycle = bridge ? t < 0.55 ? t / 0.55 : (t - 0.55) / 0.45 : t, lift = sin(PI * cycle), start = offset(a, w * side, d), finish = offset(b, w * side, d), dx = mix(start[0], finish[0], t) - x * 1e3, dz = mix(start[1], finish[1], t) - z * 1e3, lateral = dx * cos(yaw) - dz * sin(yaw), forward = dx * sin(yaw) + dz * cos(yaw), pitch = fore || jump ? 0 : -(slow ? 0.82 : 0.92) * lift, width = jump ? side * w : lateral + side * (fore ? 0 : (slow ? 6 : 9) * lift), height = lift * (fore ? slow ? 21 : 31 : 42), length = jump ? d + (fore ? 20 : -18) * lift : forward + (fore ? bridge ? -6 : -17 : 24) * lift;
    feet[key] = { p: [width, height - (slow ? 27 : 42) * sin(pitch), length], pitch, yaw: jump ? 0 : a.yaw + t * angle2 - yaw };
  }
  let pose = {
    x,
    y,
    z,
    yaw,
    phase: u,
    grade: b.y - a.y,
    gait: gait2,
    feet,
    stretch,
    ball,
    drive,
    lead,
    ears: (launch || fast ? 0.85 : jump ? 0.28 : 0.2) * wave(0, off + 0.28, u)
  };
  return ported && rabbitStep(h, pose), pose;
}
function stridePlan(from, to, speed, running = !1, previous = 0) {
  let requested = gap(from, to), fast = running && speed > 1.3 && requested > stride;
  !fast && requested > stride && (to = { ...to, x: mix(from.x, to.x, stride / requested), z: mix(from.z, to.z, stride / requested) });
  let d = gap(from, to), dy = to.y - from.y, step = Math.abs(dy) > 9e-3, angle2 = turn(from.yaw, to.yaw), gait2 = fast ? "gallop" : step ? "jump" : d <= slowStride && speed < 0.65 && Math.abs(angle2) < 0.9 ? "slow" : running ? "run" : "launch", base = fast ? step ? 14 : previous - speed > 1.1 ? 16 : period(speed) : gait2 === "slow" ? Math.max(32, Math.round(60 * d / 0.32)) : speed >= 1.3 ? 16 : speed > 1 ? 18 : 20, mean = Math.min(speed, previous + 1.3), duration = Math.max(base, Math.ceil(60 * Math.hypot(d, dy) / mean - 1e-8)), bend = fast ? clamp(angle2, -0.8, 0.8) : 0, arc = step || fast ? flight(from, to, bend, (duration - 6) / duration) : null;
  arc && (duration = Math.max(duration, Math.ceil(60 * arc.at(-1).d / limit(dy))));
  let yaw = from.yaw + clamp(angle2, -duration * 0.095, duration * 0.095);
  return {
    from,
    to: { ...to, yaw },
    gait: gait2,
    tick: 0,
    duration,
    arc,
    swing: 1 - Math.min(0.45, 10 / duration),
    contacts: fast ? [duration - 6, duration - 5, duration] : [duration]
  };
}
export {
  at,
  rabbitBody,
  size,
  stepPose,
  stridePlan
};
