/* ============================================================
   GAME – state machine, game loop, input, enemies, HUD.
   States: idle | playing | paused | transition | over
   DSA used here: 2D array (collision), Stack (undo), Queue (enemy
   turns), BFS (hint), patrolling enemies, DFS (visualisation).
   ============================================================ */
class Game {
  constructor(canvas, hooks) {
    this.canvas = canvas; this.ctx = canvas.getContext('2d'); this.hooks = hooks;
    this.state = 'idle'; this.time = 0; this.T = 24; this.maze = null; this.player = null;
    this.particles = []; this.viz = null; this.enemies = []; this.enemyQueue = new Queue(); this.enemyLog = [];
    this.lastMove = 0; this.lastFrame = performance.now(); this.playerName = 'Player';
    this.bindInput();
    window.addEventListener('resize', () => this.resize());
    requestAnimationFrame(t => this.loop(t));
  }

  /* ---------- level / game flow ---------- */
  start(levelIndex = 0) { this.score = 0; this.lives = 3; this.levelsCompleted = 0; this.totalTime = 0; this.loadLevel(levelIndex); }

  loadLevel(i) {
    this.levelIndex = i; this.levelStart = { score: this.score, lives: this.lives };
    this.maze = new Maze(i); this.player = new Player(this.maze.start);
    this.timeLeft = LEVELS[i].time; this.viz = null; this.particles = [];
    this.enemies = []; this.enemyQueue = new Queue(); this.enemyLog = []; this.enemyClock = 0;
    this.maze.enemyStarts.forEach((p, k) => {
      this.enemies.push({ id: k + 1, r: p.r, c: p.c, drawR: p.r, drawC: p.c, patrol: this.maze.patrols[k], idx: 0, dir: 1 });
      this.enemyQueue.enqueue(k + 1);                         // QUEUE: every enemy joins the turn line
    });
    this.state = 'playing'; $('pause-overlay').classList.add('hidden');
    this.resize(); this.updateHUD(); this.toast(`LEVEL ${i + 1}: ${LEVELS[i].name}`);
  }
  restartLevel() { if (!this.maze) return; this.score = this.levelStart.score; this.lives = this.levelStart.lives; this.loadLevel(this.levelIndex); }
  quit() { this.state = 'idle'; }
  pause() { if (this.state === 'playing') { this.state = 'paused'; $('pause-overlay').classList.remove('hidden'); } }
  resume() { if (this.state === 'paused') { this.state = 'playing'; $('pause-overlay').classList.add('hidden'); } }
  togglePause() { this.state === 'paused' ? this.resume() : this.pause(); }

  levelComplete() {
    this.state = 'transition';
    this.totalTime += LEVELS[this.levelIndex].time - this.timeLeft;
    const bonus = 100 + Math.floor(this.timeLeft) * 2;        // time bonus
    this.score += bonus; this.levelsCompleted++;
    Sound.play('win'); this.burst(this.player.r, this.player.c, '#2dff7a', 40);
    Progress.unlock(this.levelIndex + 2);
    if (this.levelIndex >= LEVELS.length - 1) { setTimeout(() => { if (this.state === 'transition') this.finish(true); }, 900); return; }
    this.toast(`LEVEL COMPLETE!  +${bonus}`, 1600);
    setTimeout(() => { if (this.state === 'transition') this.loadLevel(this.levelIndex + 1); }, 1600);
  }
  gameOver(reason) { Sound.play('lose'); this.finish(false, reason); }
  finish(victory, reason) {
    const time = Math.round(this.totalTime + (victory ? 0 : LEVELS[this.levelIndex].time - this.timeLeft));
    this.state = 'over';
    Leaderboard.add({ name: this.playerName, score: this.score, levels: this.levelsCompleted, time, date: new Date().toLocaleDateString() });
    Progress.setBest(this.score);
    const info = { score: this.score, levels: this.levelsCompleted, time, reason };
    victory ? this.hooks.onVictory(info) : this.hooks.onGameOver(info);
  }

