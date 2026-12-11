import * as OTPAuth from 'otpauth';

const make = (secret: string, email = 'admin') =>
  new OTPAuth.TOTP({ issuer: 'Lost Docs', label: email, secret: OTPAuth.Secret.fromBase32(secret), digits: 6, period: 30 });

export const newSecret = () => new OTPAuth.Secret({ size: 20 }).base32;
export const totpUri = (secret: string, email: string) => make(secret, email).toString();
export const verifyTotp = (secret: string, code: string) => make(secret).validate({ token: code.replace(/\s/g, ''), window: 1 }) !== null;
