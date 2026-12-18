// The woman on the largest screens.
//
// She is invented: no film's character and no real person. Mixed, white and
// East Asian. Blue hair with the roots showing: clipped to the skull on one
// side with lines cut into it, the rest swept across into a hacked, slanted
// fringe and one long lock with two lit fibres in it. Ink on the throat, the
// neck, the chin and one cheekbone. Metal through the septum, a nostril, a
// brow, the bridge of the nose, the lip, and all the way down one ear. Eyes
// with an aperture in them, traces of light under the skin of one cheek, a
// seam along the jaw, a display hanging in front of one eye. Lit cold from
// one side and pink from the other, like everything else in the street.
//
// Drawn once per look, in four frames, as vector shapes and soft gradients:
// no photograph and no image file. Then `finishScreen` does to it what a
// wall of lamps would: bloom, grain, the grid of the lamps, the joins
// between panels, one panel that is failing.

export const POSTER = { w: 420, h: 678 };
export interface FaceInk { a: string; b: string; c: string }
type G = CanvasRenderingContext2D;
type Caption = ((g: G, w: number, h: number) => void) | null;

const W = POSTER.w;
const H = POSTER.h;
const cx = W / 2;

function drawPortrait(g: G, ink: FaceInk, pose: Pose, caption: Caption, bare: boolean): void {
  const BLUE = 'rgb(48,128,255)', CYAN = 'rgb(110,230,255)', DEEP = 'rgb(10,24,96)';
  const glow = (colour: string, blur: number, fn: () => void) => { g.save(); g.shadowColor = colour; g.shadowBlur = blur; fn(); g.restore(); };
  const soft = (x: number, y: number, r: number, colour: string, ry?: number) => {
    // A soft round patch of light or shade.
    g.save();
    g.translate(x, y);
    g.scale(1, (ry || r) / r);
    const grad = g.createRadialGradient(0, 0, 0, 0, 0, r);
    grad.addColorStop(0, colour);
    grad.addColorStop(1, colour.replace(/[\d.]+\)$/, '0)'));
    g.fillStyle = grad;
    g.fillRect(-r, -r, r * 2, r * 2);
    g.restore();
  };

  // ---- The city behind her, out of focus. Not when she is a projection: then there is only her.
  if (!bare) {
  const back = g.createLinearGradient(0, 0, 0, H);
  back.addColorStop(0, 'rgb(6,10,34)');
  back.addColorStop(0.6, 'rgb(12,8,30)');
  back.addColorStop(1, 'rgb(2,3,10)');
  g.fillStyle = back;
  g.fillRect(0, 0, W, H);
  const lights: [number, number, number, string][] = [[40, 90, 30, ink.a], [372, 150, 38, CYAN], [70, 300, 22, ink.b], [392, 360, 26, ink.a], [22, 470, 34, CYAN], [350, 40, 20, ink.c], [120, 40, 16, CYAN], [400, 520, 30, ink.b]];
  for (const [x, y, r, colour] of lights) {
    g.globalAlpha = 0.26; g.fillStyle = colour; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
    g.globalAlpha = 0.3; g.strokeStyle = colour; g.lineWidth = 1.5; g.beginPath(); g.arc(x, y, r - 1, 0, Math.PI * 2); g.stroke();
  }
  g.globalAlpha = 0.12;
  for (const [x, colour] of [[96, CYAN], [318, ink.a], [26, ink.a], [388, CYAN]] as [number, string][]) { g.fillStyle = colour; g.fillRect(x, 0, 7, H); }
  g.globalAlpha = 1;
  soft(cx, 280, 300, 'rgba(40,110,255,0.34)');
  }
  // The screen she has stepped out of: the city, the writing, and nobody.
  if (pose.away) { if (caption) caption(g, W, H); return; }

  // ---- Jacket: a high collar, open at the throat, piped with light.
  g.fillStyle = 'rgb(9,10,20)';
  g.beginPath();
  g.moveTo(-10, H);
  g.bezierCurveTo(4, 560, 70, 520, 150, 498);
  g.lineTo(178, 470); g.lineTo(cx, 540); g.lineTo(242, 470); g.lineTo(270, 498);
  g.bezierCurveTo(350, 520, 416, 560, 430, H);
  g.fill();
  const sheen = g.createLinearGradient(0, 480, 0, H);
  sheen.addColorStop(0, 'rgba(90,120,200,0.30)');
  sheen.addColorStop(0.4, 'rgba(40,50,90,0.10)');
  sheen.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = sheen;
  g.beginPath();
  g.moveTo(20, H); g.bezierCurveTo(30, 580, 80, 532, 150, 510); g.lineTo(170, 560); g.lineTo(120, H); g.fill();
  g.beginPath();
  g.moveTo(400, H); g.bezierCurveTo(390, 580, 340, 532, 270, 510); g.lineTo(250, 560); g.lineTo(300, H); g.fill();
  // Collar wings.
  for (const s of [-1, 1]) {
    g.fillStyle = 'rgb(16,18,34)';
    g.beginPath();
    g.moveTo(cx + s * 30, 462); g.lineTo(cx + s * 78, 452); g.lineTo(cx + s * 96, 520); g.lineTo(cx + s * 22, 560); g.lineTo(cx, 540);
    g.fill();
    glow(s < 0 ? CYAN : ink.a, 10, () => {
      g.strokeStyle = s < 0 ? CYAN : ink.a; g.lineWidth = 2.2; g.lineJoin = 'round';
      g.beginPath(); g.moveTo(cx + s * 78, 452); g.lineTo(cx + s * 96, 520); g.lineTo(cx + s * 22, 560); g.stroke();
    });
    g.strokeStyle = 'rgba(150,170,230,0.3)'; g.lineWidth = 1;
    g.beginPath(); g.moveTo(cx + s * 110, 536); g.lineTo(cx + s * 150, H); g.moveTo(cx + s * 60, 566); g.lineTo(cx + s * 70, H);
    g.moveTo(cx + s * 118, 560); g.lineTo(cx + s * 176, 548); g.moveTo(cx + s * 128, 590); g.lineTo(cx + s * 196, 574); g.stroke();
  }

  glow(CYAN, 8, () => { g.fillStyle = 'rgba(150,240,255,0.9)'; for (let i = 0; i < 4; i++) g.fillRect(cx - 168 + i * 9, 600, 5, 12 - i * 2); });
  glow(ink.a, 8, () => { g.strokeStyle = ink.a; g.lineWidth = 1.6; g.strokeRect(cx + 128, 598, 34, 16); });

  // ---- Neck, in the shadow of the jaw.
  const neck = g.createLinearGradient(cx - 40, 0, cx + 40, 0);
  neck.addColorStop(0, 'rgb(150,170,214)');
  neck.addColorStop(0.45, 'rgb(214,190,196)');
  neck.addColorStop(1, 'rgb(206,130,176)');
  g.fillStyle = neck;
  g.beginPath();
  g.moveTo(cx - 38, 400); g.bezierCurveTo(cx - 36, 450, cx - 40, 480, cx - 52, 500);
  g.lineTo(cx, 540); g.lineTo(cx + 52, 500);
  g.bezierCurveTo(cx + 40, 480, cx + 36, 450, cx + 38, 400);
  g.fill();
  g.save(); g.clip();
  const under = g.createLinearGradient(0, 420, 0, 500);
  under.addColorStop(0, 'rgba(24,12,52,0.85)');
  under.addColorStop(1, 'rgba(24,12,52,0)');
  g.fillStyle = under; g.fillRect(0, 400, W, 110);
  soft(cx - 30, 470, 30, 'rgba(60,170,255,0.32)');
  soft(cx + 32, 470, 30, 'rgba(255,60,170,0.30)');
  g.restore();
  // A band at the throat with one light in it.
  g.fillStyle = 'rgb(10,11,22)';
  g.beginPath(); g.moveTo(cx - 40, 468); g.quadraticCurveTo(cx, 482, cx + 40, 468); g.lineTo(cx + 42, 480); g.quadraticCurveTo(cx, 495, cx - 42, 480); g.fill();
  glow(CYAN, 12, () => { g.fillStyle = CYAN; g.beginPath(); g.moveTo(cx, 477); g.lineTo(cx + 6, 483); g.lineTo(cx, 489); g.lineTo(cx - 6, 483); g.fill(); });
  g.strokeStyle = 'rgba(160,190,255,0.5)'; g.lineWidth = 0.8;
  g.beginPath(); g.moveTo(cx - 40, 469); g.quadraticCurveTo(cx, 483, cx + 40, 469); g.stroke();

  // Ink. On the throat, in the open collar: a diamond, rays, dots. Made up, and meaning nothing.
  const INK = 'rgba(10,14,48,0.86)';
  g.strokeStyle = INK; g.fillStyle = INK; g.lineWidth = 1.3; g.lineJoin = 'miter'; g.lineCap = 'butt';
  g.beginPath();
  g.moveTo(cx, 497); g.lineTo(cx + 8, 509); g.lineTo(cx, 521); g.lineTo(cx - 8, 509); g.closePath();
  for (const s of [-1, 1]) {
    g.moveTo(cx + s * 11, 509); g.lineTo(cx + s * 30, 500);
    g.moveTo(cx + s * 11, 512); g.lineTo(cx + s * 26, 510);
    g.moveTo(cx + s * 9, 516); g.lineTo(cx + s * 20, 520);
    g.moveTo(cx + s * 4, 524); g.lineTo(cx + s * 9, 530);
  }
  g.moveTo(cx, 523); g.lineTo(cx, 534);
  g.stroke();
  g.beginPath(); g.moveTo(cx, 503); g.lineTo(cx + 3.4, 509); g.lineTo(cx, 515); g.lineTo(cx - 3.4, 509); g.fill();
  for (const s of [-1, 1]) for (const [x, y] of [[33, 498.5], [29, 509.5], [23, 521.5]]) { g.beginPath(); g.arc(cx + s * x, y, 1.3, 0, Math.PI * 2); g.fill(); }
  // And up the side of the neck that the cut leaves bare: a column of marks in ink that glows.
  glow('rgb(80,200,255)', 5, () => {
    g.strokeStyle = 'rgba(130,220,255,0.85)'; g.lineWidth = 1.2;
    g.beginPath();
    const col = cx + 24;
    g.moveTo(col - 5, 418); g.lineTo(col + 5, 418); g.moveTo(col, 418); g.lineTo(col, 426);
    g.moveTo(col - 5, 431); g.lineTo(col + 5, 431); g.lineTo(col + 5, 439); g.lineTo(col - 5, 439);
    g.moveTo(col - 5, 444); g.lineTo(col, 452); g.lineTo(col + 5, 444);
    g.moveTo(col - 5, 457); g.lineTo(col + 5, 457); g.moveTo(col - 5, 461); g.lineTo(col + 5, 461);
    g.stroke();
  });

  // ---- From here up is the head: it tilts on the neck as one piece.
  g.save();
  g.translate(cx, 478); g.rotate(pose.tilt); g.translate(-cx, -478 + 9);

  // ---- Hair behind the head. All of it goes one way: long past the collar on that side,
  // clipped to the skull on the other.
  const hairPath = () => {
    g.beginPath();
    g.moveTo(cx - 118, 566);
    g.bezierCurveTo(cx - 142, 440, cx - 140, 240, cx - 80, 166);
    g.bezierCurveTo(cx - 46, 126, cx + 40, 124, cx + 74, 158);
    g.bezierCurveTo(cx + 92, 178, cx + 97, 214, cx + 93, 252);
    g.lineTo(cx + 86, 304); g.lineTo(cx + 40, 300); g.lineTo(cx - 44, 300); g.lineTo(cx - 46, 548);
    g.closePath();
  };
  const hairFill = g.createLinearGradient(0, 130, 0, 566);
  hairFill.addColorStop(0, 'rgb(10,22,96)');
  hairFill.addColorStop(0.4, 'rgb(28,92,232)');
  hairFill.addColorStop(0.82, 'rgb(46,140,255)');
  hairFill.addColorStop(1, 'rgb(120,232,255)');
  glow('rgba(60,140,255,0.8)', 26, () => { g.fillStyle = hairFill; hairPath(); g.fill(); });

  // ---- The head, tilted a little.
  g.save();
  g.translate(cx, 320); g.rotate(-0.035); g.translate(-cx, -320);
  // Shorter and rounder than the first drawing of her: nine tenths the height, a little wider.
  const SX = 1.06, SY = 0.9;
  g.translate(cx, 300); g.scale(SX, SY); g.translate(-cx, -300);
  // Anything round has to be drawn un-squashed, or irises and rings come out as ovals.
  const round = (x: number, y: number, fn: () => void) => { g.save(); g.translate(x, y); g.scale(1 / SX, 1 / SY); g.translate(-x, -y); fn(); g.restore(); };
  const facePath = () => {
    g.beginPath();
    g.moveTo(cx, 182);
    g.bezierCurveTo(cx + 54, 182, cx + 82, 222, cx + 79, 272);
    g.bezierCurveTo(cx + 81, 320, cx + 79, 360, cx + 62, 396);
    g.bezierCurveTo(cx + 50, 426, cx + 28, 444, cx, 445);
    g.bezierCurveTo(cx - 28, 444, cx - 50, 426, cx - 62, 396);
    g.bezierCurveTo(cx - 79, 360, cx - 81, 320, cx - 79, 272);
    g.bezierCurveTo(cx - 82, 222, cx - 54, 182, cx, 182);
    g.closePath();
  };
  // The ear the cut leaves showing, and what she has put through it.
  const earFill = g.createLinearGradient(cx + 74, 0, cx + 100, 0);
  earFill.addColorStop(0, 'rgb(206,150,170)'); earFill.addColorStop(1, 'rgb(240,120,180)');
  g.fillStyle = earFill;
  g.beginPath(); g.moveTo(cx + 74, 290); g.bezierCurveTo(cx + 90, 270, cx + 104, 292, cx + 98, 320); g.bezierCurveTo(cx + 94, 340, cx + 86, 352, cx + 76, 346); g.closePath(); g.fill();
  g.strokeStyle = 'rgba(110,40,90,0.6)'; g.lineWidth = 1.2;
  g.beginPath(); g.moveTo(cx + 82, 294); g.bezierCurveTo(cx + 93, 288, cx + 96, 304, cx + 92, 318); g.bezierCurveTo(cx + 89, 328, cx + 84, 332, cx + 82, 326); g.stroke();
  g.fillStyle = 'rgb(238,212,194)';
  facePath(); g.fill();
  g.save(); facePath(); g.clip();
  // Two lights: cold from her right, hot pink from her left. That is the whole look.
  const cold = g.createLinearGradient(cx - 82, 0, cx - 6, 0);
  cold.addColorStop(0, 'rgba(40,150,255,0.62)'); cold.addColorStop(1, 'rgba(40,150,255,0)');
  g.fillStyle = cold; g.fillRect(cx - 90, 170, 90, 290);
  const hot = g.createLinearGradient(cx + 82, 0, cx + 10, 0);
  hot.addColorStop(0, 'rgba(255,40,160,0.58)'); hot.addColorStop(1, 'rgba(255,40,160,0)');
  g.fillStyle = hot; g.fillRect(cx, 170, 90, 290);
  // Shade: under the fringe, in the eye sockets, under the cheekbones, along the jaw.
  const brow = g.createLinearGradient(0, 214, 0, 286);
  brow.addColorStop(0, 'rgba(12,16,70,0.78)'); brow.addColorStop(1, 'rgba(12,16,70,0)');
  g.fillStyle = brow; g.fillRect(0, 180, W, 110);
  for (const s of [-1, 1]) {
    soft(cx + s * 36, 296, 34, 'rgba(60,30,100,0.34)', 20);
    soft(cx + s * 64, 380, 36, 'rgba(50,20,80,0.24)', 28);
    soft(cx + s * 44, 330, 24, 'rgba(255,255,255,0.22)', 12);
    soft(cx + s * 40, 336, 22, s < 0 ? 'rgba(255,110,170,0.16)' : 'rgba(255,90,170,0.22)', 12);
    soft(cx + s * 48, 436, 38, 'rgba(40,16,70,0.34)', 22);
  }
  soft(cx, 250, 44, 'rgba(255,255,255,0.14)', 26);
  soft(cx, 420, 14, 'rgba(255,255,255,0.20)', 8);
  // Nose: the bridge catches the light, one side falls away, and it casts a little shadow.
  soft(cx - 1.5, 330, 5.5, 'rgba(255,255,255,0.17)', 13);
  const flank = g.createLinearGradient(cx + 3, 0, cx + 20, 0);
  flank.addColorStop(0, 'rgba(110,50,130,0)'); flank.addColorStop(0.45, 'rgba(110,50,130,0.15)'); flank.addColorStop(1, 'rgba(110,50,130,0)');
  g.save(); g.beginPath(); g.ellipse(cx + 11, 322, 9, 26, 0, 0, Math.PI * 2); g.clip(); g.fillStyle = flank; g.fillRect(cx + 3, 292, 17, 60); g.restore();
  soft(cx - 1, 342, 11, 'rgba(255,255,255,0.42)', 8);
  soft(cx, 360, 16, 'rgba(60,24,80,0.36)', 7);
  for (const s of [-1, 1]) {
    soft(cx + s * 7.8, 352.5, 5.2, 'rgba(50,14,56,0.8)', 2.4);
    soft(cx + s * 14.5, 347, 6, 'rgba(110,50,120,0.28)', 6.5);
  }
  // The dip above the lip.
  soft(cx, 368, 5, 'rgba(90,40,100,0.22)', 8);
  g.restore();

  // ---- Eyes.
  const look = pose.look * 4.4;
  for (const s of [-1, 1]) {
    const open = pose.shut === 1 || (pose.shut === 2 && s === 1) ? 0.06 : 1;
    const ex = cx + s * 34.5, ey = 300;
    const inX = ex - s * 20, outX = ex + s * 22, outY = ey - 6.5;
    // Shadow on the lid: smoked blue, hot at the outer corner.
    soft(ex + s * 3, ey - 9, 27, 'rgba(20,40,170,0.50)', 13);
    soft(outX + s * 2, outY - 3, 15, 'rgba(255,40,170,0.40)', 9);
    const shape = () => {
      g.beginPath();
      g.moveTo(inX, ey + 4);
      g.bezierCurveTo(ex - s * 12, ey - 5.4 * open, ex + s * 5, ey - 13 * open, outX, outY);
      g.bezierCurveTo(ex + s * 12, ey + 6.4 * open, ex - s * 8, ey + 6.6 * open, inX, ey + 4);
      g.closePath();
    };
    const white = g.createLinearGradient(0, ey - 12, 0, ey + 8);
    white.addColorStop(0, 'rgb(170,180,214)'); white.addColorStop(0.5, 'rgb(244,246,255)'); white.addColorStop(1, 'rgb(214,214,236)');
    g.fillStyle = white; shape(); g.fill();
    if (open === 1) {
      g.save(); shape(); g.clip();
      const ix = ex + look, iy = ey - 2.2;
      round(ix, iy, () => {
        const iris = g.createRadialGradient(ix, iy, 1, ix, iy, 11.6);
        iris.addColorStop(0, 'rgb(4,3,5)');
        iris.addColorStop(0.4, 'rgb(34,18,14)');
        iris.addColorStop(0.7, 'rgb(84,48,28)');
        iris.addColorStop(0.82, 'rgb(96,200,230)');
        iris.addColorStop(0.88, 'rgb(170,244,255)');
        iris.addColorStop(0.92, 'rgb(20,14,20)');
        iris.addColorStop(1, 'rgb(8,6,10)');
        g.fillStyle = iris; g.beginPath(); g.arc(ix, iy, 11.6, 0, Math.PI * 2); g.fill();
        // An aperture in it: this eye was made.
        g.strokeStyle = 'rgba(200,250,255,0.6)'; g.lineWidth = 0.7;
        g.beginPath(); g.arc(ix, iy, 6.6, 0, Math.PI * 2); g.stroke();
        g.beginPath();
        for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2 + 0.2; g.moveTo(ix + Math.cos(a) * 6.6, iy + Math.sin(a) * 6.6); g.lineTo(ix + Math.cos(a + 0.5) * 9.4, iy + Math.sin(a + 0.5) * 9.4); }
        g.stroke();
        g.fillStyle = 'rgb(2,2,6)'; g.beginPath(); g.arc(ix, iy, 4.3, 0, Math.PI * 2); g.fill();
      });
      const lid = g.createLinearGradient(0, ey - 13, 0, ey - 3);
      lid.addColorStop(0, 'rgba(4,6,40,0.9)'); lid.addColorStop(1, 'rgba(4,6,40,0)');
      g.fillStyle = lid; g.fillRect(ex - 26, ey - 15, 52, 14);
      round(ix, iy, () => {
        g.fillStyle = 'rgba(255,255,255,0.96)'; g.beginPath(); g.arc(ix - 3.6, iy - 3.6, 2.3, 0, Math.PI * 2); g.fill();
        g.fillStyle = 'rgba(255,255,255,0.6)'; g.beginPath(); g.arc(ix + 3.8, iy + 3.4, 1.1, 0, Math.PI * 2); g.fill();
      });
      g.restore();
    }
    // Upper lashes: one dark shape, thickest at the outer third, flicked out into a wing.
    g.fillStyle = 'rgb(6,8,28)';
    g.beginPath();
    g.moveTo(inX - s * 1.5, ey + 4.6);
    g.bezierCurveTo(ex - s * 12, ey - 5.4 * open - 1, ex + s * 5, ey - 13 * open - 1.5, outX, outY - 0.5);
    g.lineTo(outX + s * 12, outY - 9);
    g.bezierCurveTo(outX + s * 6, outY - 3, ex + s * 8, ey - 16.4 * open - (open < 1 ? 3 : 0), ex - s * 2, ey - 12.6 * open - (open < 1 ? 2.4 : 0));
    g.bezierCurveTo(ex - s * 12, ey - 6.6 * open - (open < 1 ? 1.4 : 0), inX + s * 2, ey + 0.2, inX - s * 1.5, ey + 4.6);
    g.fill();
    g.strokeStyle = 'rgba(6,8,28,0.9)'; g.lineWidth = 1; g.lineCap = 'round';
    g.beginPath();
    for (let i = 0; i < 5; i++) { const a = outX - s * i * 4.4, b = outY - 2 + i * -0.8; g.moveTo(a, b + (open < 1 ? 5 : 0)); g.lineTo(a + s * 4.5, b - 5.5 + i * 0.4 + (open < 1 ? 6 : 0)); }
    g.stroke();
    // A line of light drawn along the wing.
    glow(CYAN, 7, () => {
      g.strokeStyle = CYAN; g.lineWidth = 1.3;
      g.beginPath(); g.moveTo(outX - s * 2, outY + 3.2); g.lineTo(outX + s * 15, outY - 6.5); g.stroke();
    });
    soft(ex, ey + 15, 20, 'rgba(90,50,130,0.16)', 6);
    // Lower lashes, the crease, and the brow.
    g.strokeStyle = 'rgba(20,10,50,0.55)'; g.lineWidth = 1;
    g.beginPath(); g.moveTo(outX, outY); g.bezierCurveTo(ex + s * 12, ey + 7.2 * open, ex - s * 4, ey + 7 * open, ex - s * 10, ey + 5.8 * open); g.stroke();
    g.strokeStyle = 'rgba(70,30,110,0.5)'; g.lineWidth = 1.1;
    g.globalAlpha = 0.6; g.beginPath(); g.moveTo(ex + s * 5, ey - 15.4); g.bezierCurveTo(ex + s * 10, ey - 16.6, ex + s * 16, ey - 15.4, outX + s * 2, outY - 5.5); g.stroke(); g.globalAlpha = 1;
    soft(ex - s * 1, ey + 11, 15, 'rgba(255,255,255,0.15)', 3.6);
    // Brows: dark, nearly straight, lifting a little towards the temple.
    g.fillStyle = 'rgb(22,18,34)';
    g.beginPath();
    g.moveTo(ex - s * 23, ey - 20.5);
    g.bezierCurveTo(ex - s * 8, ey - 25.5, ex + s * 10, ey - 28, ex + s * 28, ey - 25.6);
    g.bezierCurveTo(ex + s * 12, ey - 22.4, ex - s * 8, ey - 19.4, ex - s * 22, ey - 14.6);
    g.closePath(); g.fill();
  }

  // ---- Mouth.
  const my = 387;
  const hw = 24 + pose.smile * 2.2;       // half its width
  const cy0 = my - pose.smile * 3;         // where the corners sit: up, when she smiles
  const upper = () => {
    g.beginPath();
    g.moveTo(cx - hw, cy0);
    g.bezierCurveTo(cx - 16, my - 5.5, cx - 9, my - 12.5, cx - 4.6, my - 11.5);
    g.quadraticCurveTo(cx, my - 8.6, cx + 4.6, my - 11.5);
    g.bezierCurveTo(cx + 9, my - 12.5, cx + 16, my - 5.5, cx + hw, cy0);
    g.quadraticCurveTo(cx + 11, my + 2.4, cx, my + 1.4);
    g.quadraticCurveTo(cx - 11, my + 2.4, cx - hw, cy0);
    g.closePath();
  };
  const lower = () => {
    g.beginPath();
    g.moveTo(cx - hw, cy0);
    g.quadraticCurveTo(cx - 11, my + 2.4, cx, my + 1.4);
    g.quadraticCurveTo(cx + 11, my + 2.4, cx + hw, cy0);
    g.bezierCurveTo(cx + 16, my + 15.5, cx + 7.5, my + 19.5, cx, my + 19.5);
    g.bezierCurveTo(cx - 7.5, my + 19.5, cx - 16, my + 15.5, cx - hw, cy0);
    g.closePath();
  };
  soft(cx, my + 26, 22, 'rgba(50,20,80,0.36)', 8);
  const lipU = g.createLinearGradient(0, my - 12, 0, my + 2);
  lipU.addColorStop(0, 'rgb(190,34,110)'); lipU.addColorStop(1, 'rgb(120,14,74)');
  g.fillStyle = lipU; upper(); g.fill();
  const lipL = g.createLinearGradient(0, my, 0, my + 19);
  lipL.addColorStop(0, 'rgb(150,20,90)'); lipL.addColorStop(0.5, 'rgb(232,56,140)'); lipL.addColorStop(1, 'rgb(170,30,104)');
  g.fillStyle = lipL; lower(); g.fill();
  g.save(); lower(); g.clip();
  soft(cx - 5, my + 8.5, 13, 'rgba(255,255,255,0.62)', 3.4);
  soft(cx + 12, my + 9, 6, 'rgba(160,230,255,0.4)', 2.4);
  g.restore();
  g.save(); upper(); g.clip();
  soft(cx - 9, my - 7, 7, 'rgba(255,255,255,0.3)', 2.6);
  g.restore();
  g.strokeStyle = 'rgba(50,4,30,0.95)'; g.lineWidth = 1.4;
  g.beginPath(); g.moveTo(cx - hw + 0.5, cy0); g.quadraticCurveTo(cx - 11, my + 2.6, cx, my + 1.5); g.quadraticCurveTo(cx + 11, my + 2.6, cx + hw - 0.5, cy0); g.stroke();
  if (pose.smile) for (const s of [-1, 1]) soft(cx + s * (hw + 4), cy0 - 1, 6, 'rgba(70,30,90,0.3)', 5);
  soft(cx, my - 15, 6, 'rgba(255,255,255,0.30)', 3);

  // ---- What was added to her: traces under the skin, a mark under one eye.
  glow(CYAN, 8, () => {
    g.strokeStyle = 'rgba(130,236,255,0.95)'; g.lineWidth = 1.1; g.lineJoin = 'miter';
    g.beginPath();
    g.moveTo(cx - 74, 300); g.lineTo(cx - 66, 324); g.lineTo(cx - 66, 344); g.lineTo(cx - 56, 356); g.lineTo(cx - 56, 376);
    g.moveTo(cx - 70, 318); g.lineTo(cx - 60, 330); g.lineTo(cx - 60, 340);
    g.moveTo(cx - 66, 344); g.lineTo(cx - 72, 352); g.lineTo(cx - 70, 372);
    g.stroke();
    g.fillStyle = CYAN;
    for (const [x, y] of [[cx - 56, 378], [cx - 60, 342], [cx - 70, 374]]) { g.beginPath(); g.arc(x, y, 1.8, 0, Math.PI * 2); g.fill(); }
  });
  // A seam along the jaw, where the face was fitted.
  g.strokeStyle = 'rgba(30,14,60,0.5)'; g.lineWidth = 1;
  g.beginPath(); g.moveTo(cx + 70, 356); g.bezierCurveTo(cx + 62, 384, cx + 50, 408, cx + 32, 424); g.stroke();
  g.strokeStyle = 'rgba(255,255,255,0.4)'; g.lineWidth = 0.6;
  g.beginPath(); g.moveTo(cx + 71, 357); g.bezierCurveTo(cx + 63, 385, cx + 51, 409, cx + 33, 425); g.stroke();
  glow(ink.a, 6, () => { g.fillStyle = ink.a; for (const [x, y] of [[cx + 66, 370], [cx + 55, 399]]) { g.beginPath(); g.arc(x, y, 1.6, 0, Math.PI * 2); g.fill(); } });
  glow(ink.a, 6, () => {
    g.fillStyle = 'rgba(255,255,255,0.92)';
    for (const [x, w] of [[24, 2], [28, 1], [31, 3], [36, 1], [39, 2], [43, 1], [46, 3]]) g.fillRect(cx + x, 334, w, 6);
  });
  // Ink on the face: a line down from the lip to the chin, and a run of points on one cheekbone.
  g.strokeStyle = INK; g.fillStyle = INK; g.lineWidth = 1.2;
  g.beginPath(); g.moveTo(cx, my + 23); g.lineTo(cx, 428); g.stroke();
  g.beginPath(); g.moveTo(cx, 414); g.lineTo(cx + 3.6, 420); g.lineTo(cx, 426); g.lineTo(cx - 3.6, 420); g.fill();
  for (const s of [-1, 1]) { g.beginPath(); g.arc(cx + s * 7, 420, 1.1, 0, Math.PI * 2); g.fill(); }
  g.beginPath();
  for (let i = 0; i < 4; i++) { const x = cx + 62 - i * 3.4, y = 346 + i * 9; g.moveTo(x, y); g.lineTo(x - 5.4, y + 3); g.lineTo(x, y + 6); g.closePath(); }
  g.fill();
  g.beginPath();
  for (const [x, y] of [[-49, 318], [-44.5, 320.5], [-40, 318]]) { g.moveTo(cx + x + 1.2, y); g.arc(cx + x, y, 1.2, 0, Math.PI * 2); }
  g.fill();
  // Metal. A ring through the septum, a stud in one nostril, a bar through one brow, two points
  // across the bridge, a ring in the lip, and the ear.
  const METAL = 'rgb(222,230,244)';
  const ball = (x: number, y: number, r: number) => round(x, y, () => {
    g.fillStyle = 'rgb(120,132,160)'; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
    g.fillStyle = METAL; g.beginPath(); g.arc(x - r * 0.25, y - r * 0.25, r * 0.68, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#fff'; g.beginPath(); g.arc(x - r * 0.4, y - r * 0.4, r * 0.3, 0, Math.PI * 2); g.fill();
  });
  const ring = (x: number, y: number, r: number, from: number, to: number) => round(x, y, () => {
    g.strokeStyle = 'rgba(40,30,70,0.7)'; g.lineWidth = 2.6; g.beginPath(); g.arc(x, y + 0.6, r, from, to); g.stroke();
    g.strokeStyle = METAL; g.lineWidth = 1.7; g.beginPath(); g.arc(x, y, r, from, to); g.stroke();
    g.strokeStyle = '#fff'; g.lineWidth = 0.7; g.beginPath(); g.arc(x, y, r, from + (to - from) * 0.55, from + (to - from) * 0.8); g.stroke();
  });
  ring(cx, 354.5, 5.2, 0.12 * Math.PI, 0.88 * Math.PI);
  ball(cx - 4.9, 356.4, 1.5); ball(cx + 4.9, 356.4, 1.5);
  ball(cx - 13.4, 345.5, 1.8);
  ball(cx - 9.5, 297, 1.7); ball(cx + 9.5, 297, 1.7);
  g.strokeStyle = METAL; g.lineWidth = 1.2; g.beginPath(); g.moveTo(cx + 57.5, 267); g.lineTo(cx + 59.5, 279); g.stroke();
  ball(cx + 57.2, 265.6, 2.1); ball(cx + 59.8, 280.4, 2.1);
  ring(cx - 13.5, my + 17, 4.6, -0.2 * Math.PI, 1.15 * Math.PI);
  // The ear: a bar across the top of it, rings down the edge, a tunnel in the lobe with a drop.
  g.strokeStyle = 'rgba(40,30,70,0.7)'; g.lineWidth = 3; g.beginPath(); g.moveTo(cx + 83, 284); g.lineTo(cx + 101, 300); g.stroke();
  g.strokeStyle = METAL; g.lineWidth = 1.8; g.beginPath(); g.moveTo(cx + 83, 283.4); g.lineTo(cx + 101, 299.4); g.stroke();
  ball(cx + 82.4, 283, 2.2); ball(cx + 101.6, 300, 2.2);
  ring(cx + 99.5, 313, 4, -0.5 * Math.PI, 0.9 * Math.PI);
  ring(cx + 97, 325, 4, -0.5 * Math.PI, 0.9 * Math.PI);
  ring(cx + 92.5, 336, 4, -0.5 * Math.PI, 0.95 * Math.PI);
  g.fillStyle = 'rgb(14,12,24)'; g.beginPath(); g.arc(cx + 81.5, 343.5, 4.6, 0, Math.PI * 2); g.fill();
  ring(cx + 81.5, 343.5, 4.6, 0, Math.PI * 2);
  g.strokeStyle = METAL; g.lineWidth = 1; g.beginPath(); g.moveTo(cx + 81.5, 348); g.lineTo(cx + 81.5, 366); g.stroke();
  glow(ink.a, 8, () => { g.fillStyle = ink.a; g.beginPath(); g.moveTo(cx + 81.5, 365); g.lineTo(cx + 85, 372); g.lineTo(cx + 81.5, 381); g.lineTo(cx + 78, 372); g.fill(); });
  g.restore();

  // ---- Hair in front. One side is clipped to the skin, with lines cut into it. Everything else
  // is swept across from that parting: a fringe cut on a slant and hacked short, and one long
  // lock past the collar.
  const stubble = () => {
    g.beginPath();
    g.moveTo(cx + 34, 172);
    g.bezierCurveTo(cx + 70, 172, cx + 98, 206, cx + 93, 256);
    g.lineTo(cx + 86, 300); g.lineTo(cx + 76, 290);
    g.bezierCurveTo(cx + 78, 262, cx + 70, 232, cx + 52, 210);
    g.closePath();
  };
  const shaved = g.createLinearGradient(cx + 40, 0, cx + 96, 0);
  shaved.addColorStop(0, 'rgb(20,40,124)'); shaved.addColorStop(1, 'rgb(40,50,150)');
  g.fillStyle = shaved;
  stubble(); g.fill();
  g.save(); stubble(); g.clip();
  // Stubble: short dark roots, the blue only just grown out.
  g.strokeStyle = 'rgba(8,12,50,0.55)'; g.lineWidth = 0.8;
  g.beginPath();
  for (let i = 0; i < 220; i++) { const x = cx + 34 + ((i * 37) % 64), y = 172 + ((i * 53) % 130); g.moveTo(x, y); g.lineTo(x + 1.6, y + 2.6); }
  g.stroke();
  // Three lines cut through it down to the skin.
  g.strokeStyle = 'rgba(236,196,200,0.9)'; g.lineWidth = 1.5;
  g.beginPath();
  for (let i = 0; i < 3; i++) { g.moveTo(cx + 60 + i * 5, 206 + i * 12); g.bezierCurveTo(cx + 76 + i * 4, 222 + i * 12, cx + 84 + i * 2, 246 + i * 10, cx + 84 + i * 2, 268 + i * 9); }
  g.stroke();
  soft(cx + 96, 240, 34, 'rgba(255,60,170,0.4)');
  g.restore();

  const front = g.createLinearGradient(cx + 56, 150, cx - 100, 560);
  front.addColorStop(0, 'rgb(8,14,60)');
  front.addColorStop(0.1, 'rgb(22,70,200)');
  front.addColorStop(0.34, 'rgb(40,118,250)');
  front.addColorStop(0.8, 'rgb(36,112,244)');
  front.addColorStop(1, 'rgb(130,236,255)');
  const fringe = () => {
    g.beginPath();
    g.moveTo(cx + 58, 214);
    g.bezierCurveTo(cx + 54, 190, cx + 46, 178, cx + 34, 170);
    g.bezierCurveTo(cx + 6, 142, cx - 54, 136, cx - 86, 186);
    g.bezierCurveTo(cx - 106, 220, cx - 102, 262, cx - 94, 294);
    // The cut edge: on a slant, in clumps, some of it hacked shorter than the rest.
    for (const [x, y] of [[-86, 285], [-76, 289], [-70, 278], [-54, 281], [-47, 267], [-31, 271], [-25, 259], [-8, 262], [-1, 248], [16, 250], [23, 237], [39, 238], [48, 224]]) g.lineTo(cx + x, y);
    g.closePath();
  };
  g.fillStyle = front;
  fringe(); g.fill();
  // The long side, cut to a point.
  const lock = () => {
    g.beginPath();
    g.moveTo(cx - 94, 232);
    g.bezierCurveTo(cx - 76, 300, cx - 88, 390, cx - 76, 458);
    g.lineTo(cx - 50, 548); g.lineTo(cx - 92, 540); g.lineTo(cx - 124, 572);
    g.bezierCurveTo(cx - 146, 440, cx - 138, 300, cx - 94, 232);
    g.closePath();
  };
  lock(); g.fill();
  // Shine across the sweep of the fringe.
  g.save(); fringe(); g.clip();
  for (let i = 0; i < 9; i++) {
    g.strokeStyle = 'rgba(176,234,255,0.075)'; g.lineWidth = 34 - i * 3.6;
    g.beginPath(); g.moveTo(cx - 104, 232); g.quadraticCurveTo(cx - 30, 176, cx + 60, 196); g.stroke();
  }
  // Roots, dark at the parting.
  for (let i = 0; i < 5; i++) {
    g.strokeStyle = 'rgba(4,6,30,0.11)'; g.lineWidth = 22 - i * 4;
    g.beginPath(); g.moveTo(cx + 60, 216); g.bezierCurveTo(cx + 54, 190, cx + 46, 178, cx + 30, 166); g.stroke();
  }
  g.restore();
  // Strands. Dark ones part it, bright ones are the fibres that carry light.
  g.lineCap = 'round';
  for (let i = 0; i < 48; i++) {
    const u = i / 47;
    const x0 = cx + 56 - u * 70, y0 = 208 - u * 62 + u * u * 6;
    const x1 = cx + 50 - u * 144, y1 = 224 + u * 66 + ((i * 7) % 6);
    g.strokeStyle = i % 4 === 0 ? 'rgba(180,238,255,0.5)' : 'rgba(6,18,90,0.36)'; g.lineWidth = i % 4 === 0 ? 0.8 : 1;
    g.beginPath(); g.moveTo(x0, y0); g.bezierCurveTo(x0 - 18 - u * 40, y0 - 4 + u * 10, x1 + 6, y1 - 40, x1, y1); g.stroke();
  }
  for (let i = 0; i < 14; i++) {
    const u = i / 13;
    g.strokeStyle = i % 3 === 1 ? 'rgba(170,236,255,0.55)' : 'rgba(6,18,90,0.4)'; g.lineWidth = 1;
    g.beginPath(); g.moveTo(cx - 94 - u * 12, 250 + u * 8); g.bezierCurveTo(cx - 84 - u * 36, 330, cx - 84 - u * 38, 440, cx - 54 - u * 66, 546 + u * 20 - Math.abs(u - 0.55) * 30); g.stroke();
  }
  // Two fibres run through the long side, one pink and one white-blue.
  glow(ink.a, 8, () => { g.strokeStyle = ink.a; g.lineWidth = 4; g.beginPath(); g.moveTo(cx - 102, 262); g.bezierCurveTo(cx - 112, 340, cx - 112, 450, cx - 98, 540); g.stroke(); });
  glow(CYAN, 8, () => { g.strokeStyle = 'rgba(200,248,255,0.95)'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(cx - 90, 262); g.bezierCurveTo(cx - 92, 340, cx - 90, 440, cx - 66, 536); g.stroke(); });
  // The ends are lit, as cut optical fibre is.
  glow(CYAN, 12, () => {
    g.strokeStyle = 'rgba(190,246,255,0.95)'; g.lineWidth = 2;
    g.beginPath(); g.moveTo(cx - 50, 548); g.lineTo(cx - 92, 540); g.lineTo(cx - 124, 572); g.stroke();
  });
  // Rim light on the outline: cold on one side, pink on the clipped one.
  glow(CYAN, 10, () => { g.strokeStyle = 'rgba(120,220,255,0.7)'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(cx - 122, 560); g.bezierCurveTo(cx - 142, 440, cx - 140, 240, cx - 80, 166); g.stroke(); });
  glow(ink.a, 10, () => { g.strokeStyle = ink.a; g.globalAlpha = 0.75; g.lineWidth = 1.6; g.beginPath(); g.moveTo(cx + 74, 158); g.bezierCurveTo(cx + 92, 178, cx + 97, 214, cx + 93, 252); g.stroke(); });

  // A display floating in front of one eye: a ring, its ticks, a reading.
  glow(CYAN, 6, () => {
    g.strokeStyle = 'rgba(150,240,255,0.7)'; g.lineWidth = 1;
    g.beginPath(); g.arc(cx + 38, 297, 31, 0.5, 2.2); g.stroke();
    g.lineWidth = 0.8; g.beginPath();
    for (let i = 0; i < 5; i++) { const a = 0.7 + i * 0.3; g.moveTo(cx + 38 + Math.cos(a) * 31, 297 + Math.sin(a) * 31); g.lineTo(cx + 38 + Math.cos(a) * 35, 297 + Math.sin(a) * 35); }
    g.moveTo(cx + 69, 297); g.lineTo(cx + 84, 297); g.moveTo(cx + 84, 297); g.lineTo(cx + 92, 289);
    g.stroke();
  });

  g.restore();

  if (caption) caption(g, W, H);
}

