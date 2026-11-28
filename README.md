# MAZE ESCAPE: ALGORITHM ADVENTURE

A 2D browser maze game built with **HTML5 Canvas, CSS3 and vanilla JavaScript** (no frameworks, no backend) that demonstrates real Data Structures and Algorithms through gameplay and an interactive **DSA Lab**.

## Run locally
1. Unzip the project.
2. Double-click `index.html` (works offline in any modern browser), **or** from the project folder run `python3 -m http.server 8000` and open http://localhost:8000.

## Controls
| Action | Keys |
|---|---|
| Move | Arrow keys / WASD (D-pad on mobile) |
| Undo | U / Z or UNDO button (−5 points) |
| Pause | P / Esc |
| Shortest path (BFS) / DFS demo | buttons under the board |

Scoring: coin +10 · chest +50 · key +25 · level clear +100 + 2 × seconds left. 3 lives in total; touching an enemy costs 1 life (1.5 s invulnerability afterwards). Running out of time ends the game.

## Project structure
```
MAZE-ESCAPE/
├── index.html
├── css/        style.css (menus) · game.css (HUD, board, lab) · animations.css
├── js/
│   ├── stack.js        Stack class (LIFO)
│   ├── queue.js        Queue class (FIFO)
│   ├── bfs.js          BFS + path reconstruction
│   ├── dfs.js          Recursive DFS with backtracking
│   ├── leaderboard.js  Bubble sort, Local Storage scores & progress
│   ├── maze.js         Level data, 2D array, canvas rendering
│   ├── player.js       Player + undo Stack
│   ├── game.js         Game loop, input, enemies, scoring
│   ├── lab.js          DSA Lab visualizer (extra file for readability)
│   └── main.js         Screens, menu, sound
└── assets/             (graphics & sound are generated in code)
```

## DSA concepts and where they live
| Concept | File | Used for | Complexity |
|---|---|---|---|
| 2D array | `maze.js` | maze grid: 0 path, 1 wall, 2 exit, 3 coin, 4 enemy, 5 key, 6 door; drives collision, AI, drawing | O(1) cell access |
| Stack | `stack.js`, `player.js` | UNDO: each move `push`es the old position, Undo `pop`s it | push/pop/peek O(1) |
| Queue | `queue.js`, `game.js` | enemy turn order (dequeue → move → enqueue); frontier in BFS | enqueue/dequeue O(1) |
| BFS | `bfs.js` | shortest path hint and the way-out solver | O(R·C) |
| DFS | `dfs.js` | exploration/backtracking visualisation (recursion + path Stack) | O(R·C) time, O(depth) space |
| Bubble sort | `leaderboard.js` | rank scores high → low, show top 5 | O(n²) |

### How BFS finds the shortest path
BFS keeps a queue of discovered cells and always expands the **oldest** one first, so cells are processed in order of distance from the start. Each newly discovered cell stores a **parent** pointer. When the exit is dequeued, following parents back to the start (then reversing) gives a path with the fewest steps, because every move costs 1.

### How DFS differs
DFS follows one corridor as deep as possible. At a dead end the recursive call returns (**backtracking**) and the cell is popped from the path stack. It finds *a* route, not necessarily the shortest – compare the toast messages for both buttons.

## DSA Lab
Open it from the main menu. Panels: Maze Array (click cells), Stack (push/pop/peek, load live history), Queue (enqueue/dequeue/front, enemy turns, load live queue), BFS and DFS (animated, with current-operation text), and Bubble Sort (animated compare/swap). Each panel has an explanation, a current-operation line, a visual and a Reset button. They call the same classes the game uses.

## Levels (5 in total)
Levels 4-5 (Expert, Master) grow to 23x15 and 25x17 with 3-4 enemies and 2 key/door pairs each. Every layout was verified solvable with a key/door state search. Enemies patrol fixed lanes (see js/patrols.js) that stay away from the way out.

## Way Out guide: route preference
The 🧭 WAY OUT screen (and the in-game SHOW WAY OUT button) has a route toggle: **Shortest route** (fewest steps) or **Max score** (collects every coin, chest and key; data in `js/walkthrough-max.js`). Max-score routes were solved with a layered DP over pick-up order and checked against the key/door rules. Enemy lanes carry a path penalty, so lanes are crossed only when a coin cannot be reached otherwise (levels 2, 3 and 5; the guide says how many steps).

## Leaderboard
Anyone can play: type a name on the menu. The leaderboard lists **every player** (best run per name, bubble-sorted), with levels cleared, time and number of games. Scores are stored in this browser's Local Storage.

## Original levels
1. **Beginner** 15×11 – no enemies, 90 s.
2. **Intermediate** 17×13 – 2 enemies, 1 key + 1 locked door guarding the exit, 150 s.
3. **Advanced** 21×15 – 3 chasing enemies, 2 keys + 2 doors in series (the second key is behind the first door), 240 s.

All layouts are predefined and verified solvable.

## Possible professor questions (with short answers)
1. **Why a 2D array for the maze?** Constant-time lookup `grid[r][c]`, natural fit for a grid, easy collision checks and rendering.
2. **Why a Stack for undo?** Undo must reverse the *most recent* move first – exactly LIFO. push/pop are O(1).
3. **Does undo restore coins?** No – only position (and it costs 5 points). Restoring world state would need storing full snapshots.
4. **Why a Queue for enemies?** Round-robin fairness: the enemy that waited longest moves next (FIFO).
5. **How is your Queue O(1)?** A `head` index is advanced instead of using `Array.shift()` (which is O(n)).
6. **Why does BFS give the shortest path?** Cells are expanded in non-decreasing distance order on an unweighted graph.
7. **Where is the BFS parent array used?** To reconstruct the path from the exit back to the start.
8. **Time and space complexity of BFS/DFS?** O(V+E) = O(R·C) time; BFS O(R·C) space for the queue/visited, DFS O(depth).
9. **Can DFS give the shortest path?** Not guaranteed; it returns the first path it finds.
10. **Could DFS overflow the call stack?** Recursion depth ≤ number of cells (max 315 here), safe. An iterative version with an explicit Stack would avoid the risk for huge mazes.
11. **Why mark cells visited when enqueued (BFS)?** Prevents the same cell entering the queue several times.
12. **Why Bubble Sort?** Simple and easy to visualise; n ≤ 20 so O(n²) is fine. Merge sort/quick sort would be O(n log n) for larger data.
13. **Is Bubble Sort stable? What is its best case?** Yes (strict `<` comparison); O(n) when already sorted thanks to the early-exit flag.
14. **How do enemies move?** Each enemy walks a fixed straight corridor (its patrol) back and forth, one step per Queue turn. Patrols are generated so they never touch the shortest way out.
15. **Which algorithm would you use for weighted mazes?** Dijkstra (priority queue) or A* with a Manhattan heuristic.
16. **How could the maze be generated randomly?** Randomised DFS (recursive backtracker), Prim's or Kruskal's algorithm.
17. **Where is data persisted?** `localStorage` keys `mazeEscapeScores` and `mazeEscapeProgress` (best score, unlocked levels, settings).

## Notes
- Sound uses the Web Audio API; the browser starts audio after the first click/key press.
- Reset saved data by clicking CLEAR SCORES or clearing site data.
