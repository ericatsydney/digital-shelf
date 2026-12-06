import { describe, expect, it, vi } from 'vitest';
import { drawQr, qrMatrix, QR_RED, renderQrCanvas } from '../src/share/qr';

function fakeCtx() {
  const fills: string[] = [];
  const ctx = {
    fillStyle: '',
    beginPath: vi.fn(), arc: vi.fn(), rect: vi.fn(), roundRect: vi.fn(),
    fill: vi.fn(function (this: { fillStyle: string }) { fills.push(this.fillStyle); }),
    drawImage: vi.fn(),
  };
  return { ctx: ctx as unknown as CanvasRenderingContext2D, raw: ctx, fills };
}

describe('qrMatrix', () => {
  it('is square, deterministic, and has the finder corner dark', () => {
    const a = qrMatrix('https://x.test/?model=a&stage=b');
    expect(a).toEqual(qrMatrix('https://x.test/?model=a&stage=b'));
    expect(a.every((row) => row.length === a.length)).toBe(true);
    expect(a[0][0]).toBe(true);
  });
  it('uses level H, so it is larger than the same text at low correction would be', () => {
    expect(qrMatrix('https://x.test/').length).toBeGreaterThanOrEqual(29);
  });
});

describe('drawQr', () => {
  it('paints finder patterns red and draws the badge in the middle', () => {
    const { ctx, raw, fills } = fakeCtx();
    const badge = {} as CanvasImageSource;
    const m = qrMatrix('https://x.test/');
    drawQr(ctx, m, 300, badge);
    expect(fills.filter((f) => f === QR_RED).length).toBeGreaterThanOrEqual(6);
    expect(raw.drawImage).toHaveBeenCalledOnce();
    const [, bx, by, bw, bh] = raw.drawImage.mock.calls[0];
    expect(bw).toBe(bh);
    expect(bw * bh).toBeLessThanOrEqual(300 * 300 * 0.15);
    expect(bx + bw / 2).toBeCloseTo(150, 0);
    expect(by + bh / 2).toBeCloseTo(150, 0);
  });
  it('skips the badge when none is given', () => {
    const { ctx, raw } = fakeCtx();
    drawQr(ctx, qrMatrix('https://x.test/'), 300, null);
    expect(raw.drawImage).not.toHaveBeenCalled();
  });
});

describe('renderQrCanvas', () => {
  it('returns null when no 2D context is available', () => {
    const documentRef = { createElement: () => ({ getContext: () => null }) } as unknown as Document;
    expect(renderQrCanvas('x', 100, null, documentRef)).toBeNull();
  });
  it('returns null when the text is too long to encode', () => {
    const documentRef = { createElement: () => ({ getContext: () => ({}) }) } as unknown as Document;
    expect(renderQrCanvas('x'.repeat(5000), 100, null, documentRef)).toBeNull();
  });
});
