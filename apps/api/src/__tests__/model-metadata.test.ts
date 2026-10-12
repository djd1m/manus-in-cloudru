import { describe, expect, it } from 'vitest';
import { DEFAULT_FM_MODEL, MODEL_METADATA_VERSION, modelContextLength } from '@manusru/shared';
import { FmSettingsService } from '../services/fm-settings.js';

describe('FM model metadata', () => {
  it('uses M2.5 for a new account and exposes one known context', async () => {
    const db = { fmSettings: { findUnique: async () => null } };
    const service = new FmSettingsService(db as never, '44'.repeat(32));
    expect(await service.getMetadata('11111111-2222-4333-8444-555555555555')).toMatchObject({
      configured: false, model: DEFAULT_FM_MODEL,
    });
    expect(modelContextLength(DEFAULT_FM_MODEL)).toBe(196608);
    expect(MODEL_METADATA_VERSION).toBe('fm-context-1');
    expect(modelContextLength('unknown/model')).toBeNull();
  });
});
