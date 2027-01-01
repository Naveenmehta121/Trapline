/* TrapLine coach, front view: a flat, outline-free portrait with a full set of expressions. No dependencies.
   const coach = createCoach(document.querySelector('#here')).start();
   coach.show('brilliant'); coach.talk(true); coach.show('ready');            */
const NS = 'http://www.w3.org/2000/svg';
const { sin, cos, PI, max, min, abs, hypot, floor, ceil } = Math;
const lerp = (a, b, t) => a + (b - a) * t, clamp = (v, a = 0, b = 1) => max(a, min(b, v));
const smooth = (t) => { t = clamp(t); return t * t * (3 - 2 * t); };
const n1 = (n) => (Math.round(n * 10) / 10).toString();
const pt = (x, y) => `${n1(x)} ${n1(y)}`;
export const VIEW = '40 60 920 920';
export const LOOP = 6;

/* ---------- the resting face; every expression only lists what it changes ---------- */
const REST = {
  roll: 2, hx: 0, hy: 0, tx: 0, ty: 0, shrug: 0,
  bN: 0, bF: 0, aN: 0, aF: 0, fur: 0,                 // brows: raise near/far, angle (+ stern, - worried), furrow
  oN: 0.86, oF: 0.86, low: 0.8, happy: 0, gx: 0, gy: 0, pupil: 1, // eyes: lids near/far, lower lid, smiling arc, gaze
  smile: 0.95, open: 0, w: 1, skew: 0, teeth: 1, grit: 0, lift: 0, blush: 0.3,
  nx: 880, ny: 1200, nr: -90, ns: 1.3, fx: 120, fy: 1200, fr: -90, fs: 1.3, touch: 0, // near and far hand
  spark: 0, sweat: 0, confetti: 0, crown: 0, book: 0, clock: 0, pawn: 0,
};
export const EXPRESSIONS = {
  // good moves
  brilliant: { group: 'good', label: 'Brilliant', mark: '!!', p: { roll: -2, hy: -8, ty: -5, bN: 30, bF: 28, aN: -3, oN: 1.75, oF: 1.7, low: 1.25, pupil: 1.12, smile: 1, open: 0.85, w: 0.96, spark: 1, blush: 0.6 } },
  great:     { group: 'good', label: 'Great', mark: '!', p: { roll: 5, bN: 14, bF: 12, oN: 1.15, oF: 1.12, low: 0.7, smile: 1, open: 0.55, w: 1.08, blush: 0.55, nx: 836, ny: 800, nr: -96 }, near: 'fist' },
  best:      { group: 'good', label: 'Best', mark: 'star', p: { roll: 7, bN: -6, bF: 16, aN: 2, oN: 0, oF: 1.1, happy: 0.9, low: 0.8, smile: 1, open: 0.3, w: 1.04, skew: 6, blush: 0.5, nx: 770, ny: 850, nr: -10 }, near: 'thumb' },
  excellent: { group: 'good', label: 'Excellent', mark: 'tick2', p: { roll: 0, hy: -2, bN: 12, bF: 12, aN: -2, oN: 0, oF: 0, happy: 1, smile: 1, open: 0.34, w: 1.02, blush: 0.6 } },
  good:      { group: 'good', label: 'Good', mark: 'tick', p: { roll: 0, hy: 4, ty: 3, bN: 11, bF: 11, oN: 0.9, oF: 0.9, low: 0.5, smile: 1.05, open: 0.17, w: 1, blush: 0.5 } },
  book:      { group: 'good', label: 'Book', mark: 'book', p: { roll: 3, hy: 8, ty: 10, bN: 9, bF: 8, oN: 0.72, oF: 0.72, gx: 0.1, gy: 1, smile: 0.45, book: 1, nx: 704, ny: 950, nr: -118, ns: 1.12 }, near: 'fist' },
  solved:    { group: 'good', label: 'Puzzle solved', mark: 'piece', p: { roll: -5, hy: -10, ty: -12, bN: 13, bF: 2, aN: 0, aF: 5, oN: 0.72, oF: 0.6, low: 0.75, gx: 0.45, gy: 0.2, smile: 1, open: 0.15, w: 0.92, skew: 18, blush: 0.45, spark: 0.55, tx: 4 } },
  recall:    { group: 'good', label: 'Perfect recall', mark: 'brain', p: { roll: 8, bN: 13, bF: 13, oN: 1.1, oF: 1.05, low: 0.75, smile: 1, open: 0.12, blush: 0.45, nx: 862, ny: 596, nr: -128, ns: 1.15, touch: 1, tx: 3 }, near: 'point' },
  // bad moves
  inaccuracy: { group: 'bad', label: 'Inaccuracy', mark: '?!', p: { roll: 7, tx: -6, bN: 30, bF: -10, aN: -2, aF: 7, oN: 1.12, oF: 0.72, gx: -0.75, gy: 0.1, smile: -0.12, skew: 20, w: 0.74, lift: 0.5, blush: 0.12, nx: 756, ny: 890, nr: -52 }, near: 'stop' },
  mistake:   { group: 'bad', label: 'Mistake', mark: '?', p: { roll: -3, hx: 6, bN: 2, bF: 10, aN: -13, aF: -13, fur: 4, oN: 0.05, oF: 0.8, low: 0.6, happy: 0.2, gx: -0.35, smile: -0.3, open: 0.46, w: 1.06, grit: 1, shrug: 10, blush: 0.2, tx: -4 } },
  miss:      { group: 'bad', label: 'Missed chance', mark: 'miss', p: { roll: 7, bN: 10, bF: 10, aN: -11, aF: -10, oN: 0.98, oF: 0.95, gx: -0.2, gy: -0.85, smile: -0.35, w: 0.72, skew: 4, nx: 830, ny: 850, nr: -62, blush: 0.15, tx: -3 }, near: 'fist' },
  blunder:   { group: 'bad', label: 'Blunder', mark: '??', p: { roll: 0, hy: 4, bN: 30, bF: 28, aN: -13, aF: -12, oN: 1.85, oF: 1.75, low: 1.3, pupil: 0.62, smile: -0.35, open: 0.9, w: 0.5, teeth: 0.25, sweat: 1, shrug: 12, blush: 0.1, nx: 704, ny: 846, nr: -103, ns: 1.26, fx: 296, fy: 846, fr: -103, fs: 1.26, touch: 1 }, near: 'cheek', far: 'cheek' },
  again:     { group: 'bad', label: 'Try again', mark: 'again', p: { roll: 8, bN: 11, bF: 11, aN: -8, aF: -8, oN: 1.02, oF: 1, low: 0.85, smile: 0.72, blush: 0.32, nx: 780, ny: 850, nr: -50 }, near: 'relax' },
  careful:   { group: 'bad', label: 'Careful', mark: 'shield', p: { roll: 0, hx: 0, bN: -3, bF: -3, aN: 12, aF: 12, fur: 6, oN: 1.3, oF: 1.25, gx: -0.1, smile: -0.4, w: 0.72, blush: 0.12, nx: 836, ny: 830, nr: -90, ty: 3 }, near: 'stop' },
  slip:      { group: 'bad', label: 'One slip', mark: 'slip', p: { roll: 9, hx: 4, bN: 12, bF: 14, aN: -9, aF: -9, oN: 0.95, oF: 0.95, gx: 1, gy: -0.1, smile: 0.6, open: 0.2, w: 0.86, grit: 0.9, skew: 8, sweat: 1, shrug: 12, blush: 0.55, tx: 5 } },
  lost:      { group: 'bad', label: 'You lost', mark: 'down', p: { roll: 6, hy: 14, ty: 9, bN: 5, bF: 5, aN: -14, aF: -13, oN: 0.68, oF: 0.68, gx: -0.1, gy: 0.75, smile: -0.62, w: 0.78, shrug: -10, blush: 0.12 } },
  // lesson moments
  hello:     { group: 'lesson', label: 'Hello', mark: 'wave', p: { roll: 6, bN: 13, bF: 13, oN: 1.15, oF: 1.12, low: 0.8, smile: 1, open: 0.32, blush: 0.45, nx: 846, ny: 790, nr: -84 }, near: 'open' },
  ready:     { group: 'lesson', label: 'Ready', mark: 'board', p: {} },
  explain:   { group: 'lesson', label: 'Explaining', mark: 'chat', p: { roll: 0, tx: -2, bN: 10, bF: 8, oN: 1.08, oF: 1.05, gx: -0.35, smile: 0.7, open: 0.42, w: 0.86, nx: 790, ny: 850, nr: -52, fx: 210, fy: 850, fr: -52, fs: 1.3 }, near: 'relax', far: 'relax' },
  yourmove:  { group: 'lesson', label: 'Your move', mark: 'play', p: { roll: 4, bN: 18, bF: 6, oN: 1.12, oF: 1.05, gx: 0.55, gy: 0.05, smile: 0.7, skew: 6, fx: 268, fy: 850, fr: -8, fs: 1.22, tx: -3 }, far: 'point' },
  thinking:  { group: 'lesson', label: 'Thinking', mark: 'dots', p: { roll: 5, bN: 14, bF: -4, aN: 2, aF: 4, oN: 1, oF: 0.9, gx: -0.3, gy: -1, smile: 0.05, w: 0.72, skew: 8, blush: 0.2, nx: 700, ny: 874, nr: -102, ns: 1.22, touch: 1, tx: -3 }, near: 'chin' },
  hint:      { group: 'lesson', label: 'Hint', mark: 'bulb', p: { roll: 4, hy: -4, bN: 20, bF: 18, oN: 1.3, oF: 1.25, gx: 0.35, smile: 0.95, open: 0.26, w: 0.9, nx: 846, ny: 760, nr: -90, spark: 0 }, near: 'point' },
  trap:      { group: 'lesson', label: 'Trap sprung', mark: 'trap', p: { roll: -4, hy: 4, ty: 5, bN: -7, bF: 14, aN: 12, aF: 3, oN: 0.72, oF: 0.82, low: 0.7, gx: -0.35, gy: 0.05, smile: 1, open: 0.1, skew: 20, blush: 0.35, nx: 852, ny: 850, nr: -78, pawn: 1, tx: -5 }, near: 'hold' },
  hurry:     { group: 'lesson', label: 'Hurry up', mark: 'clock', p: { roll: -2, bN: 20, bF: 18, aN: -4, aF: -4, oN: 1.5, oF: 1.45, low: 1.1, pupil: 0.85, gx: 0.85, gy: 0.55, smile: -0.1, open: 0.3, w: 0.86, grit: 1, sweat: 1, clock: 1, nx: 836, ny: 880, nr: -96, blush: 0.2 }, near: 'fist' },
  // results
  learned:   { group: 'result', label: 'Line learned', mark: 'line', p: { roll: 3, hy: -6, bN: 16, bF: 15, oN: 0, oF: 0, happy: 1, smile: 1, open: 0.6, w: 1.05, confetti: 1, blush: 0.6, nx: 776, ny: 830, nr: -12 }, near: 'thumb' },
  levelup:   { group: 'result', label: 'Level up', mark: 'up', p: { roll: -2, hy: 52, bN: 20, bF: 18, oN: 1.2, oF: 1.16, low: 0.8, gx: 0.1, gy: -0.45, smile: 1, open: 0.36, crown: 1, blush: 0.55 } },
  won:       { group: 'result', label: 'You won', mark: 'crown', p: { roll: -4, hy: -4, ty: -5, bN: 24, bF: 22, oN: 0, oF: 0, happy: 1, smile: 1, open: 1, w: 1.06, confetti: 1, shrug: 14, blush: 0.65, nx: 852, ny: 700, nr: -84, fx: 148, fy: 700, fr: -84, fs: 1.3 }, near: 'fist', far: 'fist' },
  draw:      { group: 'result', label: 'Draw', mark: 'half', p: { roll: 6, bN: 20, bF: 20, aN: -3, oN: 0.9, oF: 0.88, gx: 0.3, smile: 0.02, w: 0.86, lift: 0.7, shrug: 24, nx: 776, ny: 850, nr: -42, fx: 224, fy: 850, fr: -42, fs: 1.3, blush: 0.2 }, near: 'open', far: 'open' },
};