// What the screen does to the picture: bloom, grain, the grid of its lamps, the joins between
// its panels, one panel that is failing, and on one frame a tear.
function finishScreen(g: G, canvas: HTMLCanvasElement, torn: boolean, seed: number): void {
  const small = document.createElement('canvas');
  small.width = W / 6; small.height = H / 6;
  (small.getContext('2d') as G).drawImage(canvas, 0, 0, small.width, small.height);
  g.globalCompositeOperation = 'lighter';
  g.globalAlpha = 0.1;
  g.drawImage(small, 0, 0, W, H);
  g.globalAlpha = 1;
  g.globalCompositeOperation = 'source-over';
  if (torn) {
    const copy = document.createElement('canvas');
    copy.width = canvas.width; copy.height = canvas.height;
    (copy.getContext('2d') as G).drawImage(canvas, 0, 0);
    for (const [y, tall, shift] of [[196, 20, 22], [318, 11, -30], [402, 30, 12], [520, 8, 40]]) g.drawImage(copy, 0, y, W, tall, shift, y, W, tall);
    g.globalCompositeOperation = 'lighter';
    g.globalAlpha = 0.28;
    g.drawImage(copy, 7, 0);
    g.globalAlpha = 1;
    g.globalCompositeOperation = 'source-over';
    g.fillStyle = 'rgba(120,236,255,0.5)';
    g.fillRect(0, 329, W, 2);
  }
  const data = g.getImageData(0, 0, canvas.width, canvas.height);
  const px = data.data;
  let n = 12345 + seed * 977;
  for (let i = 0; i < px.length; i += 4) {
    n = (n * 1664525 + 1013904223) >>> 0;
    const d = ((n >>> 24) - 128) * 0.085;
    px[i] += d; px[i + 1] += d; px[i + 2] += d;
  }
  g.putImageData(data, 0, 0);
  g.fillStyle = 'rgba(0,0,8,0.16)';
  for (let y = 0; y < H; y += 3) g.fillRect(0, y, W, 1);
  g.fillStyle = 'rgba(0,0,8,0.09)';
  for (let x = 0; x < W; x += 3) g.fillRect(x, 0, 1, H);
  g.fillStyle = 'rgba(0,0,0,0.34)';
  for (let x = 140; x < W; x += 140) g.fillRect(x, 0, 1, H);
  for (let y = 113; y < H; y += 113) g.fillRect(0, y, W, 1);
  // One panel is on its way out: dimmer than its neighbours, and on the torn frame, off.
  g.fillStyle = torn ? 'rgba(0,0,6,0.9)' : 'rgba(0,4,30,0.26)';
  g.fillRect(280, 452, 140, 113);
}


