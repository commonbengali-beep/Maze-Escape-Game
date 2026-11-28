/* ============================================================
   MAZE – 2D array representation + canvas rendering
   grid[row][col] holds one of the CELL codes below. The SAME array
   drives movement, collision detection, enemy AI and drawing.
   ============================================================ */
const $ = id => document.getElementById(id);
const fmtTime = s => { s = Math.max(0, Math.ceil(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };

const CELL = { EMPTY: 0, WALL: 1, EXIT: 2, COIN: 3, ENEMY: 4, KEY: 5, DOOR: 6 };

/* Legend: # wall  . path  P start  E exit  c coin  T treasure chest (coin cell, worth 50)
           m enemy  k key  D locked door */
const LEVELS = [
  { name: 'Beginner', time: 90, enemyInterval: 0.3, map: [
    '###############',
    '#P..#...c.....#',
    '#.#.#.###.###.#',
    '#.#...#...#...#',
    '#.#####.###.#.#',
    '#c#.....#...#.#',
    '#.#.#####.###.#',
    '#.#...c...#...#',
    '#.#######.#.###',
    '#...T.....#..E#',
    '###############' ] },
  { name: 'Intermediate', time: 150, enemyInterval: 0.3, map: [
    '#################',
    '#P..#..c..#..c..#',
    '#.#.#.###.#.###.#',
    '#.#...#T..#.#...#',
    '#.#####.###.#.###',
    '#...k...#...#...#',
    '###.###.#.#####.#',
    '#c..#...#.#c....#',
    '#.###.###.#.#####',
    '#.#...#.....#...#',
    '#.#.###.#####.#.#',
    '#...c.......D..E#',
    '#################' ] },
  { name: 'Advanced', time: 240, enemyInterval: 0.3, map: [
    '#####################',
    '#P....#..c..#...c...#',
    '#.###.#.###.#.#####.#',
    '#.#...#.#...#..k..#.#',
    '#.#.#####.#######.#.#',
    '#.#...k...#..c..#.#.#',
    '#.#########.###.#.#.#',
    '#.....#...#.#.c.#.#.#',
    '#####.#.#.#.#.###.#.#',
    '#c....#.#.c.#.....#.#',
    '#.#####D#########.#.#',
    '#.#...#.c.......#.#c#',
    '#.#.#.#########.#D###',
    '#.T.#...........#..E#',
    '#####################' ] },
  { name: 'Expert', time: 260, enemyInterval: 0.3, map: [
    '#######################',
    '#P#......c...........c#',
    '#c#########.#.######c.#',
    '#.........#.#...#...k.#',
    '###.#####.#.#.#.#.#####',
    '#.....T.#.#.c.#.#...c.#',
    '#.#..####c###.#######.#',
    '#c#.......#...#.....cD#',
    '#.#########.###.#####.#',
    '#.#.........#...#.#...#',
    '#.#.##.##.###.###.#.###',
    '#.#.#...#.#...#...c.#.#',
    '#.###D..###.###.#####T#',
    '#c..k.#.....#.....c..E#',
    '#######################' ] },
  { name: 'Master', time: 300, enemyInterval: 0.3, map: [
    '#########################',
    '#P..#...#.....#...#.....#',
    '#c#.###k#.#.#...#.###.#.#',
    '#.#...#...#.#...#.#..D#.#',
    '#.###c#####.#####c#.###.#',
    '#...#......c#...#.#.#...#',
    '#.###########.###.#.#.###',
    '#...c.......c.#...#.#c#.#',
    '#.###.#.#.#..##.###.#.#.#',
    '#c#...#...#...c.#..c#...#',
    '#.#.#####.###.###.#.###c#',
    '#.#...c...#...D.#.#.#.#.#',
    '#.#####.#.#.#.#.###.#.#c#',
    '#.....#...#.#.#.#...#.#.#',
    '##.##.#######.#k#.###.#.#',
    '#........Tc..T#...#....E#',
    '#########################' ] }
];

class Maze {
  constructor(levelIndex) {
    const L = LEVELS[levelIndex];
    this.name = L.name;
    this.rows = L.map.length; this.cols = L.map[0].length;
    this.grid = []; this.chests = new Set(); this.enemyStarts = [];
    this.patrols = (typeof PATROLS !== 'undefined' && PATROLS[levelIndex]) || [];   // fixed enemy routes
    this.start = { r: 1, c: 1 }; this.exit = { r: 1, c: 1 };
    const code = { '#': 1, '.': 0, 'P': 0, 'E': 2, 'c': 3, 'T': 3, 'm': 4, 'k': 5, 'D': 6 };
    for (let r = 0; r < this.rows; r++) {
      const row = [];
      for (let c = 0; c < this.cols; c++) {
        const ch = L.map[r][c];
        row.push(code[ch]);                                     // text → number in the 2D array
        if (ch === 'P') this.start = { r, c };
        if (ch === 'E') this.exit = { r, c };
        if (ch === 'T') this.chests.add(r + ',' + c);
      }
      this.grid.push(row);
    }
    this.patrols.forEach(p => { this.enemyStarts.push({ r: p[0][0], c: p[0][1] }); this.grid[p[0][0]][p[0][1]] = CELL.ENEMY; });
  }
  get(r, c) { return (r < 0 || c < 0 || r >= this.rows || c >= this.cols) ? CELL.WALL : this.grid[r][c]; }
  set(r, c, v) { this.grid[r][c] = v; }

  /* Draw the whole maze. `ov` is an optional BFS/DFS overlay:
     {cells:Map('r,c'→type), path:[{r,c}], pathShown:n, head:{r,c}, kind:'bfs'|'dfs'} */
  render(ctx, T, time = 0, ov = null, opts = {}) {
    const W = this.cols * T, H = this.rows * T;
    const bg = ctx.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, '#0a0a28'); bg.addColorStop(1, '#1c0b3c');
    ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
    const edge = Math.max(2, T * 0.12);
    for (let r = 0; r < this.rows; r++) for (let c = 0; c < this.cols; c++) {
      const x = c * T, y = r * T;
      if (this.grid[r][c] === CELL.WALL) {                       // purple brick wall
        ctx.fillStyle = '#2a1a63'; ctx.fillRect(x, y, T, T);
        ctx.fillStyle = '#3d2a8f'; ctx.fillRect(x, y, T, edge);
        ctx.fillStyle = '#170d3d'; ctx.fillRect(x, y + T - edge, T, edge);
        ctx.fillStyle = '#34228a'; ctx.fillRect(x + T * .15, y + T * .45, T * .7, edge);
      } else {                                                    // glowing blue pathway
        ctx.fillStyle = '#0c1f4f'; ctx.fillRect(x, y, T, T);
        ctx.strokeStyle = 'rgba(60,160,255,.45)'; ctx.lineWidth = 1; ctx.strokeRect(x + .5, y + .5, T - 1, T - 1);
        ctx.fillStyle = 'rgba(60,160,255,.07)'; ctx.fillRect(x + T * .2, y + T * .2, T * .6, T * .6);
      }
    }
    if (opts.showPatrols !== false) this.patrols.forEach(p => {                              // faint red lane = where an enemy walks
      ctx.fillStyle = 'rgba(255,60,90,.16)'; p.forEach(([r, c]) => ctx.fillRect(c * T + 2, r * T + 2, T - 4, T - 4));
      ctx.strokeStyle = 'rgba(255,90,120,.55)'; ctx.lineWidth = 1.5; ctx.setLineDash([4, 4]); ctx.beginPath();
      p.forEach(([r, c], i) => { const x = (c + .5) * T, y = (r + .5) * T; i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }); ctx.stroke(); ctx.setLineDash([]);
    });
    if (ov) this.drawOverlay(ctx, T, ov);
    for (let r = 0; r < this.rows; r++) for (let c = 0; c < this.cols; c++) {
      const v = this.grid[r][c], x = c * T, y = r * T, cx = x + T / 2, cy = y + T / 2;
      if (v === CELL.EXIT) drawPortal(ctx, cx, cy, T, time);
      else if (v === CELL.COIN) (this.chests.has(r + ',' + c) ? drawChest(ctx, cx, cy, T, time) : drawCoin(ctx, cx, cy, T, time, r + c));
      else if (v === CELL.KEY) drawKey(ctx, cx, cy, T, time);
      else if (v === CELL.DOOR) drawDoor(ctx, x, y, T);
      else if (v === CELL.ENEMY && !opts.skipEnemies) drawEnemy(ctx, cx, cy, T, time, (r * 7 + c) % 3 + 1);
    }
  }

  drawOverlay(ctx, T, ov) {
    const col = { explore: 'rgba(55,215,255,.38)', visit: 'rgba(190,100,255,.42)', backtrack: 'rgba(255,120,60,.42)' };
    ov.cells.forEach((type, key) => {
      const [r, c] = key.split(',').map(Number);
      ctx.fillStyle = col[type]; ctx.fillRect(c * T + 2, r * T + 2, T - 4, T - 4);
    });
    if (ov.head) { ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.strokeRect(ov.head.c * T + 1, ov.head.r * T + 1, T - 2, T - 2); }
    const n = Math.floor(ov.pathShown || 0);
    if (n > 1) {                                                  // final path in a different colour
      ctx.save();
      ctx.strokeStyle = ov.kind === 'bfs' ? '#ffd23f' : '#ff5dd0';
      ctx.lineWidth = Math.max(3, T * .28); ctx.lineJoin = ctx.lineCap = 'round';
      ctx.shadowColor = ctx.strokeStyle; ctx.shadowBlur = 12;
      ctx.beginPath();
      for (let i = 0; i < n; i++) { const p = ov.path[i], x = (p.c + .5) * T, y = (p.r + .5) * T; i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }
      ctx.stroke(); ctx.restore();
    }
  }
}

/* ---------- sprites drawn with canvas primitives (no image files needed) ---------- */
function dot(ctx, x, y, r, color) { ctx.fillStyle = color; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); }
function rr(ctx, x, y, w, h, r) {                                   // rounded-rectangle path
  r = Math.min(r, w / 2, h / 2); ctx.beginPath(); ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}

