import { describe, it, expect } from 'vitest';
import { decryptCredential, encryptCredential, parseEncryptionKey } from '../lib/credential-crypto.js';

const key = parseEncryptionKey('11'.repeat(32));

describe('FM credential encryption', () => {
  it('uses a fresh nonce, and decrypts only for the bound user', () => {
    const first = encryptCredential(key, 'user-a', 'secret-value');
    const second = encryptCredential(key, 'user-a', 'secret-value');
    expect(first.nonce).not.toEqual(second.nonce);
    expect(first.ciphertext).not.toEqual(Buffer.from('secret-value'));
    expect(decryptCredential(key, 'user-a', first)).toBe('secret-value');
    expect(() => decryptCredential(key, 'user-b', first)).toThrow();
  });

  it('fails closed for ciphertext tampering or wrong encryption key', () => {
    const encrypted = encryptCredential(key, 'user-a', 'secret-value');
    encrypted.ciphertext[0] ^= 1;
    expect(() => decryptCredential(key, 'user-a', encrypted)).toThrow();
    const intact = encryptCredential(key, 'user-a', 'secret-value');
    expect(() => decryptCredential(parseEncryptionKey('22'.repeat(32)), 'user-a', intact)).toThrow();
  });

  it('rejects malformed server keys', () => {
    expect(() => parseEncryptionKey('short')).toThrow();
  });
});
