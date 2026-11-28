/* ============================================================
   MAIN – screens, menu wiring, sound, leaderboard screen
   ============================================================ */
const Sound = {
  enabled: true, volume: 0.5, ctx: null,
  beep(freq, dur = .1, type = 'square', slide = 0) {
    if (!this.enabled) return;
    try {
      this.ctx = this.ctx || new (window.AudioContext || window.webkitAudioContext)();
      const c = this.ctx, o = c.createOscillator(), g = c.createGain(), t = c.currentTime;
      o.type = type; o.frequency.setValueAtTime(freq, t); if (slide) o.frequency.linearRampToValueAtTime(Math.max(20, freq + slide), t + dur);
      g.gain.setValueAtTime(Math.max(.0002, this.volume * .2), t); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
      o.connect(g); g.connect(c.destination); o.start(); o.stop(t + dur);
    } catch (e) {}
  },
  play(n) {
    const s = {
      move: () => this.beep(220, .04, 'triangle'), bump: () => this.beep(90, .08, 'square'), coin: () => this.beep(880, .12, 'square', 500),
      key: () => this.beep(660, .2, 'triangle', 600), door: () => this.beep(300, .2, 'sawtooth', 200), undo: () => this.beep(400, .1, 'triangle', -150),
      hit: () => this.beep(140, .3, 'sawtooth', -90), win: () => { this.beep(523, .15); setTimeout(() => this.beep(659, .15), 150); setTimeout(() => this.beep(784, .3), 300); },
      lose: () => { this.beep(300, .3, 'sawtooth', -150); setTimeout(() => this.beep(150, .5, 'sawtooth', -80), 250); }
    };
    if (s[n]) s[n]();
  }
};

const Screens = { show(id) { document.querySelectorAll('.screen').forEach(s => s.classList.toggle('active', s.id === 'screen-' + id)); window.scrollTo(0, 0); } };

const game = new Game($('game-canvas'), { onGameOver: showGameOver, onVictory: showVictory });

function updateMenu() {
  const p = Progress.load();
  document.querySelectorAll('.lvl-btn').forEach(b => b.disabled = +b.dataset.level > p.unlocked);
  $('menu-best').textContent = `Best score: ${p.best} · Levels unlocked: ${p.unlocked}/5`;
  $('btn-sound').textContent = '🔊 Sound: ' + (p.sound ? 'ON' : 'OFF');
  $('volume').value = p.volume; $('player-name').value = p.name;
  Sound.enabled = p.sound; Sound.volume = p.volume / 100;
}

function startGame(levelNumber) {
  const name = ($('player-name').value.trim() || 'Player').slice(0, 12);
  Progress.set('name', name); game.playerName = name;
  Screens.show('game'); game.start(levelNumber - 1);
}

function renderLeaderboard() {
  const list = Leaderboard.players();                        // every player, best run first (bubble sorted)
  const me = (Progress.load().name || '').trim().toLowerCase();
  const esc = s => String(s).replace(/[<>&"']/g, '');
  const medal = i => ['🥇', '🥈', '🥉'][i] || (i + 1);
  $('lb-summary').textContent = list.length ? `${list.length} player${list.length > 1 ? 's' : ''} on the board` : '';
  $('lb-table').innerHTML = '<tr><th>#</th><th>Name</th><th>Best score</th><th>Levels</th><th>Time</th><th>Games</th></tr>' +
    (list.length ? list.map((s, i) => `<tr class="${s.key === me ? 'me' : ''}"><td>${medal(i)}</td><td>${esc(s.name)}</td><td>${s.score}</td><td>${s.levels}/5</td><td>${fmtTime(s.time)}</td><td>${s.plays}</td></tr>`).join('')
                : '<tr><td colspan="6" class="muted">No players yet – enter your name and play!</td></tr>');
}

function showGameOver(info) { $('go-reason').textContent = info.reason || ''; $('go-score').textContent = info.score; $('go-levels').textContent = info.levels; Screens.show('gameover'); }
function showVictory(info) {
  $('vic-score').textContent = info.score; $('vic-time').textContent = fmtTime(info.time); Screens.show('victory');
  const colors = ['#ffd23f', '#37d7ff', '#ff5dd0', '#2dff7a', '#9b5cff'];
  for (let i = 0; i < 70; i++) {
    const d = document.createElement('div'); d.className = 'confetti-piece';
    d.style.left = Math.random() * 100 + 'vw'; d.style.background = colors[i % colors.length];
    d.style.animationDuration = 2.5 + Math.random() * 2.5 + 's'; d.style.animationDelay = Math.random() * 1.2 + 's';
    document.body.appendChild(d); setTimeout(() => d.remove(), 7000);
  }
  Sound.play('win');
}

/* ----- wire up all buttons ----- */
document.querySelectorAll('[data-goto]').forEach(b => b.onclick = () => {
  const id = b.dataset.goto; game.quit(); Screens.show(id);
  if (id === 'menu') updateMenu();
  if (id === 'leaderboard') renderLeaderboard();
  if (id === 'lab') Lab.refresh();
  if (id === 'wayout') Guide.show(Guide.cur || 1);
  if (id === 'howto') Guide.gallery();
});
$('btn-play').onclick = () => startGame(1);
document.querySelectorAll('.lvl-btn').forEach(b => b.onclick = () => startGame(+b.dataset.level));
$('btn-sound').onclick = () => { Progress.set('sound', !Progress.load().sound); updateMenu(); Sound.play('coin'); };
$('volume').oninput = e => { Progress.set('volume', +e.target.value); Sound.volume = e.target.value / 100; };
$('volume').onchange = () => Sound.play('coin');
$('player-name').onchange = e => Progress.set('name', e.target.value.trim().slice(0, 12) || 'Player');
$('btn-pause').onclick = () => game.togglePause();
$('btn-resume').onclick = () => game.resume();
$('btn-restart').onclick = () => game.restartLevel();
$('btn-undo').onclick = () => game.undo();
$('btn-wayout').onclick = () => game.runWayOut();
$('btn-bfs').onclick = () => game.runBFS();
$('btn-dfs').onclick = () => game.runDFS();
$('btn-quit').onclick = () => { game.quit(); updateMenu(); Screens.show('menu'); };
$('go-restart').onclick = () => startGame(1);
$('vic-again').onclick = () => startGame(1);
$('btn-clear-scores').onclick = () => { if (confirm('Delete all saved scores?')) { Leaderboard.clear(); renderLeaderboard(); } };
document.addEventListener('visibilitychange', () => { if (document.hidden) game.pause(); });

Lab.init();
updateMenu();