  /* ---------- input ---------- */
  bindInput() {
    const map = { ArrowUp: [-1, 0], w: [-1, 0], W: [-1, 0], ArrowDown: [1, 0], s: [1, 0], S: [1, 0],
                  ArrowLeft: [0, -1], a: [0, -1], A: [0, -1], ArrowRight: [0, 1], d: [0, 1], D: [0, 1] };
    window.addEventListener('keydown', e => {
      if (!$('screen-game').classList.contains('active')) return;
      if (map[e.key]) { e.preventDefault(); this.movePlayer(...map[e.key]); }
      else if (['p', 'P', 'Escape'].includes(e.key)) this.togglePause();
      else if (['u', 'U', 'z', 'Z'].includes(e.key)) this.undo();
    });
    document.querySelectorAll('.dpad-btn').forEach(b => {
      const [dr, dc] = b.dataset.dir.split(',').map(Number); let iv = null;
      b.addEventListener('pointerdown', e => { e.preventDefault(); this.movePlayer(dr, dc); clearInterval(iv); iv = setInterval(() => this.movePlayer(dr, dc), 130); });
      ['pointerup', 'pointerleave', 'pointercancel'].forEach(ev => b.addEventListener(ev, () => clearInterval(iv)));
    });
  }

  /* ---------- player actions ---------- */
  movePlayer(dr, dc) {
    if (this.state !== 'playing') return;
    const now = performance.now(); if (now - this.lastMove < 95) return; this.lastMove = now;
    const p = this.player, m = this.maze, nr = p.r + dr, nc = p.c + dc, v = m.get(nr, nc);
    p.facing = { dr, dc };
    if (v === CELL.WALL) { Sound.play('bump'); return; }                // 2D-array collision: walls block
    if (v === CELL.ENEMY) { this.hurtPlayer(); return; }
    if (v === CELL.DOOR) {
      if (p.keys <= 0) { this.toast('🔒 Locked! Find a key first.'); Sound.play('bump'); return; }
      p.keys--; m.set(nr, nc, CELL.EMPTY); Sound.play('door'); this.burst(nr, nc, '#ffd23f', 18); this.toast('Door unlocked!');
    }
    p.moveTo(nr, nc); this.viz = null; Sound.play('move');             // STACK push happens inside moveTo
    const cell = m.get(nr, nc);
    if (cell === CELL.COIN) {
      const chest = m.chests.has(nr + ',' + nc); this.score += chest ? 50 : 10; m.set(nr, nc, CELL.EMPTY);
      Sound.play('coin'); this.burst(nr, nc, '#ffd23f', chest ? 24 : 12); if (chest) this.toast('Treasure chest! +50');
    } else if (cell === CELL.KEY) {
      p.keys++; this.score += 25; m.set(nr, nc, CELL.EMPTY); Sound.play('key'); this.burst(nr, nc, '#fff27a', 16); this.toast('Key collected! 🗝');
    } else if (cell === CELL.EXIT) this.levelComplete();
  }

  undo() {
    if (this.state !== 'playing') return;
    const prev = this.player.history.peek();                           // STACK peek: where would we go?
    if (!prev) { this.toast('Nothing to undo (stack is empty)'); return; }
    if (this.maze.get(prev.r, prev.c) === CELL.ENEMY) { this.toast('An enemy is blocking that cell!'); return; }
    this.player.undo();                                                // STACK pop: restore previous position
    this.score = Math.max(0, this.score - 5); this.viz = null; Sound.play('undo');
    this.toast('Undo (−5 pts)  · stack size: ' + this.player.history.size());
  }

  hurtPlayer() {
    const p = this.player; if (p.invuln > 0 || this.state !== 'playing') return;
    p.invuln = 1.5; this.lives--; Sound.play('hit'); this.burst(p.r, p.c, '#ff3b6b', 24);
    this.canvas.classList.add('shake'); setTimeout(() => this.canvas.classList.remove('shake'), 350);
    this.toast('Ouch! −1 life');
    if (this.lives <= 0) this.gameOver('You were caught by the enemies!');
  }

