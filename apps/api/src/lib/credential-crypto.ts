import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto';

export interface EncryptedCredential {
  ciphertext: Buffer;
  nonce: Buffer;
  tag: Buffer;
}

export function parseEncryptionKey(value: string): Buffer {
  if (!/^[0-9a-fA-F]{64}$/.test(value)) {
    throw new Error('FM_ENCRYPTION_KEY must be a 32-byte hex value');
  }
  return Buffer.from(value, 'hex');
}

export function encryptCredential(key: Buffer, userId: string, credential: string): EncryptedCredential {
  const nonce = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', key, nonce);
  cipher.setAAD(Buffer.from(userId));
  return {
    ciphertext: Buffer.concat([cipher.update(credential, 'utf8'), cipher.final()]),
    nonce,
    tag: cipher.getAuthTag(),
  };
}

export function decryptCredential(key: Buffer, userId: string, encrypted: EncryptedCredential): string {
  const decipher = createDecipheriv('aes-256-gcm', key, encrypted.nonce);
  decipher.setAAD(Buffer.from(userId));
  decipher.setAuthTag(encrypted.tag);
  return Buffer.concat([decipher.update(encrypted.ciphertext), decipher.final()]).toString('utf8');
}
