/* ============================================================
   GUIDE – "Way Out" walkthrough screen + character gallery.
   Uses the pre-solved routes in walkthrough.js and the same
   Maze.render() / sprite functions as the real game.
   ============================================================ */
const Guide = {
  cur: 0, mode: 'short', shown: 0, raf: null, maze: null, T: 20,

  /* route data for a level (1-based) in the chosen mode */
  walk(n, mode = this.mode) {
    const base = WALKTHROUGH[n - 1];
    if (mode !== 'max') return base;
    const M = WALKTHROUGH_MAX[n - 1];
    const lane = M.laneSteps ? ` The route crosses an enemy lane for ${M.laneSteps} step${M.laneSteps === 1 ? '' : 's'}: wait until the enemy has walked away, then dash across.` : ' It never touches an enemy lane.';
    return Object.assign({}, base, M, { tip: `Max score: collects all ${M.allCoins} coins and ${M.allChests} chest${M.allChests === 1 ? '' : 's'} (+${M.bonusPts} points) plus every key.${lane} It is ${M.total - base.total} steps longer than the shortest route, so watch the ${fmtTime(base.time)} timer.` });
  },

  show(n) {
    this.cur = n; const W = this.walk(n);
    $('wo-mode').querySelectorAll('button').forEach(b => { b.classList.toggle('active', b.dataset.mode === this.mode); b.onclick = () => { this.mode = b.dataset.mode; this.show(this.cur); }; });
    $('wo-tabs').innerHTML = WALKTHROUGH.map(w => `<button class="btn small ${w.level === n ? 'active' : ''}" data-n="${w.level}">${w.level} · ${w.name}</button>`).join('');
    $('wo-tabs').querySelectorAll('button').forEach(b => b.onclick = () => this.show(+b.dataset.n));
    $('wo-title').textContent = `Level ${W.level}: ${W.name} — ${W.total} steps · ${W.keys} key${W.keys === 1 ? '' : 's'} · ${W.doors} door${W.doors === 1 ? '' : 's'} · ${fmtTime(W.time)} time limit${this.mode === 'max' ? ` · ${W.coins}/${W.allCoins} coins · ${W.chests}/${W.allChests} chests` : ''}`;
    $('wo-tip').textContent = W.tip;
    $('wo-stages').innerHTML = W.stages.map((s, i) => `
      <div class="card wo-stage"><div class="wo-num">${i + 1}</div><div>
        <b>${s.title.replace(/^Stage \d+: /, '')}</b> <span class="muted">(${s.steps} steps${s.coins ? ' · passes ' + s.coins + ' coin' + (s.coins > 1 ? 's' : '') : ''}${s.chests ? ' · ' + s.chests + ' chest' : ''})</span>
        <p>${s.goal}</p>
        <p class="wo-moves">${s.moves.map(m => { const [d, k] = m.split(' '); return `<span class="mv">${{ Up: '⬆', Down: '⬇', Left: '⬅', Right: '➡' }[d]} ${d} ${k}</span>`; }).join('')}</p>
      </div></div>`).join('');
    this.maze = new Maze(n - 1);
    const cv = $('wo-canvas'), maxW = Math.min(window.innerWidth - 50, 700);
    this.T = Math.max(10, Math.min(26, Math.floor(maxW / this.maze.cols)));
    cv.width = this.maze.cols * this.T; cv.height = this.maze.rows * this.T;
    $('wo-replay').onclick = () => { this.shown = 0; };
    $('wo-play').onclick = () => startGame(n);
    this.shown = 0; this.loop();
  },

  loop() {
    cancelAnimationFrame(this.raf);
    const step = () => {
      if (!$('screen-wayout').classList.contains('active')) return;
      const W = this.walk(this.cur), ctx = $('wo-canvas').getContext('2d'), T = this.T, t = performance.now() / 1000;
      this.shown = Math.min(W.route.length, this.shown + 0.6);
      const ov = { cells: new Map(), path: W.route.map(([r, c]) => ({ r, c })), pathShown: this.shown, kind: 'bfs', head: null };
      this.maze.render(ctx, T, t, ov, {});
      const k = Math.floor(this.shown);
      W.stages.forEach((s, i) => {                            // numbered stage markers at each key / door / exit
        if (s.to > k) return; const [r, c] = W.route[s.to], x = (c + .5) * T, y = (r + .5) * T;
        dot(ctx, x, y, T * .36, '#ff5dd0'); ctx.fillStyle = '#fff'; ctx.font = `bold ${Math.round(T * .45)}px Arial`;
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(i + 1, x, y + 1);
      });
      const hd = W.route[Math.max(0, k - 1)]; const pl = new Player({ r: hd[0], c: hd[1] }); pl.draw(ctx, T, t);   // walking hero
      this.raf = requestAnimationFrame(step);
    };
    this.raf = requestAnimationFrame(step);
  },

  gallery() {
    cancelAnimationFrame(this.graf);
    const cv = $('gallery-canvas'), ctx = cv.getContext('2d'), T = 56;
    const items = [
      ['YOU', (x, y, t) => { const p = new Player({ r: 0, c: 0 }); p.facing = { dr: 1, dc: 0 }; ctx.save(); ctx.translate(x - T / 2, y - T / 2); p.draw(ctx, T, t); ctx.restore(); }],
      ['Slime', (x, y, t) => drawEnemy(ctx, x, y, T, t, 3)],
      ['Demon', (x, y, t) => drawEnemy(ctx, x, y, T, t, 1)],
      ['Ghost', (x, y, t) => drawEnemy(ctx, x, y, T, t, 2)],
      ['Coin +10', (x, y, t) => drawCoin(ctx, x, y, T, t, 0)],
      ['Chest +50', (x, y, t) => drawChest(ctx, x, y, T, t)],
      ['Key +25', (x, y, t) => drawKey(ctx, x, y, T, t)],
      ['Door', (x, y) => drawDoor(ctx, x - T / 2, y - T / 2, T)],
      ['Exit', (x, y, t) => drawPortal(ctx, x, y, T, t)]
    ];
    const step = () => {
      if (!$('screen-howto').classList.contains('active')) return;
      const t = performance.now() / 1000, w = cv.width / items.length;
      ctx.fillStyle = '#0c1f4f'; ctx.fillRect(0, 0, cv.width, cv.height);
      items.forEach(([name, fn], i) => {
        const x = w * i + w / 2, y = 105;
        ctx.fillStyle = 'rgba(60,160,255,.12)'; ctx.fillRect(x - T * .7, y - T * .7, T * 1.4, T * 1.4);
        fn(x, y, t);
        ctx.fillStyle = i < 4 ? (i ? '#ff8aa8' : '#37d7ff') : '#ffd23f'; ctx.font = 'bold 13px Arial'; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic'; ctx.fillText(name, x, 195);
      });
      ctx.fillStyle = '#c9ccf5'; ctx.font = '12px Arial';
      ctx.fillText('Touching an enemy costs a life. Each one patrols its own red lane and never chases you.', cv.width / 2, 230);
      this.graf = requestAnimationFrame(step);
    };
    this.graf = requestAnimationFrame(step);
  }
};
