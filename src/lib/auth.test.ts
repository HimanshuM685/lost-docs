import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as OTPAuth from 'otpauth';
import { decrypt, encrypt } from './crypto';
import { newSecret, verifyTotp } from './totp';

process.env.TOTP_ENC_KEY = 'a'.repeat(64);

test('encrypt/decrypt round trip', () => assert.equal(decrypt(encrypt('hello')), 'hello'));

test('totp accepts current code, rejects wrong', () => {
  const s = newSecret();
  const good = new OTPAuth.TOTP({ secret: OTPAuth.Secret.fromBase32(s), digits: 6, period: 30 }).generate();
  assert.ok(verifyTotp(s, good));
  assert.ok(!verifyTotp(s, good === '000000' ? '111111' : '000000'));
});
