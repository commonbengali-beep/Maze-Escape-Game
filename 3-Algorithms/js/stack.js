/* ============================================================
   STACK  (LIFO – Last In, First Out)
   Used for: UNDO movement (and the explicit path stack in DFS).
   Backed by a JavaScript array; the END of the array is the TOP.
   Every operation is O(1).
   ============================================================ */
class Stack {
  constructor() { this.items = []; }
  push(x)   { this.items.push(x); }                                   // add on top
  pop()     { return this.isEmpty() ? null : this.items.pop(); }      // remove top
  peek()    { return this.isEmpty() ? null : this.items[this.items.length - 1]; } // look at top
  isEmpty() { return this.items.length === 0; }
  size()    { return this.items.length; }
  toArray() { return [...this.items]; }                               // bottom → top (for display)
}