// What makes a picture of her into light standing in the air: a cold tint, fine dark lines you
// can see through, and nothing at all below the chest.
function finishProjection(g: G, w: number, h: number, fadeFrom: number): void {
  g.globalCompositeOperation = 'source-atop';
  g.fillStyle = 'rgba(70,170,255,0.2)';
  g.fillRect(0, 0, w, h);
  g.globalCompositeOperation = 'destination-out';
  g.fillStyle = 'rgba(0,0,0,0.34)';
  for (let y = 0; y < h; y += 4) g.fillRect(0, y, w, 1.3);
  const fade = g.createLinearGradient(0, fadeFrom, 0, h);
  fade.addColorStop(0, 'rgba(0,0,0,0)');
  fade.addColorStop(1, 'rgba(0,0,0,1)');
  g.fillStyle = fade;
  g.fillRect(0, fadeFrom, w, h - fadeFrom);
  g.globalCompositeOperation = 'source-over';
}

// Her forearm and hand, palm out, fingers up: what comes out of the screen when she reaches.
// 260 x 560, the wrist about half way up, fading away below the elbow.
function drawArm(g: G, ink: FaceInk): void {
  const CYAN = 'rgb(110,230,255)';
  const SKIN = 'rgb(238,212,194)', EDGE = 'rgba(60,30,90,0.55)';
  const limb = (x0: number, y0: number, x1: number, y1: number, w0: number, w1: number, colour: string) => {
    // A tapered limb with round ends.
    const a = Math.atan2(y1 - y0, x1 - x0) + Math.PI / 2;
    g.fillStyle = colour;
    g.beginPath();
    g.moveTo(x0 + Math.cos(a) * w0, y0 + Math.sin(a) * w0);
    g.lineTo(x1 + Math.cos(a) * w1, y1 + Math.sin(a) * w1);
    g.arc(x1, y1, w1, a, a + Math.PI, true);
    g.lineTo(x0 - Math.cos(a) * w0, y0 - Math.sin(a) * w0);
    g.arc(x0, y0, w0, a + Math.PI, a, true);
    g.fill();
  };
  const both = (x0: number, y0: number, x1: number, y1: number, w0: number, w1: number) => { limb(x0, y0, x1, y1, w0 + 1.3, w1 + 1.3, EDGE); limb(x0, y0, x1, y1, w0, w1, SKIN); };
  // Forearm, thumb, palm, then the fingers over the palm.
  both(130, 560, 130, 318, 44, 27);
  both(98, 282, 56, 214, 15, 11.5);
  both(56, 214, 44, 180, 11.5, 10);
  g.fillStyle = EDGE;
  g.beginPath(); g.moveTo(101, 322); g.bezierCurveTo(86, 290, 80, 240, 86, 196); g.bezierCurveTo(110, 180, 150, 180, 176, 198); g.bezierCurveTo(182, 240, 174, 290, 159, 322); g.closePath(); g.fill();
  g.fillStyle = SKIN;
  g.beginPath(); g.moveTo(102.5, 321); g.bezierCurveTo(88, 290, 82, 240, 87.5, 197); g.bezierCurveTo(110, 182, 150, 182, 174.5, 199); g.bezierCurveTo(180, 240, 172, 290, 157.5, 321); g.closePath(); g.fill();
  const fingers: [number, number, number, number, number, number][] = [[97, 204, 82, 118, 10.5, 8.6], [119, 196, 114, 92, 11, 9], [142, 196, 148, 98, 10.6, 8.8], [163, 206, 178, 132, 9.4, 7.8]];
  for (const [x0, y0, x1, y1, w0, w1] of fingers) both(x0, y0, x1, y1, w0, w1);
  // Light: cold from one side, pink from the other, the same as on her face.
  g.globalCompositeOperation = 'source-atop';
  const cold = g.createLinearGradient(40, 0, 130, 0);
  cold.addColorStop(0, 'rgba(40,150,255,0.6)'); cold.addColorStop(1, 'rgba(40,150,255,0)');
  g.fillStyle = cold; g.fillRect(0, 0, 130, 560);
  const hot = g.createLinearGradient(200, 0, 130, 0);
  hot.addColorStop(0, 'rgba(255,40,160,0.56)'); hot.addColorStop(1, 'rgba(255,40,160,0)');
  g.fillStyle = hot; g.fillRect(130, 0, 130, 560);
  // The creases of the palm and the joints of the fingers.
  g.strokeStyle = 'rgba(120,60,110,0.5)'; g.lineWidth = 1.2; g.lineCap = 'round';
  g.beginPath();
  g.moveTo(96, 232); g.bezierCurveTo(118, 222, 146, 226, 168, 216);
  g.moveTo(94, 252); g.bezierCurveTo(120, 246, 140, 262, 150, 300);
  g.moveTo(112, 236); g.bezierCurveTo(108, 260, 112, 288, 122, 310);
  for (const [x0, y0, x1, y1, w0] of fingers) for (const u of [0.36, 0.68]) { const x = x0 + (x1 - x0) * u, y = y0 + (y1 - y0) * u; g.moveTo(x - w0 * 0.6, y + 1); g.lineTo(x + w0 * 0.6, y - 1); }
  g.stroke();
  // Ink: bands round the forearm, a row of marks between them, a diamond in the palm.
  g.strokeStyle = 'rgba(10,14,48,0.82)'; g.fillStyle = 'rgba(10,14,48,0.82)'; g.lineCap = 'butt';
  g.lineWidth = 5; g.beginPath(); g.moveTo(94, 392); g.quadraticCurveTo(130, 402, 166, 392); g.stroke();
  g.lineWidth = 1.6; g.beginPath(); g.moveTo(92, 404); g.quadraticCurveTo(130, 414, 168, 404); g.moveTo(98, 372); g.quadraticCurveTo(130, 381, 162, 372); g.stroke();
  g.beginPath();
  for (let i = 0; i < 6; i++) { const x = 104 + i * 10.4, y = 428 + Math.sin((i / 5) * Math.PI) * 5; g.moveTo(x, y); g.lineTo(x + 4, y + 7); g.lineTo(x - 4, y + 7); g.closePath(); }
  g.fill();
  g.lineWidth = 1.4; g.beginPath(); g.moveTo(130, 256); g.lineTo(141, 272); g.lineTo(130, 288); g.lineTo(119, 272); g.closePath(); g.moveTo(130, 264); g.lineTo(130, 280); g.moveTo(124, 272); g.lineTo(136, 272); g.stroke();
  g.globalCompositeOperation = 'source-over';
  // Metal on two fingers, lacquer on the nails, and a trace of light from the wrist to a fingertip.
  for (const [k, u] of [[1, 0.2], [3, 0.26], [1, 0.52]] as [number, number][]) {
    const [x0, y0, x1, y1, w0] = fingers[k];
    const x = x0 + (x1 - x0) * u, y = y0 + (y1 - y0) * u;
    g.strokeStyle = 'rgb(222,230,244)'; g.lineWidth = 3.4; g.beginPath(); g.moveTo(x - w0 * 0.95, y + 1.2); g.lineTo(x + w0 * 0.95, y - 1.2); g.stroke();
    g.strokeStyle = '#fff'; g.lineWidth = 1; g.beginPath(); g.moveTo(x - w0 * 0.5, y - 0.4); g.lineTo(x + w0 * 0.1, y - 1.2); g.stroke();
  }
  g.save(); g.shadowColor = ink.a; g.shadowBlur = 8; g.fillStyle = ink.a;
  for (const [x0, y0, x1, y1, , w1] of [...fingers, [56, 214, 44, 180, 11.5, 10] as [number, number, number, number, number, number]]) {
    const a = Math.atan2(y1 - y0, x1 - x0);
    g.save(); g.translate(x1 + Math.cos(a) * 1.5, y1 + Math.sin(a) * 1.5); g.rotate(a);
    g.beginPath(); g.ellipse(0, 0, w1 * 0.95, w1 * 0.62, 0, 0, Math.PI * 2); g.fill();
    g.restore();
  }
  g.restore();
  g.save(); g.shadowColor = CYAN; g.shadowBlur = 8; g.strokeStyle = 'rgba(150,240,255,0.95)'; g.lineWidth = 1.3; g.lineJoin = 'miter';
  g.beginPath(); g.moveTo(140, 470); g.lineTo(140, 350); g.lineTo(150, 334); g.lineTo(150, 300); g.lineTo(143, 240); g.lineTo(145, 150);
  g.moveTo(150, 334); g.lineTo(160, 318); g.lineTo(162, 260);
  g.stroke();
  g.fillStyle = CYAN; for (const [x, y] of [[145, 148], [162, 258], [140, 472]]) { g.beginPath(); g.arc(x, y, 2.2, 0, Math.PI * 2); g.fill(); }
  g.restore();
}

