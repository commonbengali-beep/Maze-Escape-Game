/* ============================================================
   LEADERBOARD + saved progress (Local Storage)
   Sorting: BUBBLE SORT, highest score first. O(n^2) – fine for
   a list of at most 20 scores. It also records each compare/swap
   step so the DSA Lab can animate the algorithm.
   ============================================================ */
const Leaderboard = {
  KEY: 'mazeEscapeScores',
  load() { try { return JSON.parse(localStorage.getItem(this.KEY)) || []; } catch (e) { return []; } },
  save(list) { try { localStorage.setItem(this.KEY, JSON.stringify(list)); } catch (e) {} },
  add(entry) {
    const list = this.load(); list.push(entry);
    this.save(this.bubbleSort(list).sorted.slice(0, 300));
  },
  top(n = 5) { return this.bubbleSort(this.load()).sorted.slice(0, n); },
  clear() { this.save([]); },

  // One row per player (best run), ranked with bubble sort. Also counts how many games each player played.
  players() {
    const all = this.bubbleSort(this.load()).sorted, seen = new Map();
    all.forEach(e => {
      const k = String(e.name).trim().toLowerCase();
      if (!seen.has(k)) seen.set(k, { ...e, plays: 0, key: k });
      seen.get(k).plays++;
      if (e.levels > seen.get(k).maxLevel || seen.get(k).maxLevel === undefined) seen.get(k).maxLevel = e.levels;
    });
    return Array.from(seen.values());
  },

  // Bubble sort, DESCENDING by `key`. Returns the sorted copy and the recorded steps.
  bubbleSort(arr, key = 'score') {
    const a = arr.slice(), steps = [];
    for (let i = 0; i < a.length - 1; i++) {
      let swapped = false;
      for (let j = 0; j < a.length - 1 - i; j++) {
        steps.push({ type: 'compare', a: j, b: j + 1, values: a.map(x => x[key]) });
        if (a[j][key] < a[j + 1][key]) {                 // smaller before larger → swap
          [a[j], a[j + 1]] = [a[j + 1], a[j]];
          swapped = true;
          steps.push({ type: 'swap', a: j, b: j + 1, values: a.map(x => x[key]) });
        }
      }
      if (!swapped) break;                               // already sorted → early exit
    }
    return { sorted: a, steps };
  }
};

const Progress = {
  KEY: 'mazeEscapeProgress',
  defaults: { unlocked: 1, best: 0, sound: true, volume: 50, name: 'Player' },
  load() { try { return Object.assign({}, this.defaults, JSON.parse(localStorage.getItem(this.KEY) || '{}')); } catch (e) { return { ...this.defaults }; } },
  save(p) { try { localStorage.setItem(this.KEY, JSON.stringify(p)); } catch (e) {} },
  set(k, v) { const p = this.load(); p[k] = v; this.save(p); },
  unlock(n) { const p = this.load(); p.unlocked = Math.min(5, Math.max(p.unlocked, n)); this.save(p); },
  setBest(s) { const p = this.load(); if (s > p.best) { p.best = s; this.save(p); } }
};