function drawCoin(ctx, cx, cy, T, t, s) {
  const bob = Math.sin(t * 4 + s) * T * .05, w = Math.max(.22, Math.abs(Math.cos(t * 3 + s))), R = T * .22;
  ctx.save(); ctx.translate(cx, cy + bob);
  ctx.shadowColor = '#ffd23f'; ctx.shadowBlur = T * .5;
  ctx.fillStyle = '#b8860b'; ctx.beginPath(); ctx.ellipse(0, 0, R * w + 1, R, 0, 0, 7); ctx.fill();   // rim
  ctx.shadowBlur = 0;
  const g = ctx.createLinearGradient(-R, -R, R, R); g.addColorStop(0, '#fff3a0'); g.addColorStop(.5, '#ffd23f'); g.addColorStop(1, '#e09a14');
  ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(0, 0, R * w * .82, R * .82, 0, 0, 7); ctx.fill();
  if (w > .5) { ctx.fillStyle = '#b8860b'; ctx.font = `bold ${Math.round(T * .24)}px Arial`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('$', 0, 1); }
  ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.beginPath(); ctx.ellipse(-R * w * .35, -R * .45, R * w * .15, R * .12, 0, 0, 7); ctx.fill();  // shine
  ctx.restore();
}
function drawChest(ctx, cx, cy, T, t) {
  const w = T * .7, h = T * .5, x = cx - w / 2, y = cy - h / 2 + T * .06;
  ctx.save(); ctx.shadowColor = '#ffd23f'; ctx.shadowBlur = 10 + 5 * Math.sin(t * 4);
  ctx.fillStyle = '#6b3a14'; rr(ctx, x, y + h * .38, w, h * .62, 3); ctx.fill();                      // base
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#8b5a2b'; rr(ctx, x + 1, y + h * .42, w - 2, h * .5, 2); ctx.fill();
  ctx.strokeStyle = '#5a2f0e'; ctx.lineWidth = 1; for (let i = 1; i < 3; i++) { ctx.beginPath(); ctx.moveTo(x + 2, y + h * (.42 + i * .17)); ctx.lineTo(x + w - 2, y + h * (.42 + i * .17)); ctx.stroke(); }
  ctx.fillStyle = '#a8703a'; ctx.beginPath(); ctx.moveTo(x, y + h * .4); ctx.quadraticCurveTo(cx, y - h * .3, x + w, y + h * .4); ctx.closePath(); ctx.fill();   // domed lid
  ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = Math.max(2, T * .06);
  ctx.beginPath(); ctx.moveTo(x + w * .22, y + h * .38); ctx.lineTo(x + w * .22, y + h); ctx.moveTo(x + w * .78, y + h * .38); ctx.lineTo(x + w * .78, y + h); ctx.stroke();      // gold bands
  ctx.fillRect(x, y + h * .36, w, Math.max(2, h * .09));
  ctx.fillStyle = '#ffd23f'; rr(ctx, cx - T * .07, y + h * .3, T * .14, T * .16, 2); ctx.fill();         // lock
  ctx.fillStyle = '#6b3a14'; dot(ctx, cx, y + h * .42, T * .02, '#3a1d08');
  const sp = (Math.sin(t * 5) + 1) / 2; ctx.fillStyle = `rgba(255,255,220,${.4 + .5 * sp})`;                // sparkle
  ctx.fillRect(x + w * .8, y - h * .05, 2, 6); ctx.fillRect(x + w * .8 - 2, y - h * .05 + 2, 6, 2);
  ctx.restore();
}
function drawKey(ctx, cx, cy, T, t) {
  ctx.save(); ctx.translate(cx, cy + Math.sin(t * 3) * T * .05); ctx.rotate(-.5 + Math.sin(t * 2) * .12);
  ctx.shadowColor = '#fff27a'; ctx.shadowBlur = 12;
  const lw = Math.max(2, T * .08); ctx.lineCap = 'round';
  ctx.strokeStyle = '#ffe55c'; ctx.lineWidth = lw;
  ctx.beginPath(); ctx.arc(-T * .2, 0, T * .1, 0, 7); ctx.stroke();                                       // bow
  dot(ctx, -T * .2, 0, T * .035, '#ffe55c');
  ctx.beginPath(); ctx.moveTo(-T * .1, 0); ctx.lineTo(T * .26, 0); ctx.stroke();                          // shaft
  ctx.beginPath(); ctx.moveTo(T * .15, 0); ctx.lineTo(T * .15, T * .12); ctx.moveTo(T * .24, 0); ctx.lineTo(T * .24, T * .09); ctx.stroke();  // teeth
  ctx.shadowBlur = 0; ctx.strokeStyle = '#fff'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(-T * .08, -lw / 3); ctx.lineTo(T * .2, -lw / 3); ctx.stroke();
  ctx.restore();
}
function drawDoor(ctx, x, y, T) {
  ctx.fillStyle = '#2a1408'; ctx.fillRect(x, y, T, T);                                                    // dark frame
  ctx.fillStyle = '#3d3d52'; ctx.beginPath(); ctx.moveTo(x + 1, y + T); ctx.lineTo(x + 1, y + T * .4); ctx.quadraticCurveTo(x + T / 2, y - T * .1, x + T - 1, y + T * .4); ctx.lineTo(x + T - 1, y + T); ctx.fill();   // stone arch
  ctx.fillStyle = '#7a4318'; ctx.beginPath(); ctx.moveTo(x + 3, y + T - 1); ctx.lineTo(x + 3, y + T * .42); ctx.quadraticCurveTo(x + T / 2, y + T * .06, x + T - 3, y + T * .42); ctx.lineTo(x + T - 3, y + T - 1); ctx.fill();   // wood
  ctx.strokeStyle = '#4e2810'; ctx.lineWidth = 1; for (let i = 1; i < 4; i++) { ctx.beginPath(); ctx.moveTo(x + i * T / 4, y + T * .15); ctx.lineTo(x + i * T / 4, y + T - 2); ctx.stroke(); }
  ctx.fillStyle = '#5b5f73'; ctx.fillRect(x + 3, y + T * .5, T - 6, Math.max(2, T * .09)); ctx.fillRect(x + 3, y + T * .78, T - 6, Math.max(2, T * .09));   // iron bands
  ctx.fillStyle = '#ffd23f'; rr(ctx, x + T / 2 - T * .12, y + T * .48, T * .24, T * .22, 2); ctx.fill();   // padlock
  ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = Math.max(1.5, T * .05); ctx.beginPath(); ctx.arc(x + T / 2, y + T * .48, T * .08, Math.PI, 0); ctx.stroke();
  dot(ctx, x + T / 2, y + T * .58, T * .03, '#5a3a00');
}
function drawPortal(ctx, cx, cy, T, t) {
  const g = ctx.createRadialGradient(cx, cy, 1, cx, cy, T * .62);
  g.addColorStop(0, '#f4fff4'); g.addColorStop(.4, '#2dff7a'); g.addColorStop(1, 'rgba(0,255,100,0)');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, T * (.55 + .06 * Math.sin(t * 4)), 0, 7); ctx.fill();
  ctx.save(); ctx.translate(cx, cy); ctx.lineCap = 'round';
  for (let k = 0; k < 3; k++) {                                                                           // swirling arms
    ctx.rotate(t * 2.2 + k * 2.094); ctx.strokeStyle = `rgba(190,255,215,${.9 - k * .2})`; ctx.lineWidth = Math.max(1.5, T * .07);
    ctx.beginPath(); ctx.arc(0, 0, T * (.16 + k * .05), 0, 2.2); ctx.stroke();
  }
  ctx.restore();
  ctx.save(); ctx.strokeStyle = '#8dffb8'; ctx.lineWidth = 2; ctx.setLineDash([T * .12, T * .1]); ctx.lineDashOffset = -t * 20;
  ctx.beginPath(); ctx.arc(cx, cy, T * .4, 0, 7); ctx.stroke(); ctx.restore();
  dot(ctx, cx, cy, T * .06, '#fff');
}

