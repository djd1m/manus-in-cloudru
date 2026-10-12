import { randomUUID } from 'node:crypto';
import type { PrismaClient } from '@manusru/db';
import { decryptCredential, encryptCredential, parseEncryptionKey } from '../lib/credential-crypto.js';
import { DEFAULT_FM_MODEL } from '@manusru/shared';
import { lockHarnessOwner } from './harness-library.js';

export { DEFAULT_FM_MODEL };
export class FmCredentialUnavailableError extends Error {}

export interface FmSettingsMetadata {
  configured: boolean;
  model: string;
  updatedAt: string | null;
}

export class FmSettingsService {
  private readonly encryptionKey: Buffer;

  constructor(private readonly prisma: PrismaClient, encryptionKeyHex: string) {
    this.encryptionKey = parseEncryptionKey(encryptionKeyHex);
  }

  async getMetadata(userId: string): Promise<FmSettingsMetadata> {
    const row = await this.prisma.fmSettings.findUnique({ where: { userId } });
    return row
      ? { configured: true, model: row.model, updatedAt: row.updatedAt.toISOString() }
      : { configured: false, model: DEFAULT_FM_MODEL, updatedAt: null };
  }

  async put(userId: string, apiKey: string | undefined, model: string): Promise<FmSettingsMetadata> {
    return this.prisma.$transaction(async (tx) => {
    await lockHarnessOwner(tx, userId);
    const existing = await tx.fmSettings.findUnique({ where: { userId } });
    if (!apiKey && !existing) throw new Error('FM_KEY_REQUIRED');
    // Supplying a key is an explicit replacement, even when its bytes happen to match.
    // Do not decrypt the old key to decide generation identity.
    const changed = !existing || model !== existing.model || Boolean(apiKey);
    const generation = changed ? randomUUID() : existing?.configurationGeneration ?? randomUUID();
    if (apiKey) {
      const encrypted = encryptCredential(this.encryptionKey, userId, apiKey);
      const bytes = {
        ciphertext: Uint8Array.from(encrypted.ciphertext),
        nonce: Uint8Array.from(encrypted.nonce),
        tag: Uint8Array.from(encrypted.tag),
      };
      const row = await tx.fmSettings.upsert({
        where: { userId },
        create: { userId, model, configurationGeneration: generation, ...bytes },
        update: { model, configurationGeneration: generation, ...bytes },
      });
      return { configured: true, model: row.model, updatedAt: row.updatedAt.toISOString() };
    }
    let row;
    try { row = await tx.fmSettings.update({ where: { userId }, data: { model, configurationGeneration: generation } }); }
    catch (error) {
      if (typeof error === 'object' && error !== null && 'code' in error && error.code === 'P2025') {
        throw new Error('FM_KEY_REQUIRED');
      }
      throw error;
    }
    return { configured: true, model: row.model, updatedAt: row.updatedAt.toISOString() };
    });
  }

  async delete(userId: string): Promise<FmSettingsMetadata> {
    await this.prisma.$transaction(async (tx) => {
      await lockHarnessOwner(tx, userId);
      await tx.fmSettings.deleteMany({ where: { userId } });
    });
    return { configured: false, model: DEFAULT_FM_MODEL, updatedAt: null };
  }

  async resolveForTask(userId: string): Promise<{ apiKey: string; model: string } | null> {
    const row = await this.prisma.fmSettings.findUnique({ where: { userId } });
    if (!row) return null;
    try {
      return { apiKey: this.decrypt(userId, row), model: row.model };
    } catch {
      throw new FmCredentialUnavailableError('FM credential cannot be decrypted');
    }
  }

  decrypt(userId: string, row: { ciphertext: Uint8Array; nonce: Uint8Array; tag: Uint8Array }): string {
    return decryptCredential(this.encryptionKey, userId, {
        ciphertext: Buffer.from(row.ciphertext),
        nonce: Buffer.from(row.nonce),
        tag: Buffer.from(row.tag),
      });
  }
}
