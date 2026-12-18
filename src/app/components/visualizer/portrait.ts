// The woman on the largest screens.
//
// She is invented: no film's character and no real person. A blue bob cut
// long on one side, eyes with an aperture in them, traces of light under the
// skin of one cheek, a seam along the jaw, a display hanging in front of one
// eye. Lit cold from one side and pink from the other, like everything else
// in the street.
//
// Drawn once per look, in four frames, as vector shapes and soft gradients:
// no photograph and no image file. Then `finishScreen` does to it what a
// wall of lamps would: bloom, grain, the grid of the lamps, the joins
// between panels, one panel that is failing.

export const POSTER = { w: 420, h: 678 };
/** 0 looking at you, 1 a glance aside, 2 the screen tears, 3 a blink. */
export type FaceFrame = 0 | 1 | 2 | 3;
export interface FaceInk { a: string; b: string; c: string }
type G = CanvasRenderingContext2D;

const W = POSTER.w;
const H = POSTER.h;
const cx = W / 2;

function drawPortrait(g: G, ink: FaceInk, frame: FaceFrame, caption: (g: G, w: number, h: number) => void): void {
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

  // ---- The city behind her, out of focus.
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

  // ---- Hair behind the head. Long to the collar on one side, cut at the jaw on the other.
  const hairPath = () => {
    g.beginPath();
    g.moveTo(cx - 104, 486);
    g.bezierCurveTo(cx - 128, 400, cx - 132, 236, cx - 74, 168);
    g.bezierCurveTo(cx - 40, 132, cx + 44, 132, cx + 76, 168);
    g.bezierCurveTo(cx + 128, 232, cx + 124, 344, cx + 100, 414);
    g.lineTo(cx + 48, 432); g.lineTo(cx + 40, 300); g.lineTo(cx - 44, 300); g.lineTo(cx - 50, 498);
    g.closePath();
  };
  const hairFill = g.createLinearGradient(0, 130, 0, 500);
  hairFill.addColorStop(0, 'rgb(14,40,150)');
  hairFill.addColorStop(0.45, 'rgb(30,96,236)');
  hairFill.addColorStop(0.82, 'rgb(46,140,255)');
  hairFill.addColorStop(1, 'rgb(120,232,255)');
  glow('rgba(60,140,255,0.8)', 26, () => { g.fillStyle = hairFill; hairPath(); g.fill(); });

  // ---- The head, tilted a little.
  g.save();
  g.translate(cx, 320); g.rotate(-0.035); g.translate(-cx, -320);
  const facePath = () => {
    g.beginPath();
    g.moveTo(cx, 182);
    g.bezierCurveTo(cx + 54, 182, cx + 82, 222, cx + 79, 272);
    g.bezierCurveTo(cx + 78, 314, cx + 72, 354, cx + 54, 394);
    g.bezierCurveTo(cx + 42, 420, cx + 22, 440, cx, 442);
    g.bezierCurveTo(cx - 22, 440, cx - 42, 420, cx - 54, 394);
    g.bezierCurveTo(cx - 72, 354, cx - 78, 314, cx - 79, 272);
    g.bezierCurveTo(cx - 82, 222, cx - 54, 182, cx, 182);
    g.closePath();
  };
  g.fillStyle = 'rgb(226,198,196)';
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
    soft(cx + s * 60, 372, 40, 'rgba(50,20,80,0.40)', 30);
    soft(cx + s * 44, 330, 24, 'rgba(255,255,255,0.22)', 12);
    soft(cx + s * 40, 336, 22, s < 0 ? 'rgba(255,110,170,0.16)' : 'rgba(255,90,170,0.22)', 12);
    soft(cx + s * 44, 432, 40, 'rgba(40,16,70,0.42)', 24);
  }
  soft(cx, 250, 44, 'rgba(255,255,255,0.14)', 26);
  soft(cx, 420, 14, 'rgba(255,255,255,0.20)', 8);
  // Nose: the bridge catches the light, one side falls away, and it casts a little shadow.
  soft(cx - 1.5, 318, 5, 'rgba(255,255,255,0.34)', 26);
  const flank = g.createLinearGradient(cx + 3, 0, cx + 20, 0);
  flank.addColorStop(0, 'rgba(110,50,130,0)'); flank.addColorStop(0.45, 'rgba(110,50,130,0.26)'); flank.addColorStop(1, 'rgba(110,50,130,0)');
  g.save(); g.beginPath(); g.ellipse(cx + 11, 322, 9, 26, 0, 0, Math.PI * 2); g.clip(); g.fillStyle = flank; g.fillRect(cx + 3, 292, 17, 60); g.restore();
  soft(cx - 1, 342, 9, 'rgba(255,255,255,0.42)', 7);
  soft(cx, 360, 16, 'rgba(60,24,80,0.36)', 7);
  for (const s of [-1, 1]) {
    soft(cx + s * 7, 352.5, 5.2, 'rgba(50,14,56,0.8)', 2.4);
    soft(cx + s * 13.5, 347, 6, 'rgba(110,50,120,0.3)', 7);
  }
  // The dip above the lip.
  soft(cx, 368, 5, 'rgba(90,40,100,0.22)', 8);
  g.restore();

  // ---- Eyes.
  const open = frame === 3 ? 0.06 : 1;
  const look = frame === 1 ? -4.2 : 0;
  for (const s of [-1, 1]) {
    const ex = cx + s * 34.5, ey = 300;
    const inX = ex - s * 20, outX = ex + s * 21.5, outY = ey - 5;
    // Shadow on the lid: smoked blue, hot at the outer corner.
    soft(ex + s * 3, ey - 9, 27, 'rgba(20,40,170,0.50)', 13);
    soft(outX + s * 2, outY - 3, 15, 'rgba(255,40,170,0.40)', 9);
    const shape = () => {
      g.beginPath();
      g.moveTo(inX, ey + 2.5);
      g.bezierCurveTo(ex - s * 9, ey - 10.4 * open, ex + s * 9, ey - 12.4 * open, outX, outY);
      g.bezierCurveTo(ex + s * 10, ey + 7.6 * open, ex - s * 8, ey + 6.8 * open, inX, ey + 2.5);
      g.closePath();
    };
    const white = g.createLinearGradient(0, ey - 12, 0, ey + 8);
    white.addColorStop(0, 'rgb(170,180,214)'); white.addColorStop(0.5, 'rgb(244,246,255)'); white.addColorStop(1, 'rgb(214,214,236)');
    g.fillStyle = white; shape(); g.fill();
    if (open === 1) {
      g.save(); shape(); g.clip();
      const ix = ex + look, iy = ey - 2.2;
      const iris = g.createRadialGradient(ix, iy, 1, ix, iy, 11.4);
      iris.addColorStop(0, 'rgb(4,10,40)');
      iris.addColorStop(0.34, 'rgb(10,50,150)');
      iris.addColorStop(0.62, 'rgb(40,170,255)');
      iris.addColorStop(0.86, 'rgb(150,240,255)');
      iris.addColorStop(0.9, 'rgb(8,20,70)');
      iris.addColorStop(1, 'rgb(4,8,30)');
      g.fillStyle = iris; g.beginPath(); g.arc(ix, iy, 11.4, 0, Math.PI * 2); g.fill();
      // An aperture in it: this eye was made.
      g.strokeStyle = 'rgba(200,250,255,0.85)'; g.lineWidth = 0.7;
      g.beginPath(); g.arc(ix, iy, 6.6, 0, Math.PI * 2); g.stroke();
      g.beginPath();
      for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2 + 0.2; g.moveTo(ix + Math.cos(a) * 6.6, iy + Math.sin(a) * 6.6); g.lineTo(ix + Math.cos(a + 0.5) * 9.6, iy + Math.sin(a + 0.5) * 9.6); }
      g.stroke();
      g.fillStyle = 'rgb(2,4,14)'; g.beginPath(); g.arc(ix, iy, 4.1, 0, Math.PI * 2); g.fill();
      const lid = g.createLinearGradient(0, ey - 13, 0, ey - 3);
      lid.addColorStop(0, 'rgba(4,6,40,0.9)'); lid.addColorStop(1, 'rgba(4,6,40,0)');
      g.fillStyle = lid; g.fillRect(ex - 26, ey - 15, 52, 14);
      g.fillStyle = 'rgba(255,255,255,0.96)'; g.beginPath(); g.arc(ix - 3.6, iy - 3.6, 2.3, 0, Math.PI * 2); g.fill();
      g.fillStyle = 'rgba(255,255,255,0.6)'; g.beginPath(); g.arc(ix + 3.8, iy + 3.4, 1.1, 0, Math.PI * 2); g.fill();
      g.restore();
    }
    // Upper lashes: one dark shape, thickest at the outer third, flicked out into a wing.
    g.fillStyle = 'rgb(6,8,28)';
    g.beginPath();
    g.moveTo(inX - s * 1.5, ey + 3);
    g.bezierCurveTo(ex - s * 9, ey - 10.4 * open - 1, ex + s * 9, ey - 12.4 * open - 1.5, outX, outY - 0.5);
    g.lineTo(outX + s * 12, outY - 9);
    g.bezierCurveTo(outX + s * 6, outY - 3, ex + s * 10, ey - 15.8 * open - (open < 1 ? 3 : 0), ex - s * 2, ey - 13.2 * open - (open < 1 ? 2.4 : 0));
    g.bezierCurveTo(ex - s * 10, ey - 11 * open - (open < 1 ? 1.4 : 0), inX + s * 2, ey - 2, inX - s * 1.5, ey + 3);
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
    g.beginPath(); g.moveTo(outX, outY); g.bezierCurveTo(ex + s * 10, ey + 8 * open, ex - s * 4, ey + 7.4 * open, ex - s * 10, ey + 5.6 * open); g.stroke();
    g.strokeStyle = 'rgba(70,30,110,0.5)'; g.lineWidth = 1.1;
    g.beginPath(); g.moveTo(inX + s * 5, ey - 11); g.bezierCurveTo(ex - s * 4, ey - 20, ex + s * 12, ey - 21, outX + s * 2, outY - 10); g.stroke();
    g.fillStyle = 'rgb(16,26,86)';
    g.beginPath();
    g.moveTo(ex - s * 25, ey - 22.5);
    g.bezierCurveTo(ex - s * 10, ey - 31, ex + s * 8, ey - 34, ex + s * 28, ey - 24.5);
    g.bezierCurveTo(ex + s * 10, ey - 29.6, ex - s * 8, ey - 26, ex - s * 24, ey - 17.5);
    g.closePath(); g.fill();
  }

  // ---- Mouth.
  const my = 387;
  const upper = () => {
    g.beginPath();
    g.moveTo(cx - 27, my);
    g.bezierCurveTo(cx - 18, my - 5.5, cx - 10, my - 12.5, cx - 5, my - 11.5);
    g.quadraticCurveTo(cx, my - 8.6, cx + 5, my - 11.5);
    g.bezierCurveTo(cx + 10, my - 12.5, cx + 18, my - 5.5, cx + 27, my);
    g.quadraticCurveTo(cx + 12, my + 2.4, cx, my + 1.4);
    g.quadraticCurveTo(cx - 12, my + 2.4, cx - 27, my);
    g.closePath();
  };
  const lower = () => {
    g.beginPath();
    g.moveTo(cx - 27, my);
    g.quadraticCurveTo(cx - 12, my + 2.4, cx, my + 1.4);
    g.quadraticCurveTo(cx + 12, my + 2.4, cx + 27, my);
    g.bezierCurveTo(cx + 18, my + 15, cx + 8, my + 19, cx, my + 19);
    g.bezierCurveTo(cx - 8, my + 19, cx - 18, my + 15, cx - 27, my);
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
  g.beginPath(); g.moveTo(cx - 26.5, my); g.quadraticCurveTo(cx - 12, my + 2.6, cx, my + 1.5); g.quadraticCurveTo(cx + 12, my + 2.6, cx + 26.5, my); g.stroke();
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
  g.restore();

  // ---- Hair in front: a straight fringe, and a lock down each side of the face.
  const front = g.createLinearGradient(0, 140, 0, 480);
  front.addColorStop(0, 'rgb(16,46,160)');
  front.addColorStop(0.3, 'rgb(40,118,250)');
  front.addColorStop(0.75, 'rgb(34,104,236)');
  front.addColorStop(1, 'rgb(130,236,255)');
  g.fillStyle = front;
  g.beginPath();
  g.moveTo(cx - 88, 276);
  g.bezierCurveTo(cx - 100, 190, cx - 50, 140, cx + 2, 140);
  g.bezierCurveTo(cx + 54, 140, cx + 100, 186, cx + 88, 268);
  // The cut edge, in a few clumps so it is hair and not a hat.
  const edge = [[72, 271], [58, 266], [44, 270], [28, 264], [12, 268], [-6, 263], [-22, 269], [-40, 265], [-56, 272], [-72, 268], [-88, 276]];
  for (const [x, y] of edge) g.lineTo(cx + x, y + (x % 3 === 0 ? 2 : 0));
  g.closePath(); g.fill();
  // The long side.
  g.beginPath();
  g.moveTo(cx - 90, 240);
  g.bezierCurveTo(cx - 74, 300, cx - 84, 380, cx - 70, 440);
  g.lineTo(cx - 52, 500); g.lineTo(cx - 108, 488);
  g.bezierCurveTo(cx - 126, 400, cx - 124, 300, cx - 90, 240);
  g.fill();
  // The short side, cut on a slant.
  g.beginPath();
  g.moveTo(cx + 88, 236);
  g.bezierCurveTo(cx + 74, 290, cx + 78, 350, cx + 62, 398);
  g.lineTo(cx + 50, 434); g.lineTo(cx + 102, 414);
  g.bezierCurveTo(cx + 122, 350, cx + 120, 290, cx + 88, 236);
  g.fill();
  // Strands. Dark ones part it, bright ones are the fibres that carry light.
  g.lineCap = 'round';
  // The shine a straight fringe has: a band of light that follows the curve of the head.
  g.save();
  g.beginPath(); g.moveTo(cx - 92, 280); g.bezierCurveTo(cx - 100, 190, cx - 50, 140, cx + 2, 140); g.bezierCurveTo(cx + 54, 140, cx + 100, 186, cx + 92, 274); g.closePath(); g.clip();
  for (let i = 0; i < 9; i++) {
    g.strokeStyle = 'rgba(176,234,255,0.075)'; g.lineWidth = 34 - i * 3.6;
    g.beginPath(); g.moveTo(cx - 96, 236); g.quadraticCurveTo(cx - 4, 196, cx + 96, 230); g.stroke();
  }
  g.restore();
  for (let i = 0; i < 52; i++) {
    const u = i / 51, x = cx - 86 + u * 172, top = cx - 50 + u * 104;
    g.strokeStyle = i % 4 === 0 ? 'rgba(180,238,255,0.5)' : 'rgba(6,18,90,0.36)'; g.lineWidth = i % 4 === 0 ? 0.8 : 1;
    g.beginPath(); g.moveTo(top, 143 + (u - 0.5) ** 2 * 60); g.bezierCurveTo(top + (u - 0.5) * 20, 180, x - (u - 0.5) * 10, 226, x, 264 + ((i * 7) % 5)); g.stroke();
  }
  // One streak of pink through the long side.
  glow(ink.a, 8, () => {
    g.strokeStyle = ink.a; g.lineWidth = 4.5;
    g.beginPath(); g.moveTo(cx - 100, 268); g.bezierCurveTo(cx - 106, 340, cx - 104, 420, cx - 88, 492); g.stroke();
  });
  for (let i = 0; i < 12; i++) {
    const u = i / 11;
    g.strokeStyle = i % 3 === 1 ? 'rgba(170,236,255,0.55)' : 'rgba(6,18,90,0.4)'; g.lineWidth = 1;
    g.beginPath(); g.moveTo(cx - 92 - u * 10, 262 + u * 6); g.bezierCurveTo(cx - 84 - u * 30, 330, cx - 82 - u * 30, 420, cx - 58 - u * 46, 494 - u * 8); g.stroke();
    g.beginPath(); g.moveTo(cx + 90 + u * 10, 258 + u * 6); g.bezierCurveTo(cx + 80 + u * 30, 310, cx + 82 + u * 28, 370, cx + 56 + u * 42, 428 - u * 14); g.stroke();
  }
  // The ends are lit, as cut optical fibre is.
  glow(CYAN, 12, () => {
    g.strokeStyle = 'rgba(190,246,255,0.95)'; g.lineWidth = 2;
    g.beginPath(); g.moveTo(cx - 108, 488); g.lineTo(cx - 52, 500); g.moveTo(cx + 50, 434); g.lineTo(cx + 102, 414); g.stroke();
  });
  // Rim light on the outline: cold on one side, pink on the other.
  glow(CYAN, 10, () => { g.strokeStyle = 'rgba(120,220,255,0.7)'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(cx - 104, 480); g.bezierCurveTo(cx - 128, 400, cx - 132, 236, cx - 74, 168); g.stroke(); });
  glow(ink.a, 10, () => { g.strokeStyle = ink.a; g.globalAlpha = 0.75; g.lineWidth = 1.6; g.beginPath(); g.moveTo(cx + 76, 168); g.bezierCurveTo(cx + 128, 232, cx + 124, 344, cx + 100, 414); g.stroke(); });

  // A display floating in front of one eye: a ring, its ticks, a reading.
  glow(CYAN, 6, () => {
    g.strokeStyle = 'rgba(150,240,255,0.7)'; g.lineWidth = 1;
    g.beginPath(); g.arc(cx + 38, 297, 31, -2.5, -0.5); g.stroke();
    g.beginPath(); g.arc(cx + 38, 297, 31, 0.5, 2.2); g.stroke();
    g.lineWidth = 0.8; g.beginPath();
    for (let i = 0; i < 9; i++) { const a = -2.4 + i * 0.22; g.moveTo(cx + 38 + Math.cos(a) * 31, 297 + Math.sin(a) * 31); g.lineTo(cx + 38 + Math.cos(a) * (i % 4 === 0 ? 38 : 35), 297 + Math.sin(a) * (i % 4 === 0 ? 38 : 35)); }
    g.moveTo(cx + 69, 297); g.lineTo(cx + 84, 297); g.moveTo(cx + 84, 297); g.lineTo(cx + 92, 289);
    g.stroke();
  });

  // ---- A piece over one ear: a blade of metal with a light on it.
  g.fillStyle = 'rgb(26,30,48)';
  g.beginPath(); g.moveTo(cx + 84, 292); g.lineTo(cx + 104, 250); g.lineTo(cx + 112, 254); g.lineTo(cx + 98, 300); g.lineTo(cx + 96, 334); g.lineTo(cx + 86, 330); g.fill();
  g.strokeStyle = 'rgba(190,210,255,0.8)'; g.lineWidth = 0.9;
  g.beginPath(); g.moveTo(cx + 84, 292); g.lineTo(cx + 104, 250); g.lineTo(cx + 112, 254); g.stroke();
  glow(ink.a, 9, () => { g.fillStyle = ink.a; g.fillRect(cx + 90, 300, 4, 22); });
  glow(CYAN, 8, () => { g.fillStyle = CYAN; g.beginPath(); g.arc(cx + 106, 257, 2.2, 0, Math.PI * 2); g.fill(); });
  caption(g, W, H);
}

