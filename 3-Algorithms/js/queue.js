/* ============================================================
   QUEUE  (FIFO – First In, First Out)
   Used for: enemy turn scheduling and as the frontier of BFS.
   `head` is the index of the front element, so dequeue() is O(1)
   (shifting the array would be O(n)).
   ============================================================ */
class Queue {
  constructor() { this.items = []; this.head = 0; }
  enqueue(x) { this.items.push(x); }                 // add at the REAR
  dequeue() {                                         // remove from the FRONT
    if (this.isEmpty()) return null;
    const x = this.items[this.head];
    this.items[this.head++] = undefined;
    if (this.head > 64 && this.head * 2 > this.items.length) { // occasionally reclaim memory
      this.items = this.items.slice(this.head); this.head = 0;
    }
    return x;
  }
  front()   { return this.isEmpty() ? null : this.items[this.head]; }
  isEmpty() { return this.head >= this.items.length; }
  size()    { return this.items.length - this.head; }
  toArray() { return this.items.slice(this.head); }   // front → rear
}