/** How she holds herself in one frame. */
interface Pose {
  /** Where the eyes go: -1 to the picture's left, 1 to its right. */
  look: -1 | 0 | 1;
  /** 0 open, 1 both shut, 2 a wink. */
  shut: 0 | 1 | 2;
  /** Head on one side, in radians. */
  tilt: number;
  smile: 0 | 1;
  /** The picture tears. */
  torn?: boolean;
  /** She is not in the picture: she has stepped out of it. */
  away?: boolean;
}

/**
 * The frames. 0 looking at you, 1 and 4 a glance to either side, 2 the screen
 * tears, 3 a blink, 5 head on one side with a smile, 6 a wink, 7 the empty
 * screen she leaves behind when she is standing in front of it.
 */
const POSES: Pose[] = [
  { look: 0, shut: 0, tilt: 0, smile: 0 },
  { look: -1, shut: 0, tilt: 0, smile: 0 },
  { look: 0, shut: 0, tilt: 0, smile: 0, torn: true },
  { look: 0, shut: 1, tilt: 0, smile: 0 },
  { look: 1, shut: 0, tilt: 0, smile: 0 },
  { look: 0, shut: 0, tilt: 0.11, smile: 1 },
  { look: 0, shut: 2, tilt: -0.09, smile: 1 },
  { look: 0, shut: 0, tilt: 0, smile: 0, away: true },
];
export type FaceFrame = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7;
export const AWAY: FaceFrame = 7;