// What the screen does to the picture: bloom, grain, the grid of its lamps, the joins between
// its panels, one panel that is failing, and on one frame a tear.
function finishScreen(g: G, canvas: HTMLCanvasElement, frame: FaceFrame): void {
  const small = document.createElement('canvas');
  small.width = W / 6; small.height = H / 6;
  (small.getContext('2d') as G).drawImage(canvas, 0, 0, small.width, small.height);
  g.globalCompositeOperation = 'lighter';
  g.globalAlpha = 0.1;
  g.drawImage(small, 0, 0, W, H);
  g.globalAlpha = 1;
  g.globalCompositeOperation = 'source-over';
  if (frame === 2) {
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
  let n = 12345 + frame * 977;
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
  g.fillStyle = frame === 2 ? 'rgba(0,0,6,0.9)' : 'rgba(0,4,30,0.26)';
  g.fillRect(280, 452, 140, 113);
}


/** One frame of her, finished as a screen shows it. `caption` writes the line along the bottom. */
export function portrait(ink: FaceInk, frame: FaceFrame, caption: (g: G, w: number, h: number) => void): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const g = canvas.getContext('2d', { willReadFrequently: true }) as G;
  drawPortrait(g, ink, frame, caption);
  finishScreen(g, canvas, frame);
  return canvas;
}

/**
 * Which frame to show at time `t`. Mostly she looks straight out. Now and
 * then a glance aside, a blink that lasts as long as a blink does, and
 * rarely a tear in the picture. `phase` puts each screen out of step with
 * the others.
 */
export function faceFrame(t: number, phase: number): FaceFrame {
  const u = (t + phase * 2.7) % 11;
  if ((u > 2 && u < 2.13) || (u > 6.4 && u < 6.53) || (u > 6.75 && u < 6.86)) return 3;
  if (u > 3.6 && u < 5.1) return 1;
  if (u > 9.2 && u < 9.3) return 2;
  return 0;
}
