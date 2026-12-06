import { useEffect, useMemo, useRef, useState } from 'react';
import { loadBadge, renderQrCanvas } from '../share/qr';
import { useCapture } from '../scene/useCapture';

type SharePanelProps = {
  /** Live WebGL canvas for the share card; null on stages without one (e.g. the poster stage). */
  canvas: HTMLCanvasElement | null;
  unitId?: string;
  title?: string;
  /** Deep link encoded in the QR; defaults to the current address. */
  url?: string;
};

const QR_RENDER_SIZE = 640;
const COPIED_NOTICE_MS = 3000;

export function SharePanel({ canvas, unitId, title, url }: SharePanelProps) {
  const [open, setOpen] = useState(false);
  const [badge, setBadge] = useState<HTMLImageElement | null>(null);
  const [badgeSettled, setBadgeSettled] = useState(false);
  const [copied, setCopied] = useState(false);
  const [copyFailed, setCopyFailed] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const qrRef = useRef<HTMLCanvasElement>(null);
  const copiedTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const link = url ?? (typeof window === 'undefined' ? '' : window.location.href);
  const qrCanvas = useMemo(() => (open ? renderQrCanvas(link, QR_RENDER_SIZE, badge) : null), [open, link, badge]);
  const { capture, isCapturing, error, savedFilename } = useCapture(canvas, { unitId, title, qr: qrCanvas });

  useEffect(() => {
    if (!open || badgeSettled) return;
    let active = true;
    void loadBadge().then((image) => {
      if (!active) return;
      setBadge(image);
      setBadgeSettled(true);
    });
    return () => {
      active = false;
    };
  }, [open, badgeSettled]);

  useEffect(() => {
    const target = qrRef.current;
    const context = target?.getContext('2d');
    if (!target || !context || !qrCanvas) return;
    context.clearRect(0, 0, target.width, target.height);
    context.drawImage(qrCanvas, 0, 0, target.width, target.height);
  }, [qrCanvas]);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    const onPointer = (event: PointerEvent) => {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener('keydown', onKey);
    document.addEventListener('pointerdown', onPointer);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('pointerdown', onPointer);
    };
  }, [open]);

  useEffect(() => () => clearTimeout(copiedTimer.current), []);

  const copyLink = async () => {
    clearTimeout(copiedTimer.current);
    try {
      await navigator.clipboard.writeText(link);
      setCopyFailed(false);
      setCopied(true);
      copiedTimer.current = setTimeout(() => setCopied(false), COPIED_NOTICE_MS);
    } catch {
      setCopied(false);
      setCopyFailed(true);
    }
  };

  return (
    <div className="capture-control share-panel" ref={rootRef}>
      <button className="capture-button" type="button" aria-expanded={open} onClick={() => setOpen((value) => !value)}>
        Share
      </button>
      {open && (
        <div className="share-panel__body" role="dialog" aria-label="Share this view">
          {qrCanvas ? (
            <canvas ref={qrRef} className="share-panel__qr" width={QR_RENDER_SIZE} height={QR_RENDER_SIZE} role="img" aria-label="QR code for this view" />
          ) : (
            <p className="share-panel__fallback">{link}</p>
          )}
          <p className="share-panel__caption">SCAN TO VIEW IN 3D</p>
          <div className="share-panel__actions">
            <button type="button" className="capture-button" onClick={copyLink}>
              {copied ? 'Copied' : 'Copy link'}
            </button>
            <button type="button" className="capture-button" disabled={!canvas || isCapturing || !badgeSettled} onClick={capture}>
              Save share card
            </button>
          </div>
          {!canvas && <p className="share-panel__hint">Not available on this stage</p>}
          {copyFailed && <input className="share-panel__link" readOnly value={link} aria-label="Link" onFocus={(event) => event.currentTarget.select()} />}
          {savedFilename && <p className="capture-saved" role="status">Saved {savedFilename}</p>}
          {error && <p className="capture-error" role="alert">Capture failed. Try again.</p>}
        </div>
      )}
    </div>
  );
}