const blank = (w: number, h: number, read = false): [HTMLCanvasElement, G] => {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  return [canvas, canvas.getContext('2d', read ? { willReadFrequently: true } : undefined) as G];
};

/** One frame of her as a screen shows it. `caption` writes the line along the bottom. */
export function portrait(ink: FaceInk, frame: FaceFrame, caption: Caption): HTMLCanvasElement {
  const [canvas, g] = blank(W, H, true);
  drawPortrait(g, ink, POSES[frame], caption, false);
  finishScreen(g, canvas, !!POSES[frame].torn, frame);
  return canvas;
}

/** The same frame as light standing in the air: no city behind her, see-through, gone below the chest. */
export function projection(ink: FaceInk, frame: FaceFrame): HTMLCanvasElement {
  const [canvas, g] = blank(W, H);
  drawPortrait(g, ink, POSES[frame], null, true);
  finishProjection(g, W, H, 500);
  return canvas;
}

export const ARM = { w: 260, h: 560, /** Where the wrist is, from the top. */ wrist: 330 };
/** Her forearm and hand, as the same kind of light. */
export function arm(ink: FaceInk): HTMLCanvasElement {
  const [canvas, g] = blank(ARM.w, ARM.h);
  drawArm(g, ink);
  finishProjection(g, ARM.w, ARM.h, 380);
  return canvas;
}

