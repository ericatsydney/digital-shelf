export type DeepLinkSelection = { unitId?: string; stageId?: string };

/** Reads ?model= and ?stage=; unknown ids are ignored so the app falls back to its defaults. */
export function parseDeepLink(search: string, unitIds: string[], stageIds: string[]): DeepLinkSelection {
  const params = new URLSearchParams(search);
  const model = params.get('model');
  const stage = params.get('stage');
  const result: DeepLinkSelection = {};
  if (model && unitIds.includes(model)) result.unitId = model;
  if (stage && stageIds.includes(stage)) result.stageId = stage;
  return result;
}

/** Builds the shareable URL for a unit + stage, keeping unrelated query params and the hash. */
export function buildDeepLink(base: string, unitId: string, stageId: string, search = '', hash = ''): string {
  const params = new URLSearchParams(search);
  params.set('model', unitId);
  params.set('stage', stageId);
  return `${base}?${params.toString()}${hash}`;
}