/* ---------- hands: wrist at 0,0, fingers along +x, thumb side is -y ---------- */
const HANDS = {
  open:  { f: [[[60,-27],[96,-37],[130,-45]], [[66,-9],[106,-12],[144,-15]], [[64,10],[101,13],[135,15]], [[56,27],[86,36],[112,44]]], t: [[20,-22],[46,-54],[76,-74]], curl: 0 },
  stop:  { f: [[[60,-26],[98,-30],[134,-32]], [[66,-8],[108,-9],[146,-9]], [[64,10],[102,13],[137,14]], [[56,27],[88,33],[116,37]]], t: [[20,-22],[48,-46],[70,-70]], curl: 0 },
  relax: { f: [[[60,-24],[94,-28],[122,-20]], [[66,-8],[102,-6],[130,4]], [[64,9],[97,14],[121,25]], [[56,25],[83,34],[103,45]]], t: [[20,-22],[48,-46],[80,-52]], curl: 0 },
  cheek: { f: [[[60,-24],[96,-24],[130,-18]], [[66,-8],[104,-6],[140,1]], [[64,9],[98,13],[131,21]], [[56,25],[84,32],[109,41]]], t: [[18,-22],[46,-46],[72,-64]], curl: 0, back: 1 },
  point: { f: [[[58,-25],[98,-29],[138,-31]], [[76,-3],[60,-3],[44,-1]], [[73,15],[58,16],[42,16]], [[66,31],[53,31],[40,30]]], t: [[18,-22],[44,-26],[70,-12]], curl: 1 },
  fist:  { f: [[[76,-22],[60,-22],[42,-20]], [[79,-3],[62,-3],[43,-1]], [[75,15],[60,16],[43,16]], [[67,31],[54,31],[41,30]]], t: [[18,-22],[42,-34],[68,-20]], curl: 1 },
  thumb: { f: [[[78,-20],[62,-20],[44,-19]], [[80,-2],[63,-2],[44,-1]], [[76,15],[61,16],[44,16]], [[68,31],[55,31],[42,30]]], t: [[24,-22],[36,-60],[34,-96]], curl: 1 },
  chin:  { f: [[[58,-25],[96,-32],[134,-34]], [[77,-5],[62,-5],[46,-3]], [[74,13],[59,14],[43,15]], [[67,30],[54,30],[41,30]]], t: [[18,-22],[44,-38],[72,-30]], curl: 1, back: 1 },
  hold:  { f: [[[60,-24],[92,-44],[104,-74]], [[76,-4],[62,-4],[46,-2]], [[73,14],[58,15],[43,15]], [[66,30],[54,30],[41,29]]], t: [[18,-22],[36,-60],[66,-84]], curl: 1 },
  gap:   { f: [[[60,-24],[100,-40],[118,-76]], [[76,-4],[62,-4],[46,-2]], [[73,14],[58,15],[43,15]], [[66,30],[54,30],[41,29]]], t: [[18,-22],[14,-62],[38,-100]], curl: 1 },
};
const FW = [29, 30, 29, 25], TW = 33, PALM = [[-14,-27],[24,-39],[58,-41],[80,-14],[78,20],[60,42],[24,39],[-14,27]];
const TONE = ['#d89a6d', '#cd8b5f', '#c17d53', '#b57049'];
const vec = (h) => [...h.f.flat(2), ...h.t.flat(), h.curl, h.back || 0];