/**
 * What each screen has her doing. No two next to each other are the same.
 *   0  she has stepped out of it and stands in front, looking up and down the street
 *   1  she stays in it and reaches an arm out over the street
 *   2  she stays in it, winks, and waves
 *   3  the screen is failing: she tilts her head one way, then the other, and the picture tears
 */
export type Act = 0 | 1 | 2 | 3;

/**
 * Which frame a screen shows at time `t`. A blink lasts as long as a blink
 * does. `phase` puts each screen out of step with the others, and `toward`
 * is which side of the picture the street is on, so that when she looks
 * away it is at the traffic.
 */
export function faceFrame(t: number, phase: number, act: Act = 3, toward: -1 | 0 | 1 = 0): FaceFrame {
  const u = (t + phase * 2.7) % 12;
  const blink = (u > 2 && u < 2.13) || (u > 7.4 && u < 7.53) || (u > 7.75 && u < 7.86);
  if (act === 3) {
    if ((u > 1.2 && u < 1.3) || (u > 5 && u < 5.16) || (u > 9.6 && u < 9.7)) return 2;
    if (blink) return 3;
    return u % 6 < 3.2 ? 0 : 5;
  }
  if (blink) return 3;
  if (act === 1) return u > 4 && u < 9 ? 5 : 0;
  if (act === 2) return u > 3 && u < 6.4 ? 6 : u > 9.2 ? 5 : 0;
  if (u > 3.4 && u < 6.2) return toward < 0 ? 1 : 4;
  if (u > 8.8 && u < 9.9) return toward < 0 ? 4 : 1;
  return 0;
}
