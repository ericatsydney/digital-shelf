import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { SharePanel } from '../src/components/SharePanel';

const url = 'https://shelf.test/?model=nu-gundam&stage=forest';

afterEach(() => vi.restoreAllMocks());

const open = () => fireEvent.click(screen.getByRole('button', { name: 'Share' }));

describe('SharePanel', () => {
  it('is closed until Share is clicked, then closes on Escape and outside click', () => {
    render(<SharePanel canvas={document.createElement('canvas')} url={url} />);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    open();
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(screen.getByText('SCAN TO VIEW IN 3D')).toBeInTheDocument();
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    open();
    fireEvent.pointerDown(document.body);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('copies the deep link and confirms', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
    render(<SharePanel canvas={null} url={url} />);
    open();
    fireEvent.click(screen.getByRole('button', { name: 'Copy link' }));
    expect(writeText).toHaveBeenCalledWith(url);
    expect(await screen.findByRole('button', { name: 'Copied' })).toBeInTheDocument();
  });

  it('shows the link in a read-only field when the clipboard is refused', async () => {
    Object.defineProperty(navigator, 'clipboard', { value: { writeText: vi.fn().mockRejectedValue(new Error('denied')) }, configurable: true });
    render(<SharePanel canvas={null} url={url} />);
    open();
    fireEvent.click(screen.getByRole('button', { name: 'Copy link' }));
    const field = await screen.findByLabelText('Link');
    expect(field).toHaveValue(url);
    expect(field).toHaveAttribute('readonly');
  });

  it('disables Save share card without a canvas and says why', () => {
    render(<SharePanel canvas={null} url={url} />);
    open();
    expect(screen.getByRole('button', { name: 'Save share card' })).toBeDisabled();
    expect(screen.getByText('Not available on this stage')).toBeInTheDocument();
  });

  it('falls back to the plain URL text when the QR cannot be drawn', async () => {
    // jsdom has no 2D canvas context, so the QR cannot render.
    render(<SharePanel canvas={null} url={url} />);
    open();
    await waitFor(() => expect(screen.getByText(url)).toBeInTheDocument());
    expect(screen.queryByRole('img', { name: 'QR code for this view' })).not.toBeInTheDocument();
  });
});

describe('SharePanel badge readiness', () => {
  it('keeps Save share card disabled until the QR badge has loaded or failed', async () => {
    let finish: (() => void) | undefined;
    vi.stubGlobal('Image', class {
      onload: (() => void) | null = null;
      set src(_value: string) { finish = () => this.onload?.(); }
    });
    render(<SharePanel canvas={document.createElement('canvas')} url={url} />);
    open();
    expect(screen.getByRole('button', { name: 'Save share card' })).toBeDisabled();
    finish?.();
    await waitFor(() => expect(screen.getByRole('button', { name: 'Save share card' })).toBeEnabled());
    vi.unstubAllGlobals();
  });
});
