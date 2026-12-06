import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { App } from '../src/app/App';

const collection = [
  {
    id: 'light-guncannon',
    title: 'Light Guncannon',
    category: 'Support Unit',
    description: 'A compact companion unit.',
    tags: ['mascot', 'support'],
    model: '/models/light-guncannon.glb',
  },
];

const stages = [
  {
    id: 'hangar',
    name: 'Hangar',
    background: '#101827',
    gridColor: '#3b82f6',
    accentColor: '#67e8f9',
    ambientIntensity: 1,
    directionalIntensity: 1,
  },
  {
    id: 'space',
    name: 'Space',
    background: '#030712',
    gridColor: '#8b5cf6',
    accentColor: '#c4b5fd',
    ambientIntensity: 0.6,
    directionalIntensity: 0.8,
  },
];

afterEach(() => {
  vi.restoreAllMocks();
});

function mockFetch(payload: unknown, ok = true) {
  vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
    const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;
    return {
      ok,
      status: ok ? 200 : 500,
      json: async () => (url.endsWith('/stages.json') ? stages : payload),
    } as Response;
  });
}

describe('command UI', () => {
  it('renders the loading state before local collection data resolves', () => {
    vi.spyOn(globalThis, 'fetch').mockReturnValue(new Promise(() => undefined));

    render(<App />);

    expect(screen.getByText('Loading collection…')).toBeInTheDocument();
  });

  it('renders a single-model command deck without deployment controls', async () => {
    mockFetch(collection);
    render(<App />);

    expect(await screen.findByRole('button', { name: /Light Guncannon/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Select unit' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Deployment slot/i })).not.toBeInTheDocument();
    expect(screen.queryByText('DEPLOYMENT')).not.toBeInTheDocument();
    expect(screen.queryByText('Select a unit from the roster to view it.')).not.toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Light Guncannon');
    expect(screen.getByText('Loading unit…')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Space stage' }));
    expect(screen.getByRole('button', { name: 'Space stage' })).toHaveAttribute('aria-pressed', 'true');
  });

  it('replaces the selected model while retaining the active stage', async () => {
    mockFetch([...collection, { ...collection[0], id: 'sample-two', title: 'Sample Two', model: '/models/sample-two.glb' }]);
    render(<App />);

    await screen.findByRole('button', { name: /Light Guncannon/i });
    expect(screen.getByRole('region', { name: 'Hero display' })).toHaveTextContent('Light Guncannon');
    fireEvent.click(screen.getByRole('button', { name: 'Space stage' }));
    fireEvent.click(screen.getByRole('button', { name: /Sample Two/i }));

    expect(screen.getByRole('region', { name: 'Hero display' })).toHaveTextContent('Sample Two');
    expect(screen.getByRole('region', { name: 'Hero display' })).not.toHaveTextContent('Light Guncannon');
    expect(screen.getByRole('button', { name: 'Space stage' })).toHaveAttribute('aria-pressed', 'true');
  });

  it('keeps a user selection instead of re-selecting the first unit', async () => {
    mockFetch([...collection, { ...collection[0], id: 'sample-two', title: 'Sample Two', model: '/models/sample-two.glb' }]);
    render(<App />);

    fireEvent.click(await screen.findByRole('button', { name: /Sample Two/i }));
    fireEvent.click(screen.getByRole('button', { name: 'Space stage' }));

    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Sample Two');
  });

  it('shows partial, empty, and collection error states', async () => {
    mockFetch([{ id: 'valid', title: 'Valid', category: 'Unit', model: '/valid.glb' }, { title: 'Invalid' }]);
    render(<App />);
    expect(await screen.findByText('Some units were skipped: 1')).toBeInTheDocument();

    mockFetch([]);
    render(<App />);
    expect(await screen.findByText('No units available')).toBeInTheDocument();

    mockFetch(null, false);
    render(<App />);
    expect(await screen.findByText('Collection unavailable')).toBeInTheDocument();
  });
});

describe('deep link', () => {
  const twoUnits = [
    ...collection,
    { id: 'nu-gundam', title: 'Nu Gundam', category: 'MS', description: 'd', tags: ['t'], model: '/models/nu.glb' },
  ];

  afterEach(() => window.history.replaceState(null, '', '/'));

  it('selects the unit and stage named in the URL', async () => {
    window.history.replaceState(null, '', '/?model=nu-gundam&stage=space');
    mockFetch(twoUnits);
    render(<App />);
    expect(await screen.findByRole('heading', { name: 'Nu Gundam' })).toBeInTheDocument();
    expect(window.location.search).toContain('stage=space');
  });

  it('falls back to defaults for unknown ids and writes the selection back without extra history', async () => {
    window.history.replaceState(null, '', '/?model=bogus&stage=nope');
    const length = window.history.length;
    mockFetch(twoUnits);
    render(<App />);
    expect(await screen.findByRole('heading', { name: 'Light Guncannon' })).toBeInTheDocument();
    expect(window.location.search).toBe('?model=light-guncannon&stage=hangar');
    expect(window.history.length).toBe(length);
  });
});

describe('deep link stage fallback', () => {
  afterEach(() => window.history.replaceState(null, '', '/'));

  it('writes the stage that is actually shown, not an unknown id', async () => {
    window.history.replaceState(null, '', '/');
    mockFetch(collection);
    render(<App />);
    expect(await screen.findByRole('heading', { name: 'Light Guncannon' })).toBeInTheDocument();
    expect(window.location.search).toBe('?model=light-guncannon&stage=hangar');
  });
});
