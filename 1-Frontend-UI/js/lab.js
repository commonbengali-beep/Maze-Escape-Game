/* ============================================================
   DSA LAB – ALGORITHM VISUALIZER
   Every panel runs the REAL classes/functions from stack.js,
   queue.js, bfs.js, dfs.js and leaderboard.js – nothing is faked.
   ============================================================ */
const Lab = {
  stack: new Stack(), queue: new Queue(), qCount: 0, timers: {}, sortVals: [],

  init() {
    document.querySelectorAll('#lab-tabs button').forEach(b => b.onclick = () => this.showPanel(b.dataset.panel));
    $('array-level').onchange = $('array-reset').onclick = () => this.renderArray();

    // ----- Stack -----
    $('stack-push').onclick = () => {
      const v = { r: 1 + Math.floor(Math.random() * 9), c: 1 + Math.floor(Math.random() * 9) };
      this.stack.push(v); this.op('stack', `push((${v.r},${v.c}))  → size = ${this.stack.size()}`); this.renderStack();
    };
    $('stack-pop').onclick = () => {
      const v = this.stack.pop();
      this.op('stack', v ? `pop() → (${v.r},${v.c})  — previous position restored` : 'pop() on empty stack → UNDERFLOW (nothing to undo)'); this.renderStack();
    };
    $('stack-peek').onclick = () => { const v = this.stack.peek(); this.op('stack', v ? `peek() → (${v.r},${v.c})  (top, not removed)` : 'peek() → stack is empty'); };
    $('stack-load').onclick = () => {
      this.stack = new Stack(); if (game.player) game.player.history.toArray().forEach(x => this.stack.push(x));
      this.op('stack', `Loaded ${this.stack.size()} moves from the live game`); this.renderStack();
    };
    $('stack-reset').onclick = () => { this.stack = new Stack(); this.op('stack', '—'); this.renderStack(); };

    // ----- Queue -----
    $('queue-enq').onclick = () => { const id = 'E' + (++this.qCount); this.queue.enqueue(id); this.op('queue', `enqueue(${id}) → joins the REAR`); this.renderQueue(); };
    $('queue-deq').onclick = () => { const x = this.queue.dequeue(); this.op('queue', x ? `dequeue() → ${x} (came from the FRONT)` : 'dequeue() on empty queue → UNDERFLOW'); this.renderQueue(); };
    $('queue-front').onclick = () => { const x = this.queue.front(); this.op('queue', x ? `front() → ${x} (not removed)` : 'front() → queue is empty'); };
    $('queue-turn').onclick = () => {
      if (this.queue.isEmpty()) { this.op('queue', 'Queue is empty – enqueue some enemies first'); return; }
      const x = this.queue.dequeue(); this.queue.enqueue(x);
      this.op('queue', `Turn: dequeue ${x} → ${x} moves → enqueue ${x} (back of the line)`); this.renderQueue();
    };
    $('queue-load').onclick = () => {
      this.queue = new Queue(); if (game.enemyQueue) game.enemyQueue.toArray().forEach(id => this.queue.enqueue('E' + id));
      this.qCount = Math.max(this.qCount, this.queue.size());
      this.op('queue', game.enemyLog[0] || 'Loaded the live game queue (no turns played yet)'); this.renderQueue();
    };
    $('queue-reset').onclick = () => { this.queue = new Queue(); this.qCount = 0; this.op('queue', '—'); this.renderQueue(); };

    // ----- BFS / DFS / Sort -----
    ['bfs', 'dfs'].forEach(k => {
      $(k + '-run').onclick = () => this.runSearch(k);
      $(k + '-reset').onclick = () => this.resetSearch(k);
      $(k + '-level').onchange = () => this.resetSearch(k);
    });
    $('sort-run').onclick = () => this.runSort();
    $('sort-reset').onclick = () => this.sortInit();
  },

  op(name, text) { $(name + '-op').textContent = text; },
  refresh() { this.renderArray(); this.renderStack(); this.renderQueue(); this.resetSearch('bfs'); this.resetSearch('dfs'); this.sortInit(); },
  showPanel(id) {
    document.querySelectorAll('#lab-tabs button').forEach(b => b.classList.toggle('active', b.dataset.panel === id));
    document.querySelectorAll('.panel').forEach(p => p.classList.toggle('active', p.id === 'panel-' + id));
  },

  /* ----- Panel 1: 2D array ----- */
  renderArray() {
    const lvl = +$('array-level').value, m = new Maze(lvl), names = ['empty path', 'wall', 'exit', 'coin', 'enemy', 'key', 'locked door'];
    const live = game.maze && game.levelIndex === lvl && game.state !== 'idle' ? game.player : null;
    let h = '<table class="matrix">';
    for (let r = 0; r < m.rows; r++) {
      h += '<tr>';
      for (let c = 0; c < m.cols; c++) h += `<td class="m${m.grid[r][c]}${live && live.r === r && live.c === c ? ' me' : ''}" data-r="${r}" data-c="${c}">${m.grid[r][c]}</td>`;
      h += '</tr>';
    }
    $('array-visual').innerHTML = h + '</table>';
    $('array-visual').onclick = e => {
      const td = e.target.closest('td'); if (!td) return;
      const r = +td.dataset.r, c = +td.dataset.c;
      this.op('array', `grid[${r}][${c}] = ${m.grid[r][c]}  (${names[m.grid[r][c]]})`);
    };
    this.op('array', `Level ${lvl + 1}: ${m.rows} rows × ${m.cols} columns — click a cell to read it`);
  },

  /* ----- Panel 2 & 3 visuals ----- */
  renderStack() {
    const items = this.stack.toArray().reverse();
    $('stack-visual').innerHTML = items.length
      ? items.map((v, i) => `<div class="item${i === 0 ? ' top' : ''}">(${v.r},${v.c})${i === 0 ? '  ← TOP' : ''}</div>`).join('') + '<div class="muted">BOTTOM</div>'
      : '<div class="muted">[ empty stack ]</div>';
  },
  renderQueue() {
    const items = this.queue.toArray();
    $('queue-visual').innerHTML = items.length
      ? '<span class="tag">FRONT →</span>' + items.map(x => `<div class="item">${x}</div>`).join('') + '<span class="tag">← REAR</span>'
      : '<div class="muted">[ empty queue ]</div>';
  },

  /* ----- Panels 4 & 5: animated BFS / DFS ----- */
  sizeCanvas(k, m) {
    const cv = $(k + '-canvas'), T = Math.max(10, Math.min(26, Math.floor(Math.min(window.innerWidth - 60, 640) / m.cols)));
    cv.width = m.cols * T; cv.height = m.rows * T; return { cv, T };
  },
  resetSearch(k) {
    clearInterval(this.timers[k]);
    const m = new Maze(+$(k + '-level').value), { cv, T } = this.sizeCanvas(k, m);
    m.render(cv.getContext('2d'), T, 0, null, {}); this.op(k, '—');
  },
  runSearch(k) {
    clearInterval(this.timers[k]);
    const m = new Maze(+$(k + '-level').value), { cv, T } = this.sizeCanvas(k, m), ctx = cv.getContext('2d');
    const res = k === 'bfs' ? bfs(m.grid, m.start, m.exit, v => v !== CELL.WALL) : dfs(m.grid, m.start, m.exit, v => v !== CELL.WALL);
    const events = k === 'bfs' ? res.explored.map(e => ({ r: e.r, c: e.c, type: 'visit', q: e.q })) : res.events;
    const ov = { kind: k, cells: new Map(), path: res.path, pathShown: 0, head: null };
    let i = 0, depth = 0;
    this.timers[k] = setInterval(() => {
      for (let n = 0; n < 2 && i < events.length; n++) {
        const e = events[i++];
        ov.cells.set(e.r + ',' + e.c, e.type === 'backtrack' ? 'backtrack' : (k === 'bfs' ? 'explore' : 'visit'));
        ov.head = e.type === 'backtrack' ? null : { r: e.r, c: e.c };
        if (k === 'bfs') this.op('bfs', `dequeue (${e.r},${e.c}) → enqueue unvisited neighbours | queue size = ${e.q} | explored ${i}/${events.length}`);
        else if (e.type === 'visit') { depth++; this.op('dfs', `visit (${e.r},${e.c}) → push, go deeper | stack depth = ${depth}`); }
        else { depth--; this.op('dfs', `DEAD END at (${e.r},${e.c}) → pop → BACKTRACK | stack depth = ${depth}`); }
      }
      if (i >= events.length) {
        ov.head = null; ov.pathShown += 1;
        if (ov.pathShown >= res.path.length) {
          clearInterval(this.timers[k]); ov.pathShown = res.path.length;
          const back = events.filter(e => e.type === 'backtrack').length;
          this.op(k, k === 'bfs' ? `DONE: shortest path = ${res.path.length - 1} steps, ${events.length} cells explored`
                                  : `DONE: path = ${res.path.length - 1} steps, ${events.length - back} visits, ${back} backtracks`);
        }
      }
      m.render(ctx, T, performance.now() / 1000, ov, {});
    }, 30);
  },

  /* ----- Panel 6: Bubble sort ----- */
  sortInit() {
    clearInterval(this.timers.sort);
    const vals = Leaderboard.load().map(s => s.score).slice(0, 8);
    while (vals.length < 6) vals.push(10 + Math.floor(Math.random() * 490));
    this.sortVals = vals; this.drawBars(vals); this.op('sort', '—');
  },
  drawBars(vals, a = -1, b = -1, cls = '', done = false) {
    const max = Math.max(...vals, 1);
    $('sort-visual').innerHTML = vals.map((v, i) =>
      `<div class="bar ${done ? 'done' : (i === a || i === b ? cls : '')}" style="height:${Math.max(8, v / max * 170)}px">${v}</div>`).join('');
  },
  runSort() {
    clearInterval(this.timers.sort);
    const { steps, sorted } = Leaderboard.bubbleSort(this.sortVals.map(s => ({ score: s })));
    let i = 0;
    this.timers.sort = setInterval(() => {
      if (i >= steps.length) { clearInterval(this.timers.sort); this.drawBars(sorted.map(x => x.score), -1, -1, '', true); this.op('sort', `Sorted (highest → lowest) in ${steps.length} steps`); return; }
      const s = steps[i++];
      this.drawBars(s.values, s.a, s.b, s.type === 'swap' ? 'swp' : 'cmp');
      this.op('sort', s.type === 'swap' ? `swap positions ${s.a} and ${s.b} (out of order)` : `compare positions ${s.a} and ${s.b}`);
    }, 220);
  }
};