  /* ---------- enemies: QUEUE-based round-robin scheduling ---------- */
  enemyTurn() {
    const id = this.enemyQueue.dequeue();                 // FIFO: the enemy that waited longest acts
    const e = this.enemies.find(x => x.id === id);
    const msg = this.moveEnemy(e);
    this.enemyQueue.enqueue(id);                          // then it goes to the back of the line
    this.enemyLog.unshift(`dequeue E${id} → ${msg} → enqueue E${id}`);
    if (this.enemyLog.length > 8) this.enemyLog.pop();
  }
  moveEnemy(e) {                                          // PATROL: walk a fixed corridor back and forth
    const g = this.maze.grid, p = this.player, pat = e.patrol;
    if (!pat || pat.length < 2) return 'stands guard';
    if (e.idx + e.dir < 0 || e.idx + e.dir >= pat.length) e.dir = -e.dir;     // reached an end → turn around
    const [nr, nc] = pat[e.idx + e.dir];
    if (nr === p.r && nc === p.c) { e.dir = -e.dir; this.hurtPlayer(); return 'bumps into player'; }
    if (g[nr][nc] !== CELL.EMPTY) { e.dir = -e.dir; return 'turns around'; }
    g[e.r][e.c] = CELL.EMPTY; e.idx += e.dir; e.r = nr; e.c = nc; g[nr][nc] = CELL.ENEMY;   // keep the 2D array in sync
    return `patrols to (${e.r},${e.c})`;
  }

  /* ---------- BFS / DFS visualisation on the game board ---------- */
  runBFS() {
    if (this.state !== 'playing') return;
    const p = this.player, res = bfs(this.maze.grid, { r: p.r, c: p.c }, this.maze.exit, v => v !== CELL.WALL);
    this.viz = this.makeViz('bfs', res.explored.map(e => ({ r: e.r, c: e.c, type: 'visit' })), res.path);
    this.toast(`BFS: shortest path = ${res.path.length - 1} steps · explored ${res.explored.length} cells`, 3500);
  }
  runDFS() {
    if (this.state !== 'playing') return;
    const p = this.player, res = dfs(this.maze.grid, { r: p.r, c: p.c }, this.maze.exit, v => v !== CELL.WALL);
    const back = res.events.filter(e => e.type === 'backtrack').length;
    this.viz = this.makeViz('dfs', res.events, res.path);
    this.toast(`DFS: found a path of ${res.path.length - 1} steps (not always shortest) · ${back} backtracks`, 3500);
  }
  /* WAY OUT: replays the pre-solved key/door route (see walkthrough.js) from the START of the level
     and tells the player which stage comes next. Enemies are ignored by the solver. */
  runWayOut() {
    if (this.state !== 'playing') return;
    const W = Guide.walk(this.levelIndex + 1);
    this.viz = this.makeViz('bfs', [], W.route.map(([r, c]) => ({ r, c })));
    this.viz.pathShown = 0;
    const p = this.player, here = W.route.findIndex(([r, c]) => r === p.r && c === p.c);
    const next = W.stages.find(s => s.to > Math.max(0, here));
    this.toast(next ? `WAY OUT · ${next.title.replace(/^Stage \d+: /, 'next: ')} — see the gold line` : 'WAY OUT: just reach the portal!', 4500);
  }
  makeViz(kind, events, path) { return { kind, events, idx: 0, cells: new Map(), path, pathShown: 0, head: null, acc: 0, doneAt: null }; }
  advanceViz(dt) {
    const v = this.viz; v.acc += dt * 80;
    while (v.acc >= 1 && v.idx < v.events.length) {
      const e = v.events[v.idx++]; v.acc--;
      v.cells.set(e.r + ',' + e.c, e.type === 'backtrack' ? 'backtrack' : (v.kind === 'bfs' ? 'explore' : 'visit'));
      v.head = e.type === 'backtrack' ? null : { r: e.r, c: e.c };
    }
    if (v.idx >= v.events.length) {
      v.head = null;
      if (v.pathShown < v.path.length) v.pathShown = Math.min(v.path.length, v.pathShown + dt * 45);
      else if (v.doneAt === null) v.doneAt = this.time;
      else if (this.time - v.doneAt > 6) this.viz = null;
    }
  }