function closed(p, k = 0.17) { // smooth closed path
  const n = p.length, at = (i) => p[(i + n) % n]; let d = `M${pt(...p[0])}`;
  for (let i = 0; i < n; i++) { const a = at(i - 1), b = at(i), c = at(i + 1), e = at(i + 2), L = hypot(c[0] - b[0], c[1] - b[1]); const T = (u, w) => { const x = w[0] - u[0], y = w[1] - u[1], l = hypot(x, y) || 1; return [x / l * L * k * 2, y / l * L * k * 2]; }; const s = T(a, c), t = T(b, e); d += `C${pt(b[0] + s[0], b[1] + s[1])} ${pt(c[0] - t[0], c[1] - t[1])} ${pt(c[0], c[1])}`; }
  return d + 'Z';
}
const bez = (a, b, c, d, t) => { const u = 1 - t; return [0, 1].map((i) => u * u * u * a[i] + 3 * u * u * t * b[i] + 3 * u * t * t * c[i] + t * t * t * d[i]); };

let uid = 0;
export function createCoach(host, opt = {}) {
  const id = opt.id || `tl${++uid}`, svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('xmlns', NS); svg.setAttribute('viewBox', opt.viewBox || VIEW); svg.setAttribute('role', 'img'); svg.setAttribute('aria-label', opt.label || 'TrapLine coach'); host.appendChild(svg);
  const el = (tag, at, par) => { const e = document.createElementNS(NS, tag); for (const k in at) if (at[k] != null) e.setAttribute(k, at[k]); par.appendChild(e); return e; };
  const G = (name, par, more = {}) => el('g', { id: `${id}-${name}`, 'data-part': name, ...more }, par);
  const P = (par, d, fill, more = {}) => el('path', { d, fill, ...more }, par);
  const LN = (par, d, c, w, o) => el('path', { d, fill: 'none', stroke: c, 'stroke-width': w, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', opacity: o }, par);
  const set = (e, at) => { for (const k in at) e.setAttribute(k, at[k]); };
  const defs = el('defs', {}, svg), U = (n) => `url(#${id}-${n})`;
  const stops = (g, s) => s.forEach(([o, c, a]) => el('stop', { offset: o, 'stop-color': c, 'stop-opacity': a }, g));
  const lin = (n, x1, y1, x2, y2, s, user) => { const g = el('linearGradient', { id: `${id}-${n}`, x1, y1, x2, y2, gradientUnits: user ? 'userSpaceOnUse' : null }, defs); stops(g, s); return U(n); };
  const rad = (n, c, a) => { stops(el('radialGradient', { id: `${id}-${n}` }, defs), [[0, c, a], [0.45, c, a * 0.6], [1, c, 0]]); return U(n); };
  const clip = (n) => { const c = el('clipPath', { id: `${id}-${n}` }, defs); return [el('path', {}, c), U(n)]; };

  const skin = lin('g-skin', 0.2, 0, 0.8, 1, [[0, '#d99c70'], [0.55, '#c98459'], [1, '#b06845']]), neckG = lin('g-neck', 500, 740, 500, 900, [[0, '#7c3b2d'], [0.45, '#9c523b'], [1, '#c57c53']], 1);
  const h0 = lin('g-hair', 0, 0, 1, 1, [[0, '#373144'], [0.5, '#231f2d'], [1, '#14121a']]), h1 = lin('g-hair2', 0, 0.1, 1, 0.9, [[0, '#4a4259'], [0.5, '#2f2a3b'], [1, '#1b1823']]), h2 = lin('g-hair3', 0, 0, 1, 1, [[0, '#5b526d'], [0.5, '#383245'], [1, '#221e2c']]);
  const nape = lin('g-nape', 0, 380, 0, 690, [[0, '#17141d'], [0.45, '#251c25'], [0.8, '#5a332e'], [1, '#8f4d38']], 1), fade = lin('g-fade', 0, 330, 0, 548, [[0, '#231c28', 1], [0.35, '#432a30', 0.85], [1, '#8a4d3b', 0]], 1);
  const noseG = lin('g-nose', 0, 500, 0, 645, [[0, '#b85a40', 0], [0.45, '#b85a40', 0.35], [1, '#ae4c38', 1]], 1), sock = rad('g-sock', '#9c4034', 0.7), blushG = rad('g-blush', '#d4553a', 0.9), earG = lin('g-ear', 1, 0, 0, 0.6, [[0, '#d99c70'], [1, '#b86445']]);
  const beardG = lin('g-beard', 314, 0, 686, 0, [[0, '#33232c', 0.12], [0.16, '#33232c', 0.5], [0.33, '#271d29', 0.95], [0.67, '#241c28', 0.95], [0.84, '#33232c', 0.55], [1, '#33232c', 0.16]], 1), moG = lin('g-mo', 380, 0, 620, 0, [[0, '#33293b'], [0.5, '#2a2230'], [1, '#1f1822']], 1), irisG = lin('g-iris', 0, 0, 0, 1, [[0, '#2a1210'], [1, '#7d4326']]);
  const shirt = lin('g-shirt', 0.3, 0, 0.6, 1, [[0, '#f6ead0'], [1, '#d3bd94']]), sleeve = lin('g-sleeve', 0, 0, 1, 0, [[0, '#c4ab7e'], [0.55, '#e6d5b0'], [1, '#f0e2c2']]);

  const root = G('coach', svg);
  const gConf = G('confetti', root), gBack = G('back-hair', root), gBody = G('body', root), gHead = G('head', root), gFx = G('effects', root), gFar = G('far-arm', root), gNear = G('near-arm', root);
  const neck = P(gBody, '', neckG), body = P(gBody, '', shirt), bodySh = P(gBody, '', '#b79c6c', { opacity: 0.35 }), collar = P(gBody, '', '#2f8f88'), placket = P(gBody, '', '#2f8f88'), button = el('circle', { r: 7, fill: '#f4efe3' }, gBody);

  const gEar = G('ears', gHead), earL = G('ear-left', gEar), earR = G('ear-right', gEar);
  [[earR, ''], [earL, 'matrix(-1 0 0 1 1000 0)']].forEach(([g, m]) => { const k = el('g', { transform: `${m} translate(688 556) scale(0.8 0.86) translate(-688 -560)` }, g); P(k, 'M672 498C710 456 762 476 760 544C757 606 720 658 668 640Z', earG); P(k, 'M680 532C704 506 734 520 728 556C715 550 704 562 708 582C711 600 699 616 676 612Z', '#a04a39'); });
  const gFace = G('face', gHead), face = P(gFace, '', skin), [faceC, faceU] = clip('c-face'), gIn = el('g', { 'clip-path': faceU }, gFace);
  P(gIn, 'M700 320L640 320C646 400 656 470 672 560L700 560Z', fade); P(gIn, 'M300 320L348 320C348 400 340 470 328 560L300 560Z', fade);
  P(gIn, 'M692 430C682 540 672 636 640 706C604 766 560 800 500 832L720 840Z', '#8f4a34', { opacity: 0.16 }); // one soft shadow plane gives the jaw its edge
  const blush = el('ellipse', { cx: 622, cy: 632, rx: 92, ry: 74, fill: blushG }, gIn), blushF = el('ellipse', { cx: 378, cy: 632, rx: 92, ry: 74, fill: blushG }, gIn);
  const beard = P(gIn, '', beardG);
  const gHandSh = el('g', { opacity: 0 }, gIn);
  const gFeat = G('features', gHead), gSock = el('g', { 'clip-path': null }, gFeat);
  el('ellipse', { cx: 586, cy: 500, rx: 86, ry: 56, fill: sock }, gSock); el('ellipse', { cx: 414, cy: 500, rx: 86, ry: 56, fill: sock }, gSock);
  P(gFeat, 'M482 496C479 548 455 580 446 604C437 633 463 647 487 639Q500 647 513 639C537 647 563 633 554 604C545 580 521 548 518 496Z', noseG);
  const gMouth = G('mouth', gFeat), lip = P(gMouth, '', '#a94f41'), mouth = P(gMouth, '', '#4b161d'), [mC, mU] = clip('c-mouth'), gM = el('g', { 'clip-path': mU }, gMouth);
  const tongue = P(gM, '', '#cf5f57'), teeth = P(gM, '', '#fff6ec'), teethSh = P(gM, '', '#e3cdbf', { opacity: 0.8 }), gritL = LN(gM, '', '#dcc6b8', 3, 0), lipLine = P(gMouth, '', '#5a2320'), crease = LN(gMouth, '', '#a34d3b', 5, 0);
  const mo = P(G('moustache', gFeat), '', moG);
  const gEyes = G('eyes', gFeat), eyes = ['near', 'far'].map((n) => { const g = G(`eye-${n}`, gEyes), lid = P(g, '', '#b2674a'), white = P(g, '', '#fffaf4'), [c, u] = clip(`c-eye-${n}`), k = el('g', { 'clip-path': u }, g), sh = P(k, '', '#d9c3b8', { opacity: 0.7 }), iris = el('ellipse', { fill: irisG }, k), pup = el('ellipse', { fill: '#1d0c0b' }, k), gl = el('circle', { r: 5, fill: '#fff' }, k), lash = P(g, '', '#331720'); return { g, lid, white, c, iris, pup, gl, lash, sh }; });
  const gBrow = G('brows', gFeat), brows = [P(gBrow, '', '#1d1922'), P(gBrow, '', '#1d1922')];

  // hair: a few big waves
  const gHair = G('hair', gHead);
  P(gHair, 'M320 496C302 456 288 408 290 358C260 334 256 280 288 252C284 198 328 158 382 160C410 112 484 92 538 114C592 84 666 106 692 158C742 168 776 220 760 272C778 314 766 364 738 388C732 430 712 464 688 496C690 452 684 412 668 384C600 366 460 348 352 374C342 410 334 458 320 496Z', h0);
  P(gHair, 'M320 496C298 420 292 330 330 264C358 214 402 184 452 178C410 232 384 300 372 366C354 384 346 408 340 434C334 460 328 480 320 496Z', h1);
  const front = G('front-wave', gHair);
  P(front, 'M350 388C346 274 428 176 548 164C660 156 752 222 760 314C764 376 734 420 690 426C658 428 632 414 618 388C588 358 520 342 444 348C402 352 370 364 350 388Z', h1);
  P(front, 'M462 346C484 262 566 214 650 230C722 246 764 296 758 344C750 396 722 424 688 426C656 426 630 412 618 388C586 360 528 346 462 346Z', h2);
  P(front, 'M618 388C654 396 690 378 704 334C726 366 718 414 688 426C656 428 632 412 618 388Z', '#1d1925');
  LN(front, 'M510 334C534 286 592 262 650 272', '#8d839f', 3.2, 0.42); LN(front, 'M590 350C622 310 672 300 722 316', '#8d839f', 3.2, 0.42); LN(front, 'M396 344C408 262 474 208 560 200', '#8d839f', 3.2, 0.42); LN(gHair, 'M330 424C318 346 340 272 392 222', '#8d839f', 3.2, 0.36); LN(gHair, 'M312 304C318 250 348 206 396 184', '#8d839f', 3.2, 0.26);
  const crown = G('crown', gHead, { opacity: 0 }); P(crown, 'M-118 40L-138-62Q-140-76-126-68L-70-24L-10-104Q0-116 10-104L70-24L126-68Q140-76 138-62L118 40Q0 68-118 40Z', lin('g-crown', 0, 0, 1, 1, [[0, '#f8d88c'], [0.55, '#e6b254'], [1, '#c4842f']])); P(crown, 'M-118 40Q0 68 118 40L114 62Q0 90-114 62Z', '#b97a2b'); [[-132, -76, 11], [0, -116, 14], [132, -76, 11]].forEach(([cx, cy, r]) => el('circle', { cx, cy, r, fill: '#f8d88c' }, crown)); el('circle', { cx: 0, cy: 8, r: 13, fill: '#2f8f88' }, crown);

  // effects
  const star = (r) => `M0 ${-r}Q${r * 0.14} ${-r * 0.14} ${r} 0Q${r * 0.14} ${r * 0.14} 0 ${r}Q${-r * 0.14} ${r * 0.14} ${-r} 0Q${-r * 0.14} ${-r * 0.14} 0 ${-r}Z`;
  const sparks = [[156, 300, 50, 0], [104, 440, 26, 1.6], [856, 236, 42, 2.4], [908, 370, 24, 0.8], [862, 700, 32, 3.4], [136, 640, 24, 4.2]].map(([x, y, r, ph]) => ({ e: P(gFx, star(r), '#f3cd78', { opacity: 0 }), x, y, ph }));
  const CC = ['#f3cd78', '#63c9c0', '#ff7d5e', '#f4efe3'], conf = Array.from({ length: 34 }, (_, i) => ({ e: el('rect', { x: -8, y: -5, width: 17 + (i % 3) * 4, height: 10, rx: 2.5, fill: CC[i % 4], opacity: 0 }, gConf), x: 70 + ((i * 397) % 860), v: 1 + (i % 2), o: (i * 0.618) % 1, s: 1 + (i % 3) }));
  const sweat = P(gFx, 'M0-34C16-10 24 4 24 16A24 24 0 0 1-24 16C-24 4-16-10 0-34Z', lin('g-sweat', 0, 0, 0, 1, [[0, '#c8f1f2'], [1, '#63b9cf']]), { opacity: 0 });

  // hands
  const book = G('book', root, { opacity: 0 }); root.childNodes.length; // drawn under the near hand
  P(book, 'M-214 26L-206-92Q-100-112 0-74Q100-112 206-92L214 26V190H-214Z', '#1f6f6b'); P(book, 'M-196 20L-190-104Q-90-122 0-82V190H-196Z', '#f7f0df'); P(book, 'M196 20L190-104Q90-122 0-82V190H196Z', '#e6d9bd'); P(book, 'M-214 0Q-104-26 0 14Q104-26 214 0V200H-214Z', lin('g-book', 0, 0, 0, 1, [[0, '#3aa69c'], [1, '#1d6864']])); P(book, 'M-6 14Q0 10 6 14V200H-6Z', '#1b5d59');
  const KN = 'M0-44a17 17 0 0 1 10 30.500q8 1 8 7.500h-9q0 17 16 29 6 5 6 15h-62q0-10 6-15 16-12 16-29h-9q0-6.500 8-7.500a17 17 0 0 1 10-30.500z'; P(book, KN, '#f3cd78', { transform: 'translate(-108 74) scale(1.05)' });
  const arms = [['far', gFar], ['near', gNear]].map(([n, g]) => {
    const a = { g, prop: el('g', {}, g) }; a.sl = P(G(`sleeve-${n}`, g), '', sleeve); a.cuff = P(g, '', '#2f8f88'); const gh = G(`hand-${n}`, g); a.b = el('g', {}, gh); a.palm = P(gh, '', TONE[1]); a.heel = P(gh, '', '#b8714b', { opacity: 0.55 }); a.fr = el('g', {}, gh);
    a.f = [0, 1, 2, 3, 4].map((k) => LN(a.b, '', k === 4 ? '#dc9f72' : TONE[k], 20)); a.sh = [0, 1, 2, 3, 4].map(() => LN(gHandSh, '', '#6e2c22', 20)); a.shP = P(gHandSh, '', '#6e2c22'); return a; });
  const pawn = G('pawn', arms[1].prop, { opacity: 0 }); P(pawn, KN, '#ecbd62', { transform: 'scale(2.100)' }); P(pawn, 'M2-44a17 17 0 0 1 8 30.500q8 1 8 7.500h-9q0 17 16 29 6 5 6 15h-17q-1-11-8-19-8-10-7-25 5-20 3-38z', '#c98a35', { transform: 'scale(2.100)' });
  const clock = G('clock', arms[1].prop, { opacity: 0 }); el('rect', { x: -14, y: -98, width: 28, height: 26, rx: 6, fill: '#c4842f' }, clock); el('circle', { r: 78, fill: '#e6b254' }, clock); el('circle', { r: 60, fill: '#fbf5e6' }, clock); P(clock, 'M0 0L0-60A60 60 0 0 1 52-30Z', '#ff7d5e'); const hand2 = LN(clock, 'M0 0L0-44', '#231f2d', 9); el('circle', { r: 8, fill: '#231f2d' }, clock);

  /* ---------- state ---------- */
  const S = (v) => ({ x: v, v: 0 }), get = (n) => { const e = EXPRESSIONS[n]; return { p: { ...REST, ...e.p }, near: HANDS[e.near || 'relax'], far: HANDS[e.far || 'relax'] }; };
  let cur = EXPRESSIONS[opt.show] ? opt.show : 'ready', time = 0, talkOn = false, talking = 0, gaze = null, since = 9;
  const st = get(cur), sp = {}; for (const k in st.p) sp[k] = S(st.p[k]); let HN = vec(st.near).map(S), HF = vec(st.far).map(S);
  const go = (s, to, dt, hz, z) => { const o = hz * 2 * PI; s.v += (o * o * (to - s.x) - 2 * z * o * s.v) * dt; s.x += s.v * dt; };
  const w = (n, ph = 0) => sin((time / LOOP) * n * 2 * PI + ph);
  const LIFE = { // gentle movement while an expression is held
    ready: (p) => { p.roll += 1.4 * w(1); p.tx += 2 * w(1, 1); }, brilliant: (p) => { p.hy += -5 * abs(w(3)); p.roll += 1.6 * w(3); }, great: (p) => { const a = abs(w(4)); p.ny -= 34 * a; p.nr += 8 * a; p.hy -= 5 * a; },
    best: (p) => { p.nr -= 7 * max(0, w(4)); p.ny -= 10 * max(0, w(4)); }, excellent: (p) => { p.roll += 2.5 * w(3); p.hy += 3 * w(6); }, good: (p) => { p.hy += 7 * max(0, w(4)); p.ty += 4 * max(0, w(4)); }, book: (p) => { p.gx += 0.55 * w(3); p.tx += 2 * w(3); },
    solved: (p) => { p.bN += 5 * max(0, w(4)); p.roll += 1.2 * w(2); }, recall: (p) => { p.nx -= 12 * max(0, w(6)); p.roll += 1 * w(2); }, inaccuracy: (p) => { p.roll += 2 * w(2); p.skew += 5 * w(3); p.nr += 13 * w(5); }, mistake: (p) => { p.tx += 3 * w(4); p.roll += 1.4 * w(4); },
    miss: (p) => { p.roll += 2 * w(2); p.nr += 3 * w(3); }, blunder: (p) => { p.tx += 3 * w(12); p.hx += 2 * w(12); }, again: (p) => { p.nr += 9 * w(4); p.roll += 1.6 * w(2); }, careful: (p) => { p.ny -= 10 * max(0, w(4)); p.nr += 3 * w(4); }, slip: (p) => { p.roll += 1.6 * w(3); p.gx += 0.2 * w(1); },
    lost: (p) => { p.hy += 4 * w(2); }, hello: (p) => { p.nr += 19 * w(9); p.nx += 10 * w(9); p.roll += 1.5 * w(3); }, explain: (p) => { p.nr += 10 * w(4); p.ny += 14 * w(4, 1); p.fr += 9 * w(4, 2); p.fy += 12 * w(4, 3); p.roll += 2.4 * w(2); p.hy += 3 * w(6); },
    yourmove: (p) => { p.fx -= 16 * max(0, w(4)); p.gx = w(2) > 0.25 ? -0.85 : 0.55; }, thinking: (p) => { p.roll += 1.8 * w(2); p.gx += 0.35 * w(1); }, hint: (p) => { p.ny -= 16 * abs(w(3)); p.nr += 4 * w(6); p.hy -= 4 * abs(w(3)); }, trap: (p) => { p.nr += 5 * w(2); p.roll += 1.6 * w(2); p.bF += 4 * max(0, w(4)); },
    hurry: (p) => { p.nr += 3 * w(12); p.tx += 2 * w(12); p.gx = w(2) > 0 ? 0.85 : -0.7; }, learned: (p) => { p.hy -= 8 * abs(w(4)); p.ny -= 14 * abs(w(4)); p.roll += 2 * w(4); }, levelup: (p) => { p.roll += 2 * w(2); p.hy -= 4 * abs(w(3)); }, won: (p) => { const a = abs(w(6)); p.hy -= 14 * a; p.ny -= 40 * a; p.fy -= 40 * a; p.roll += 3 * w(6); }, draw: (p) => { p.shrug += 6 * w(2); p.roll += 2 * w(2); p.nr += 4 * w(2); p.fr += 4 * w(2); },
  };
  const VIS = [[0.1, 1.02], [0.5, 0.92], [0.26, 1.08], [0.62, 0.84], [0.05, 1], [0.36, 0.68], [0.55, 1], [0.18, 0.88], [0.45, 1.06], [0.02, 1], [0.58, 0.9], [0.3, 0.66], [0.4, 1.04], [0.12, 1], [0.52, 0.78], [0, 1]], BL = [0.9, 2.75, 3.02, 4.9];
  const blink = (t) => { t = ((t % LOOP) + LOOP) % LOOP; let b = 0; for (const k of BL) { const d = t - k; if (d > 0 && d < 0.2) b = max(b, d < 0.07 ? smooth(d / 0.07) : 1 - smooth((d - 0.07) / 0.13)); } return b; };

  function step(dt) {
    time += dt; since += dt; const q = get(cur); (LIFE[cur] || (() => {}))(q.p); if (gaze) { q.p.gx = gaze[0]; q.p.gy = gaze[1]; }
    for (const k in q.p) { const fast = /^(oN|oF|low|happy|gx|gy|pupil)$/.test(k), m = /^(open|w|skew|grit|teeth|smile|lift)$/.test(k), arm = /^[nf][xyrs]$/.test(k), fx = /^(spark|sweat|confetti|crown|book|clock|pawn)$/.test(k); go(sp[k], q.p[k], dt, fast ? 4.6 : m ? 4.2 : arm ? 1.9 : fx ? (q.p[k] ? 2.6 : 7) : 2.3, fast || m ? 1 : arm ? 0.72 : fx ? (q.p[k] ? 0.6 : 1) : 0.68); }
    vec(q.near).forEach((v, i) => go(HN[i], v, dt, 3.4, 1)); vec(q.far).forEach((v, i) => go(HF[i], v, dt, 3.4, 1));
    talking += ((talkOn ? 1 : 0) - talking) * min(1, dt * 12);
  }

  function draw() {
    const p = {}; for (const k in sp) p[k] = sp[k].x; const br = w(2), D = PI / 180;
    const vi = (((time * 8) % 16) + 16) % 16, i0 = floor(vi), a = VIS[i0], b = VIS[(i0 + 1) % 16], vt = smooth((vi - i0) * 1.5);
    const open = clamp(lerp(p.open, lerp(a[0], b[0], vt), talking), 0, 1.05), wid = lerp(p.w, lerp(a[1], b[1], vt) * 0.95, talking), grit = p.grit * (1 - talking), jaw = open * 24;
    const hy = p.hy - br * 1.6, T = `translate(${pt(p.hx, hy)}) rotate(${n1(p.roll)} 500 800)`; gHead.setAttribute('transform', T); gBack.setAttribute('transform', T);
    gFeat.setAttribute('transform', `translate(${pt(p.tx, p.ty)})`); earR.setAttribute('transform', `translate(${pt(-p.tx * 0.9, -p.ty * 0.6)})`); earL.setAttribute('transform', `translate(${pt(-p.tx * 0.9, -p.ty * 0.6)})`); gHair.setAttribute('transform', `translate(${pt(p.tx * 0.35, p.ty * 0.3)})`);
    front.setAttribute('transform', `rotate(${n1(clamp(-sp.roll.v * 0.05 + sp.hy.v * 0.02, -4, 4))} 430 336)`);
    // face: clean jaw angles, a defined chin
    const J = (y) => n1(y + jaw), K = (y) => n1(y + jaw * 0.45), dF = `M314 330L686 330C690 400 692 460 690 524C688 588 682 640 671 686C667 706 659 ${K(722)} 645 ${K(736)}L586 ${J(796)}C570 ${J(811)} 544 ${J(819)} 500 ${J(819)}C456 ${J(819)} 430 ${J(811)} 414 ${J(796)}L355 ${K(736)}C341 ${K(722)} 333 706 329 686C318 640 312 588 310 524C308 460 310 400 314 330Z`;
    face.setAttribute('d', dF); faceC.setAttribute('d', dF);
    beard.setAttribute('d', `M296 560C318 632 334 684 372 ${K(716)}C404 ${J(744)} 434 ${J(764)} 460 ${J(770)}C478 ${J(774)} 484 ${J(760)} 500 ${J(760)}C516 ${J(760)} 522 ${J(774)} 540 ${J(770)}C566 ${J(764)} 596 ${J(744)} 628 ${K(716)}C666 684 682 632 704 560L720 900L280 900Z`);
    const sm = p.smile, sp1 = clamp(sm); set(blush, { opacity: n1(clamp(p.blush)), cy: n1(636 - 10 * sp1) }); set(blushF, { opacity: n1(clamp(p.blush)), cy: n1(636 - 10 * sp1) });
    // mouth
    const oo = smooth((open - 0.015) / 0.1), op = open > 0.05, mx = 500 + p.skew, y0 = 713 - p.lift * 3, L = [mx - 82 * wid, y0 - 18 * sm + p.skew * 0.25 * sp1], R = [mx + 82 * wid, y0 - 18 * sm - p.skew * 0.6], tm = y0 + lerp(11, 5, oo) * sp1 - 16 * max(0, -sm), bm = tm + open * 74 + sp1 * 6 * min(1, open * 5);
    L[1] += 13 * max(0, -sm); R[1] += 14 * max(0, -sm);
    const c1 = lerp(L[1], tm, lerp(1.25, 0.95, oo)), c2 = lerp(R[1], tm, lerp(1.25, 0.95, oo)), b1 = lerp(L[1], bm, lerp(1.2, 1.31, sp1)), b2 = lerp(R[1], bm, lerp(1.2, 1.31, sp1));
    const dM = `M${pt(...L)}C${pt(lerp(L[0], mx, 0.45), c1)} ${pt(lerp(R[0], mx, 0.55), c2)} ${pt(...R)}C${pt(lerp(R[0], mx, 0.14), b2)} ${pt(lerp(L[0], mx, 0.14), b1)} ${pt(...L)}Z`;
    const vis = n1(clamp((open - 0.02) / 0.05)); mouth.setAttribute('d', dM); mC.setAttribute('d', dM); mouth.setAttribute('opacity', vis); gM.setAttribute('opacity', vis);
    const th = lerp(12 + open * 26 * p.teeth, 100, clamp(grit)) * clamp(p.teeth + 0.3); // teeth follow the upper lip and stop short of the corners
    teeth.setAttribute('d', `M${pt(L[0] + 11, L[1] - 20)}L${pt(R[0] - 11, R[1] - 20)}C${pt(R[0] - 16, c2 + th)} ${pt(lerp(R[0], mx, 0.5), tm + th)} ${pt(mx, tm + th)}C${pt(lerp(L[0], mx, 0.5), tm + th)} ${pt(L[0] + 16, c1 + th)} ${pt(L[0] + 11, L[1] - 20)}Z`);
    teethSh.setAttribute('d', `M${pt(L[0], L[1] - 20)}L${pt(R[0], R[1] - 20)}L${pt(...R)}C${pt(lerp(R[0], mx, 0.55), c2 + 9)} ${pt(lerp(L[0], mx, 0.45), c1 + 9)} ${pt(...L)}Z`);
    const mid = (tm + bm) / 2 + 2; gritL.setAttribute('d', `M${pt(L[0] + 10, lerp(L[1], mid, 0.5))}Q${pt(mx, mid + 6)} ${pt(R[0] - 10, lerp(R[1], mid, 0.5))}` + [-0.56, -0.28, 0, 0.28, 0.56].map((k) => { const x = mx + k * 82 * wid * 1.15; return `M${pt(x, tm - 14)}L${pt(x, bm + 14)}`; }).join('')); gritL.setAttribute('opacity', n1(clamp(grit * 1.4 - 0.3)));
    tongue.setAttribute('d', `M${pt(mx - 52 * wid, bm + 30)}C${pt(mx - 42 * wid, bm - 27 * open)} ${pt(mx + 42 * wid, bm - 27 * open)} ${pt(mx + 52 * wid, bm + 30)}Z`);
    // closed mouth: one tapered line; the lower lip sits right under it
    const k0 = 0.125 * (L[1] + R[1]) + 0.375 * lerp(c1 + c2, b1 + b2, oo) + lerp(9, 1, oo); lipLine.setAttribute('opacity', 1 - vis); lipLine.setAttribute('d', `M${pt(...L)}C${pt(lerp(L[0], mx, 0.45), c1)} ${pt(lerp(R[0], mx, 0.55), c2)} ${pt(...R)}C${pt(lerp(R[0], mx, 0.5), c2 + 15)} ${pt(lerp(L[0], mx, 0.4), c1 + 14)} ${pt(...L)}Z`);
    const lw = 46 * lerp(wid, 0.8, 0.3); lip.setAttribute('d', `M${pt(mx - lw, k0 - 5)}L${pt(mx + lw, k0 - 5)}C${pt(mx + lw * 0.72, k0 + 21)} ${pt(mx - lw * 0.72, k0 + 21)} ${pt(mx - lw, k0 - 5)}Z`); lip.setAttribute('opacity', n1(lerp(0.75, 0.95, open)));
    crease.setAttribute('d', `M${pt(R[0] + 37, R[1] - 22)}C${pt(R[0] + 47, R[1] - 6)} ${pt(R[0] + 44, R[1] + 9)} ${pt(R[0] + 35, R[1] + 20)}M${pt(L[0] - 37, L[1] - 22)}C${pt(L[0] - 47, L[1] - 6)} ${pt(L[0] - 44, L[1] + 9)} ${pt(L[0] - 35, L[1] + 20)}`); crease.setAttribute('opacity', n1(clamp(abs(sm) * 1.3 - 0.35) * 0.75));
    // moustache: wide and flat, it follows the corners of the mouth
    const mt = 657 - open * 5 - sp1 * 3 - p.lift * 6, bt = 697 - open * 4 - p.lift * 5, mc = 500 + p.skew * 0.5, ex = 112 + (wid - 1) * 26, ry = 700 - 15 * sm - p.skew * 0.4, ly = 700 - 15 * sm + p.skew * 0.2;
    const half = (g, ey) => { const q = (x, y) => pt(mc + g * x, y); return [`C${q(26, mt - 13)} ${q(82, mt - 1)} ${q(ex - 2, ey - 9)}C${q(ex + 5, ey + 2)} ${q(ex - 2, ey + 12)} ${q(ex - 14, ey + 9)}C${q(74, bt - 6)} ${q(30, bt - 6)} ${q(0, bt - 7)}`, `C${q(30, bt - 6)} ${q(74, bt - 6)} ${q(ex - 14, ey + 9)}C${q(ex - 2, ey + 12)} ${q(ex + 5, ey + 2)} ${q(ex - 2, ey - 9)}C${q(82, mt - 1)} ${q(26, mt - 13)} ${q(0, mt)}`]; };
    mo.setAttribute('d', `M${pt(mc, mt)}${half(1, ry)[0]}${half(-1, ly)[1]}Z`);

    // eyes
    const bk = blink(time) * (cur === 'blunder' ? 0 : 1);
    eyes.forEach((e, i) => {
      const o = (i ? p.oF : p.oN) * (1 - bk), hp = clamp(p.happy), A = i ? [368, 513] : [541, 516], B = i ? [459, 516] : [632, 513], wd = B[0] - A[0], ar = lerp(10, -23, hp), kk = clamp(o * 1.6); // A left corner, B right corner
      const up = lerp(ar, -19 * (o + max(0, o - 1) * 0.4), kk), lo = lerp(ar, 25 * p.low * (0.88 + 0.12 * o), kk), c = (h, s) => [A, [A[0] + wd * 0.24, lerp(A[1], B[1], 0.24) + h * 1.33], [A[0] + wd * 0.76, lerp(A[1], B[1], 0.76) + h * 1.33], B];
      const u = c(up), l = c(lo), path = (q, r) => `M${pt(...q[0])}C${pt(...q[1])} ${pt(...q[2])} ${pt(...q[3])}C${pt(...r[2])} ${pt(...r[1])} ${pt(...r[0])}Z`, d = path(u, l); e.white.setAttribute('d', d); e.c.setAttribute('d', d);
      const full = c(min(up - 3, -27)); e.lid.setAttribute('d', path(full, u)); e.lid.setAttribute('opacity', n1(clamp(1 - hp * 1.2 * (1 - kk))));
      e.sh.setAttribute('d', path(u, c(up + 11))); const pr = p.pupil, cx = lerp(A[0], B[0], i ? 0.53 : 0.47) + p.gx * 22, cyy = 516 + p.gy * 15; set(e.iris, { cx: n1(cx), cy: n1(cyy), rx: n1(26 * pr), ry: n1(26 * pr) }); set(e.pup, { cx: n1(cx), cy: n1(cyy), rx: n1(12 * pr), ry: n1(12 * pr) }); set(e.gl, { cx: n1(cx + 8), cy: n1(cyy - 9), r: 5.6 });
      const N = 9, top = [], bot = []; for (let k = 0; k <= N; k++) { const t = k / N, q = bez(...u, t), th2 = 11.500 * sin(PI * clamp(i ? 1 - t * 0.86 : 0.14 + t * 0.86)) ** 0.7 + 1.500; top.push([q[0], q[1] - th2 + 2]); bot.unshift([q[0], q[1] + 2]); }
      const tail = i ? [A[0], A[1]] : [B[0], B[1]]; e.lash.setAttribute('d', i ? `M${pt(...tail)}L${top.map((q) => pt(...q)).join('L')}L${bot.map((q) => pt(...q)).join('L')}Z` : `M${top.map((q) => pt(...q)).join('L')}L${pt(...tail)}L${bot.map((q) => pt(...q)).join('L')}Z`);
      // brows
      const an = i ? p.aF : p.aN, rs = (i ? p.bF : p.bN) - bk * 3, g = i ? -1 : 1, Q = (x, y) => { const k = (480 - x) / 74; return pt(500 + g * (x - 389 - p.fur), y - rs * 1.15 + an * 1.7 * (k > 0 ? k : k * 0.45)); };
      brows[i].setAttribute('d', `M${Q(408, 434)}C${Q(468, 407)} ${Q(528, 414)} ${Q(554, 462)}C${Q(514, 446)} ${Q(472, 447)} ${Q(414, 464)}Z`);
    });

    // body
    const sh = p.shrug + br * 2, sy = (y, k = 1) => n1(y - sh * k), X = p.hx * 0.5;
    neck.setAttribute('d', `M${pt(402 + X, 690)}C404 790 404 846 382 884L450 950L550 950L618 884C596 846 596 790 ${pt(598 + X, 690)}Z`);
    body.setAttribute('d', `M384 ${sy(866, 0.5)}C310 ${sy(890)} 196 ${sy(914)} 148 1010L148 1040L852 1040L852 1010C804 ${sy(914)} 690 ${sy(890)} 616 ${sy(866, 0.5)}C580 ${sy(932, 0.5)} 420 ${sy(932, 0.5)} 384 ${sy(866, 0.5)}Z`);
    bodySh.setAttribute('d', `M616 ${sy(866, 0.5)}C690 ${sy(890)} 804 ${sy(914)} 852 1010L852 1040L700 1040C700 980 676 916 616 ${sy(866, 0.5)}Z`);
    collar.setAttribute('d', `M384 ${sy(866, 0.5)}C420 ${sy(932, 0.5)} 580 ${sy(932, 0.5)} 616 ${sy(866, 0.5)}L635 ${sy(872, 0.5)}C594 ${sy(964, 0.5)} 406 ${sy(964, 0.5)} 365 ${sy(872, 0.5)}Z`); placket.setAttribute('d', `M479 ${sy(934, 0.5)}L521 ${sy(934, 0.5)}L522 1040L478 1040Z`); set(button, { cx: 500, cy: sy(970, 0.5) });

    // arms: a sleeve that rises from below the frame, then the hand
    arms.forEach((A, i) => {
      const s = i ? 1 : -1, x = i ? p.nx : p.fx, y = i ? p.ny : p.fy, sc = i ? p.ns : p.fs, r = (i ? p.nr : p.fr) * D, v = (i ? HN : HF).map((q) => q.x), c = cos(r), q = sin(r), M = ([a1, b1_]) => { const a_ = a1 * sc, b_ = b1_ * sc; return [x + s * (a_ * c - b_ * q), y + a_ * q + b_ * c]; };
      // sleeve: one tube along a soft curve, so it can't twist or open up
      const hx_ = -s * c, hy_ = -q, w0 = M([-14, 0]), mid = [w0[0] + hx_ * 130, w0[1] + hy_ * 130 + 24 * abs(c)], end = [x + hx_ * 240 + s * 34 * (1 - abs(c)), 1150 + max(0, y - 1000)], W2 = 35 * sc;
      const at = (t) => { const u = 1 - t; return [0, 1].map((k) => u * u * w0[k] + 2 * u * t * mid[k] + t * t * end[k]); }, A1 = [], A2 = [], N = 10;
      for (let k = 0; k <= N; k++) { const t = k / N, m = at(t), a0 = k ? at(t - 0.04) : w0, b0 = k ? at(t + 0.04) : at(0.04), l = hypot(b0[0] - a0[0], b0[1] - a0[1]) || 1, wd = lerp(W2, 72, smooth(t * 0.95 + 0.05)), nx = -(b0[1] - a0[1]) / l, ny = (b0[0] - a0[0]) / l; A1.push([m[0] + nx * wd, m[1] + ny * wd]); A2.unshift([m[0] - nx * wd, m[1] - ny * wd]); }
      const soft = (a) => a.map((v_, k) => { if (!k) return pt(...v_); const e = a[k - 1], f = a[max(0, k - 2)], g = a[min(a.length - 1, k + 1)]; return `C${pt(e[0] + (v_[0] - f[0]) / 6, e[1] + (v_[1] - f[1]) / 6)} ${pt(v_[0] - (g[0] - e[0]) / 6, v_[1] - (g[1] - e[1]) / 6)} ${pt(...v_)}`; }).join('');
      A.sl.setAttribute('d', `M${soft(A1)}L${soft(A2)}Z`);
      const e1 = A1[0], e2 = A2[N], dl = hypot(mid[0] - w0[0], mid[1] - w0[1]) || 1, ux = (mid[0] - w0[0]) / dl, uy = (mid[1] - w0[1]) / dl, cu = 20 * sc; A.cuff.setAttribute('d', `M${pt(e1[0] - ux * 3, e1[1] - uy * 3)}L${pt(e2[0] - ux * 3, e2[1] - uy * 3)}L${pt(e2[0] + ux * cu, e2[1] + uy * cu)}L${pt(e1[0] + ux * cu, e1[1] + uy * cu)}Z`);
      const dP = closed(PALM.map(M)); A.palm.setAttribute('d', dP); A.shP.setAttribute('d', dP); A.heel.setAttribute('d', closed([[-10, 6], [20, 12], [52, 18], [60, 38], [24, 38], [-12, 27]].map(M)));
      const curl = v[30] > 0.5; if (A.curl !== curl) { A.curl = curl; [3, 2, 1, 0, 4].forEach((k) => (curl ? A.fr : A.b).appendChild(A.f[k])); A.palm.setAttribute('fill', curl ? TONE[2] : TONE[1]); }
      A.heel.setAttribute('opacity', n1(0.55 * (1 - clamp(v[31]))));
      A.f.forEach((g, k) => { const o = k * 6, a_ = M([v[o], v[o + 1]]), m_ = M([v[o + 2], v[o + 3]]), z = M([v[o + 4], v[o + 5]]), d = `M${pt(...a_)}Q${pt(m_[0] * 2 - (a_[0] + z[0]) / 2, m_[1] * 2 - (a_[1] + z[1]) / 2)} ${pt(...z)}`, W = n1((k === 4 ? TW : FW[k]) * sc); set(g, { d, 'stroke-width': W }); set(A.sh[k], { d, 'stroke-width': W }); });
      if (i) { const c0 = M([92, -88]), pw = clamp(p.pawn, 0, 1.2); set(pawn, { opacity: pw > 0.06 ? 1 : 0, transform: `translate(${pt(c0[0] - 4, c0[1] - 40)}) rotate(${n1(clamp((p.nr + 78) * 0.7, -14, 14))}) scale(${max(0.05, pw).toFixed(2)})` }); const c3 = M([74, -4]), cw = clamp(p.clock, 0, 1.2); set(clock, { opacity: cw > 0.06 ? 1 : 0, transform: `translate(${pt(c3[0] - 4, c3[1] - 66)}) rotate(${n1((p.nr + 96) * 0.8)}) scale(${max(0.05, cw).toFixed(2)})` }); hand2.setAttribute('transform', `rotate(${n1(((time % LOOP) / LOOP) * 720)})`); }
    });
    const sh0 = clamp(p.touch) * 0.26; gHandSh.setAttribute('opacity', sh0.toFixed(2)); gHandSh.setAttribute('transform', `rotate(${n1(-p.roll)} 500 800) translate(${pt(-p.hx - 10, -hy + 12)})`);

    // props and effects
    const bkp = clamp(p.book, 0, 1.1); set(book, { opacity: bkp > 0.03 ? 1 : 0, transform: `translate(${pt(480, 934 + (1 - bkp) * 260)}) rotate(-2)` });
    const cr = clamp(p.crown, 0, 1.2); set(crown, { opacity: cr > 0.04 ? 1 : 0, transform: `translate(${pt(506, 134 - (1 - min(1, cr)) * 60)}) rotate(-4) scale(${(0.45 + 0.4 * cr).toFixed(2)})` });
    sparks.forEach((q) => { const k = clamp(p.spark) * (0.78 + 0.3 * sin((time / LOOP) * 6 * PI * 2 + q.ph)); set(q.e, { opacity: k > 0.04 ? 1 : 0, transform: `translate(${pt(q.x, q.y)}) scale(${max(0.02, k).toFixed(2)})` }); });
    conf.forEach((q) => { const t = (((time / LOOP) * q.v + q.o) % 1 + 1) % 1, yy = 40 + t * 860; set(q.e, { opacity: n1(clamp(p.confetti) * clamp(min(t, 1 - t) * 8)), transform: `translate(${pt(q.x + 14 * sin(t * 6.28 * q.s), yy)}) rotate(${n1(t * 360 * q.s + q.o * 180)})` }); });
    const dr = (time / LOOP * 3) % 1; set(sweat, { opacity: n1(clamp(p.sweat) * clamp(min(dr * 6, (1 - dr) * 4) + 0.6)), transform: `translate(${pt(896, 330 + 34 * smooth(dr))}) rotate(12)` });
  }

  const api = {
    svg, names: Object.keys(EXPRESSIONS),
    show(n) { if (EXPRESSIONS[n] && n !== cur) { cur = n; since = 0; if (api.still) api.settle(4); } return api; },
    talk(on = true) { talkOn = on; return api; }, look(x, y) { gaze = x == null ? null : [x, y || 0]; return api; },
    update(dt) { const n = max(1, ceil(dt / (1 / 120))); for (let i = 0; i < n; i++) step(dt / n); draw(); return api; },
    settle(s = 6) { for (let i = 0; i < s * 120; i++) step(1 / 120); draw(); return api; },
    start() { if (typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches) { api.still = true; return api.settle(6.4); } let last = performance.now(); api.running = true; const tick = (n) => { if (!api.running) return; api.update(min(0.05, max(0, (n - last) / 1000))); last = n; requestAnimationFrame(tick); }; requestAnimationFrame(tick); return api; },
    stop() { api.running = false; return api; }, destroy() { api.stop(); svg.remove(); },
  };
  root.appendChild(gFar); root.appendChild(book); root.appendChild(gNear); draw(); return api;
}
