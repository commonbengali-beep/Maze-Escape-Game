/* ============================================================
   DFS – Depth-First Search (recursion + explicit path Stack)
   Goes as deep as possible; at a dead end it BACKTRACKS (returns
   from the recursive call and pops the cell from the path stack).
   It finds A path, not necessarily the shortest.
   Time O(rows*cols)   Space O(depth)
   ============================================================ */
function dfs(grid, start, goal, passable = v => v !== 1) {
  const R = grid.length, C = grid[0].length;
  const visited = Array.from({ length: R }, () => Array(C).fill(false));
  const pathStack = new Stack();     // the current route from the start
  const events = [];                 // {r,c,type:'visit'|'backtrack'} for animation
  let found = false;

  function visit(r, c) {
    visited[r][c] = true;
    pathStack.push({ r, c });
    events.push({ r, c, type: 'visit' });
    if (r === goal.r && c === goal.c) { found = true; return true; }
    for (const [dr, dc] of DIRS) {
      const nr = r + dr, nc = c + dc;
      if (nr < 0 || nc < 0 || nr >= R || nc >= C) continue;
      if (visited[nr][nc] || !passable(grid[nr][nc])) continue;
      if (visit(nr, nc)) return true;            // goal found deeper – stop everything
    }
    // every neighbour failed → DEAD END → backtrack
    pathStack.pop();
    events.push({ r, c, type: 'backtrack' });
    return false;
  }

  visit(start.r, start.c);
  return { found, path: found ? pathStack.toArray() : [], events };
}