  /* ---------- loop / drawing ---------- */
  resize() {
    if (!this.maze) return;
    const maxW = this.canvas.parentElement.clientWidth || 600, maxH = Math.max(260, window.innerHeight * 0.6);
    this.T = Math.max(10, Math.floor(Math.min(maxW / this.maze.cols, maxH / this.maze.rows)));
    this.canvas.width = this.maze.cols * this.T; this.canvas.height = this.maze.rows * this.T;
  }
  loop(now) {
    const dt = Math.min(0.05, (now - this.lastFrame) / 1000); this.lastFrame = now; this.time += dt;
    if (this.maze && $('screen-game').classList.contains('active')) { this.update(dt); this.draw(); }
    requestAnimationFrame(t => this.loop(t));
  }
  update(dt) {
    const k = 1 - Math.exp(-dt * 20), p = this.player;
    p.drawR += (p.r - p.drawR) * k; p.drawC += (p.c - p.drawC) * k;
    this.enemies.forEach(e => { e.drawR += (e.r - e.drawR) * k; e.drawC += (e.c - e.drawC) * k; });
    this.particles = this.particles.filter(q => (q.life -= dt) > 0);
    this.particles.forEach(q => { q.x += q.vx * dt; q.y += q.vy * dt; q.vy += 120 * dt; });
    if (this.viz) this.advanceViz(dt);
    if (this.state !== 'playing') return;
    this.timeLeft -= dt; p.invuln = Math.max(0, p.invuln - dt);
    if (this.timeLeft <= 0) { this.timeLeft = 0; this.gameOver("Time's up!"); return; }
    if (this.enemies.length) {
      this.enemyClock += dt;
      if (this.enemyClock >= LEVELS[this.levelIndex].enemyInterval) { this.enemyClock = 0; this.enemyTurn(); }
    }
    this.updateHUD();
  }
  draw() {
    const ctx = this.ctx, T = this.T, t = this.time;
    this.maze.render(ctx, T, t, this.viz, { skipEnemies: true });
    this.enemies.forEach(e => drawEnemy(ctx, (e.drawC + .5) * T, (e.drawR + .5) * T, T, t, e.id));
    this.player.draw(ctx, T, t);
    this.particles.forEach(q => { ctx.globalAlpha = Math.max(0, q.life / q.max); dot(ctx, q.x, q.y, q.size, q.color); });
    ctx.globalAlpha = 1;
  }
  burst(r, c, color, n) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * 6.283, s = 40 + Math.random() * 110, life = .5 + Math.random() * .5;
      this.particles.push({ x: (c + .5) * this.T, y: (r + .5) * this.T, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 30, life, max: life, size: 1.5 + Math.random() * 2.5, color });
    }
  }
  updateHUD() {
    $('hud-lives').textContent = '❤'.repeat(Math.max(0, this.lives)) + '🖤'.repeat(Math.max(0, 3 - this.lives));
    $('hud-score').textContent = this.score; $('hud-level').textContent = this.levelIndex + 1;
    $('hud-time').textContent = fmtTime(this.timeLeft); $('hud-keys').textContent = this.player.keys;
    $('hud-time').classList.toggle('low', this.timeLeft < 15);
  }
  toast(msg, ms = 1800) {
    const t = $('toast'); t.textContent = msg; t.classList.add('show');
    clearTimeout(this._tt); this._tt = setTimeout(() => t.classList.remove('show'), ms);
  }
}