/* Enemies: three kinds picked by id → 0 one-eyed slime, 1 horned demon, 2 ghost */
function drawEnemy(ctx, cx, cy, T, t, id) {
  const kind = id % 3, ph = id * 1.7, sq = 1 + Math.sin(t * 6 + ph) * .07;
  ctx.save();
  if (kind === 2) ctx.translate(cx, cy + Math.sin(t * 3 + ph) * T * .07 - T * .02); else ctx.translate(cx, cy + T * .05);
  ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.beginPath(); ctx.ellipse(0, T * (kind === 2 ? .42 : .3), T * .24, T * .06, 0, 0, 7); ctx.fill();
  if (kind === 1) drawDemon(ctx, T, t, ph, sq); else if (kind === 2) drawGhost(ctx, T, t, ph); else drawSlime(ctx, T, t, ph, sq);
  ctx.restore();
}
function drawDemon(ctx, T, t, ph, sq) {
  ctx.scale(1 / sq, sq);
  ctx.shadowColor = '#ff2a55'; ctx.shadowBlur = T * .4;
  ctx.fillStyle = '#e0244f'; ctx.beginPath(); ctx.arc(0, -T * .02, T * .3, Math.PI * .95, Math.PI * .05, false);   // round head/body
  ctx.lineTo(T * .27, T * .2); ctx.quadraticCurveTo(0, T * .3, -T * .27, T * .2); ctx.closePath(); ctx.fill(); ctx.shadowBlur = 0;
  ctx.fillStyle = '#fff1d6'; for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(s * T * .12, -T * .24); ctx.quadraticCurveTo(s * T * .3, -T * .3, s * T * .26, -T * .46); ctx.quadraticCurveTo(s * T * .16, -T * .34, s * T * .06, -T * .28); ctx.fill(); }  // horns
  ctx.fillStyle = '#a81238'; ctx.beginPath(); ctx.ellipse(0, T * .1, T * .2, T * .12, 0, 0, 7); ctx.fill();          // belly shade
  ctx.fillStyle = '#ffe14a'; for (const s of [-1, 1]) { ctx.beginPath(); ctx.ellipse(s * T * .11, -T * .06, T * .07, T * .06, s * -.3, 0, 7); ctx.fill(); }   // eyes
  ctx.fillStyle = '#220'; for (const s of [-1, 1]) dot(ctx, s * T * .1, -T * .05, T * .025, '#220');
  ctx.strokeStyle = '#220'; ctx.lineWidth = Math.max(1.5, T * .045);
  ctx.beginPath(); ctx.moveTo(-T * .19, -T * .16); ctx.lineTo(-T * .04, -T * .1); ctx.moveTo(T * .19, -T * .16); ctx.lineTo(T * .04, -T * .1); ctx.stroke();   // angry brows
  ctx.fillStyle = '#3a0010'; ctx.beginPath(); ctx.arc(0, T * .08, T * .1, 0, Math.PI); ctx.fill();                  // mouth
  ctx.fillStyle = '#fff'; for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(s * T * .08 - T * .025, T * .08); ctx.lineTo(s * T * .08 + T * .025, T * .08); ctx.lineTo(s * T * .08, T * .14); ctx.fill(); }   // fangs
  ctx.fillStyle = '#b0113a'; const fl = Math.sin(t * 8 + ph) * T * .02; ctx.fillRect(-T * .2, T * .2 + fl, T * .12, T * .08); ctx.fillRect(T * .08, T * .2 - fl, T * .12, T * .08);   // feet
}
function drawGhost(ctx, T, t, ph) {
  ctx.shadowColor = '#b06bff'; ctx.shadowBlur = T * .5;
  const g = ctx.createLinearGradient(0, -T * .32, 0, T * .3); g.addColorStop(0, '#d9c2ff'); g.addColorStop(1, '#8e3fff');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, -T * .05, T * .29, Math.PI, 0); ctx.lineTo(T * .29, T * .3);
  const n = 4, w = T * .58 / n;
  for (let i = 0; i < n; i++) { const x1 = T * .29 - i * w, x2 = x1 - w, dip = Math.sin(t * 6 + i + ph) * T * .03; ctx.quadraticCurveTo(x1 - w / 2, T * (.4 + (i % 2 ? .05 : -.02)) + dip, x2, T * .3); }
  ctx.closePath(); ctx.fill(); ctx.shadowBlur = 0;
  ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.beginPath(); ctx.ellipse(-T * .13, -T * .18, T * .07, T * .04, -.5, 0, 7); ctx.fill();
  ctx.fillStyle = '#12002e'; for (const s of [-1, 1]) { ctx.beginPath(); ctx.ellipse(s * T * .11, -T * .06, T * .06, T * .08, 0, 0, 7); ctx.fill(); }
  ctx.fillStyle = '#ff5dd0'; for (const s of [-1, 1]) dot(ctx, s * T * .11, -T * .06, T * .02, '#ff5dd0');
  ctx.fillStyle = '#12002e'; ctx.beginPath(); ctx.ellipse(0, T * .1, T * .06, T * (.06 + .02 * Math.sin(t * 5 + ph)), 0, 0, 7); ctx.fill();   // wailing mouth
  ctx.fillStyle = '#c9a3ff'; ctx.beginPath(); ctx.ellipse(-T * .3, T * .08 + Math.sin(t * 4 + ph) * T * .03, T * .06, T * .1, .5, 0, 7); ctx.ellipse(T * .3, T * .08 - Math.sin(t * 4 + ph) * T * .03, T * .06, T * .1, -.5, 0, 7); ctx.fill();   // arms
}
function drawSlime(ctx, T, t, ph, sq) {
  ctx.scale(sq * 1.05, 1 / sq);
  ctx.shadowColor = '#2dffb8'; ctx.shadowBlur = T * .4;
  const g = ctx.createLinearGradient(0, -T * .3, 0, T * .3); g.addColorStop(0, '#6bffd0'); g.addColorStop(1, '#10a77a');
  ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(-T * .34, T * .26); ctx.bezierCurveTo(-T * .38, -T * .12, -T * .2, -T * .32, 0, -T * .32);
  ctx.bezierCurveTo(T * .2, -T * .32, T * .38, -T * .12, T * .34, T * .26); ctx.quadraticCurveTo(0, T * .34, -T * .34, T * .26); ctx.fill(); ctx.shadowBlur = 0;
  ctx.fillStyle = '#0a7d5b'; for (const x of [-.2, 0, .2]) { ctx.beginPath(); ctx.moveTo(T * (x - .05), -T * .29); ctx.lineTo(T * x, -T * .42); ctx.lineTo(T * (x + .05), -T * .3); ctx.fill(); }   // spikes
  dot(ctx, -T * .2, -T * .15, T * .04, 'rgba(255,255,255,.5)');
  dot(ctx, 0, -T * .05, T * .15, '#fff'); dot(ctx, Math.sin(t * 2 + ph) * T * .04, -T * .04, T * .08, '#d0002f'); dot(ctx, Math.sin(t * 2 + ph) * T * .04, -T * .04, T * .035, '#000');  // big eye
  ctx.strokeStyle = '#064d38'; ctx.lineWidth = Math.max(1.5, T * .04); ctx.beginPath(); ctx.arc(0, T * .12, T * .1, .15, Math.PI - .15); ctx.stroke();  // grin
  ctx.fillStyle = '#fff'; for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(s * T * .06 - T * .02, T * .17); ctx.lineTo(s * T * .06 + T * .02, T * .17); ctx.lineTo(s * T * .06, T * .22); ctx.fill(); }
}
