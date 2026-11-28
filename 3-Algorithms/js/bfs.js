/* ============================================================
   BFS – Breadth-First Search (uses the Queue class)
   Finds the SHORTEST path in an unweighted grid: cells are
   visited in order of distance from the start, so the first time
   the goal is dequeued the route to it is the shortest.
   Time O(rows*cols)   Space O(rows*cols)
   ============================================================ */
const DIRS = [[-1, 0], [0, 1], [1, 0], [0, -1]];   // up, right, down, left

function bfs(grid, start, goal, passable = v => v !== 1) {
  const R = grid.length, C = grid[0].length;
  const visited = Array.from({ length: R }, () => Array(C).fill(false));
  const parent  = Array.from({ length: R }, () => Array(C).fill(null)); // parent[r][c] = cell we came from
  const q = new Queue();
  const explored = [];                          // order of exploration (for animation)
  let found = false;

  q.enqueue({ r: start.r, c: start.c });
  visited[start.r][start.c] = true;

  while (!q.isEmpty()) {
    const cur = q.dequeue();                    // take the OLDEST discovered cell (FIFO)
    explored.push({ r: cur.r, c: cur.c, q: q.size() });
    if (cur.r === goal.r && cur.c === goal.c) { found = true; break; }
    for (const [dr, dc] of DIRS) {              // explore the 4 neighbours
      const nr = cur.r + dr, nc = cur.c + dc;
      if (nr < 0 || nc < 0 || nr >= R || nc >= C) continue;
      if (visited[nr][nc] || !passable(grid[nr][nc])) continue;
      visited[nr][nc] = true;                   // mark when ENQUEUED so a cell is queued only once
      parent[nr][nc] = cur;                     // remember how we reached it
      q.enqueue({ r: nr, c: nc });
    }
  }
  const path = found ? reconstructPath(parent, goal) : [];
  return { found, path, explored };
}

// Walk the parent pointers from the goal back to the start, then reverse.
function reconstructPath(parent, goal) {
  const path = [];
  let cur = goal;
  while (cur) { path.push({ r: cur.r, c: cur.c }); cur = parent[cur.r][cur.c]; }
  return path.reverse();
}
