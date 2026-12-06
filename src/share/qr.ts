import QRCode from 'qrcode';

export const QR_DARK = '#07111f';
export const QR_LIGHT = '#F5EFDC';
export const QR_RED = '#C8102E';
const QUIET_ZONE = 4;
/** Centre badge side as a fraction of the code side (about 8% of the area, well under level H's 30% recovery). */
const BADGE_RATIO = 0.28;

/** Dark-module matrix of `text` at error-correction level H. Throws if the text does not fit. */
export function qrMatrix(text: string): boolean[][] {
  const qr = QRCode.create(text, { errorCorrectionLevel: 'H' });
  const n = qr.modules.size;
  return Array.from({ length: n }, (_, y) => Array.from({ length: n }, (_, x) => qr.modules.get(x, y) === 1));
}

const inFinder = (x: number, y: number, n: number) =>
  (x < 7 && y < 7) || (x >= n - 7 && y < 7) || (x < 7 && y >= n - 7);

function roundedRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  if (typeof ctx.roundRect === 'function') ctx.roundRect(x, y, w, h, r);
  else ctx.rect(x, y, w, h);
}

/** Loads the favicon-style badge drawn in the middle of the code; resolves null if it cannot load. */
export function loadBadge(src = '/apple-touch-icon.png'): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => resolve(null);
    image.src = src;
  });
}

/** Paints the branded QR into a size x size square: cream card, round dark dots, red finder patterns, centre badge. */
export function drawQr(ctx: CanvasRenderingContext2D, matrix: boolean[][], size: number, badge: CanvasImageSource | null = null): void {
  const n = matrix.length;
  const cell = size / (n + QUIET_ZONE * 2);
  const origin = QUIET_ZONE * cell;
  const codeSide = n * cell;
  const badgeSide = codeSide * BADGE_RATIO;
  const badgeStart = origin + (codeSide - badgeSide) / 2;
  const inBadge = (x: number, y: number) =>
    badge !== null &&
    origin + (x + 1) * cell > badgeStart && origin + x * cell < badgeStart + badgeSide &&
    origin + (y + 1) * cell > badgeStart && origin + y * cell < badgeStart + badgeSide;

  ctx.fillStyle = QR_LIGHT;
  roundedRect(ctx, 0, 0, size, size, cell * 2);
  ctx.fill();

  ctx.fillStyle = QR_DARK;
  for (let y = 0; y < n; y += 1) {
    for (let x = 0; x < n; x += 1) {
      if (!matrix[y][x] || inFinder(x, y, n) || inBadge(x, y)) continue;
      ctx.beginPath();
      ctx.arc(origin + (x + 0.5) * cell, origin + (y + 0.5) * cell, cell * 0.46, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  ctx.fillStyle = QR_RED;
  for (const [fx, fy] of [[0, 0], [n - 7, 0], [0, n - 7]]) {
    const x0 = origin + fx * cell;
    const y0 = origin + fy * cell;
    roundedRect(ctx, x0, y0, cell * 7, cell * 7, cell * 2);
    ctx.fill();
    ctx.fillStyle = QR_LIGHT;
    roundedRect(ctx, x0 + cell, y0 + cell, cell * 5, cell * 5, cell * 1.4);
    ctx.fill();
    ctx.fillStyle = QR_RED;
    roundedRect(ctx, x0 + cell * 2, y0 + cell * 2, cell * 3, cell * 3, cell);
    ctx.fill();
  }

  if (badge) {
    ctx.fillStyle = QR_LIGHT;
    roundedRect(ctx, badgeStart - cell * 0.5, badgeStart - cell * 0.5, badgeSide + cell, badgeSide + cell, cell * 2);
    ctx.fill();
    ctx.drawImage(badge, badgeStart, badgeStart, badgeSide, badgeSide);
  }
}

/** Renders the branded QR for `text` onto a new canvas, or null if the text cannot be encoded or no 2D context exists. */
export function renderQrCanvas(text: string, size: number, badge: CanvasImageSource | null, documentRef: Document = document): HTMLCanvasElement | null {
  try {
    const canvas = documentRef.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    drawQr(ctx, qrMatrix(text), size, badge);
    return canvas;
  } catch {
    return null;
  }
}
