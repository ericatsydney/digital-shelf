import { describe, expect, it } from 'vitest';
import { buildDeepLink, parseDeepLink } from '../src/app/deepLink';

const units = ['hyaku-shiki', 'nu-gundam'];
const stages = ['hangar', 'forest'];

describe('parseDeepLink', () => {
  it('reads a valid model and stage', () => {
    expect(parseDeepLink('?model=nu-gundam&stage=forest', units, stages)).toEqual({ unitId: 'nu-gundam', stageId: 'forest' });
  });
  it('keeps the valid half when the other is unknown', () => {
    expect(parseDeepLink('?model=bogus&stage=forest', units, stages)).toEqual({ stageId: 'forest' });
    expect(parseDeepLink('?model=nu-gundam&stage=nope', units, stages)).toEqual({ unitId: 'nu-gundam' });
  });
  it('returns nothing for an empty search', () => {
    expect(parseDeepLink('', units, stages)).toEqual({});
  });
});

describe('buildDeepLink', () => {
  it('sets both params', () => {
    expect(buildDeepLink('https://x.test/', 'nu-gundam', 'forest')).toBe('https://x.test/?model=nu-gundam&stage=forest');
  });
  it('preserves unrelated params and the hash, replacing ours', () => {
    expect(buildDeepLink('https://x.test/', 'a', 'b', '?utm=1&model=old', '#top')).toBe('https://x.test/?utm=1&model=a&stage=b#top');
  });
});
