/* ============================================================
   PLAYER – position, keys and the UNDO STACK.
   history is a Stack: every move pushes the position we LEFT.
   ============================================================ */
class Player {
  constructor(start) {
    this.r = start.r; this.c = start.c;
    this.drawR = start.r; this.drawC = start.c;     // smoothed position for animation
    this.keys = 0; this.invuln = 0; this.facing = { dr: 1, dc: 0 };
    this.history = new Stack();
  }
  moveTo(r, c) {                                     // STACK push: remember where we were
    this.history.push({ r: this.r, c: this.c });
    this.r = r; this.c = c;
  }
  undo() {                                           // STACK pop: go back one step (LIFO)
    const prev = this.history.pop();
    if (prev) { this.r = prev.r; this.c = prev.c; }
    return prev;
  }
  draw(ctx, T, t) {                                  // little explorer-knight with cape, helmet and plume
    const cx = (this.drawC + .5) * T, cy = (this.drawR + .5) * T;
    const moving = Math.abs(this.r - this.drawR) + Math.abs(this.c - this.drawC) > .05;
    const bob = Math.sin(t * 8) * T * .03 * (moving ? 2 : .4), step = moving ? Math.sin(t * 16) * T * .05 : 0;
    const up = this.facing.dr === -1, side = this.facing.dc;
    const rr2 = (x, y, w, h, r) => { r = Math.min(r, w / 2, h / 2); ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); };
    ctx.save();
    if (this.invuln > 0 && Math.floor(t * 12) % 2 === 0) ctx.globalAlpha = .35;
    ctx.translate(cx, cy + bob);
    ctx.fillStyle = 'rgba(0,0,0,.4)'; ctx.beginPath(); ctx.ellipse(0, T * .36, T * .26, T * .07, 0, 0, 7); ctx.fill();
    const flap = Math.sin(t * 6) * T * .03 + (moving ? T * .05 : 0);                                // cape (behind unless facing up)
    const cape = () => {
      ctx.fillStyle = '#7a2fe0'; ctx.beginPath(); ctx.moveTo(-T * .2, -T * .06); ctx.lineTo(T * .2, -T * .06);
      ctx.lineTo(T * .28 - side * flap, T * .33); ctx.quadraticCurveTo(0, T * (.4 + .03 * Math.sin(t * 6)), -T * .28 - side * flap, T * .33); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#a15cff'; ctx.beginPath(); ctx.moveTo(-T * .1, -T * .06); ctx.lineTo(T * .1, -T * .06); ctx.lineTo(T * .12, T * .3); ctx.lineTo(-T * .12, T * .3); ctx.fill();
    };
    if (!up) cape();
    ctx.fillStyle = '#3b2314'; rr2(-T * .15, T * .18 + step, T * .13, T * .17, 3); ctx.fill(); rr2(T * .02, T * .18 - step, T * .13, T * .17, 3); ctx.fill();   // boots
    ctx.fillStyle = '#5a3a20'; ctx.fillRect(-T * .15, T * .3 + step, T * .13, T * .05); ctx.fillRect(T * .02, T * .3 - step, T * .13, T * .05);
    ctx.shadowColor = '#37d7ff'; ctx.shadowBlur = 10; ctx.fillStyle = '#2f9bff'; rr2(-T * .21, -T * .1, T * .42, T * .34, 5); ctx.fill(); ctx.shadowBlur = 0;   // tunic
    ctx.fillStyle = '#6fd0ff'; rr2(-T * .21, -T * .1, T * .42, T * .1, 4); ctx.fill();               // shoulders
    ctx.fillStyle = '#7a4a1e'; ctx.fillRect(-T * .21, T * .1, T * .42, T * .06);                     // belt
    ctx.fillStyle = '#ffd23f'; ctx.fillRect(-T * .04, T * .09, T * .08, T * .08);                    // buckle
    if (!up) { ctx.fillStyle = '#ffd23f'; dot(ctx, 0, -T * .02, T * .035, '#ffd23f'); }              // chest emblem
    ctx.fillStyle = '#ffe0bd'; dot(ctx, -T * .24, T * .08 + step, T * .06, '#ffe0bd'); dot(ctx, T * .24, T * .08 - step, T * .06, '#ffe0bd');   // hands
    if (up) cape();
    ctx.fillStyle = '#ffe0bd'; dot(ctx, 0, -T * .22, T * .2, '#ffe0bd');                              // head
    const hg = ctx.createLinearGradient(0, -T * .46, 0, -T * .2); hg.addColorStop(0, '#f4fbff'); hg.addColorStop(1, '#9fb8d0');
    ctx.fillStyle = hg; ctx.beginPath(); ctx.arc(0, -T * .24, T * .22, Math.PI, 0); ctx.lineTo(T * .22, -T * .2); ctx.lineTo(-T * .22, -T * .2); ctx.fill();   // helmet
    ctx.fillStyle = '#d6384a'; ctx.beginPath(); ctx.moveTo(-T * .04, -T * .45); ctx.quadraticCurveTo(T * .0 - side * T * .12 - T * .06, -T * .6 + flap, T * (.06 - side * .14), -T * .5); ctx.quadraticCurveTo(T * .06, -T * .42, T * .04, -T * .45); ctx.fill();   // plume
    ctx.fillStyle = '#7f95ac'; ctx.fillRect(-T * .22, -T * .22, T * .44, Math.max(1.5, T * .03));    // helmet rim
    if (!up) {
      const ex = side * T * .04, ey = this.facing.dr * T * .02;
      for (const s of [-1, 1]) { dot(ctx, s * T * .08 + ex, -T * .13 + ey, T * .05, '#fff'); dot(ctx, s * T * .08 + ex * 1.8, -T * .125 + ey, T * .028, '#111'); }
      ctx.strokeStyle = '#c0705a'; ctx.lineWidth = Math.max(1, T * .025); ctx.beginPath(); ctx.arc(ex, -T * .08 + ey, T * .05, .2, Math.PI - .2); ctx.stroke();
    }
    ctx.restore();
  }
}
