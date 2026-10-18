import { z } from 'zod';
import type { PrismaClient } from '@manusru/db';
import { readFileSync } from 'node:fs';
import type { RuntimeAsset } from '@manusru/shared';

const schema = z.object({
  WEB_PROVIDER_ACCOUNT_ID: z.string().min(1).max(128).optional(),
  WEB_POLICY_REVISION: z.string().min(1).max(128).default('s5a-v1'),
  TINYFISH_API_KEY: z.string().min(1).optional(),
  TINYFISH_API_KEY_FILE: z.string().min(1).optional(),
  WEB_ENABLED: z.enum(['0', '1']).default('0'),
  WEB_SEARCH_CAP: z.coerce.number().int().min(0).default(100),
  WEB_FETCH_CAP: z.coerce.number().int().min(0).default(100),
});

export function loadWebCapabilityPolicy(env: NodeJS.ProcessEnv = process.env) {
  const data = schema.parse(env);
  let fileKey: string | undefined;
  if (data.WEB_ENABLED === '1' && !data.TINYFISH_API_KEY && data.TINYFISH_API_KEY_FILE) {
    try { const bytes = readFileSync(data.TINYFISH_API_KEY_FILE); if (bytes.length <= 8192) fileKey = bytes.toString('utf8').trim(); }
    catch { /* The availability projection reports missing operator configuration. */ }
  }
  const apiKey = data.TINYFISH_API_KEY ?? fileKey;
  return { enabled: data.WEB_ENABLED === '1' && Boolean(apiKey && data.WEB_PROVIDER_ACCOUNT_ID),
    accountId: data.WEB_PROVIDER_ACCOUNT_ID, revision: data.WEB_POLICY_REVISION,
    apiKey, searchCap: data.WEB_SEARCH_CAP, fetchCap: data.WEB_FETCH_CAP };
}

export async function syncWebPolicy(db: PrismaClient, policy: ReturnType<typeof loadWebCapabilityPolicy>) {
  if (!policy.accountId) return;
  await db.webProviderAccountPolicy.upsert({ where: { id: policy.accountId },
    create: { id: policy.accountId, enabled: policy.enabled, revision: policy.revision,
      searchCap: policy.searchCap, fetchCap: policy.fetchCap },
    update: { enabled: policy.enabled, revision: policy.revision,
      searchCap: policy.searchCap, fetchCap: policy.fetchCap } });
}

export async function getWebAvailability(db: PrismaClient, runtimeId: string, policy = loadWebCapabilityPolicy(), asset?: RuntimeAsset | null) {
  if (!['claude', 'codex', 'opencode', 'hermes'].includes(runtimeId)) return { available: false, reason: 'Веб-доступ для этой среды пока недоступен' };
  if (runtimeId === 'hermes' && !asset?.webMcpClientQualification)
    return { available: false, reason: 'Hermes MCP client не подтверждён для наблюдаемой сборки' };
  if (!policy.enabled || !policy.accountId) return { available: false, reason: 'Веб-доступ не настроен оператором' };
  const account = await db.webProviderAccountPolicy.findUnique({ where: { id: policy.accountId } });
  if (!account?.enabled || account.revision !== policy.revision) return { available: false, reason: 'Веб-доступ отключён оператором' };
  const spent = await db.webRequestReceipt.aggregate({ where: { accountId: policy.accountId }, _sum: { searchUnits: true, fetchUnits: true } });
  if ((spent._sum.searchUnits ?? 0) >= account.searchCap || (spent._sum.fetchUnits ?? 0) >= account.fetchCap)
    return { available: false, reason: 'Лимит веб-доступа исчерпан' };
  return { available: true, reason: null };
}
