import jwt from 'jsonwebtoken';

export const AUTH_COOKIE_NAME = 'po.access';
export const TOKEN_LIFETIME_SECONDS = 60 * 60;

const issuer = 'pep-brands-api';
const audience = 'pep-brands-web';

export function getJwtSecret() {
  const secret = process.env.JWT_SECRET;
  if (!secret || Buffer.byteLength(secret, 'utf8') < 32) {
    throw new Error('JWT_SECRET must contain at least 32 bytes.');
  }
  return secret;
}

export function getCookieOptions() {
  const production = process.env.NODE_ENV === 'production';
  const sameSite = process.env.AUTH_COOKIE_SAME_SITE || 'lax';
  if (!['lax', 'strict', 'none'].includes(sameSite)) {
    throw new Error('Invalid AUTH_COOKIE_SAME_SITE.');
  }
  if (sameSite === 'none' && !production) {
    throw new Error('Cross-site cookies require production HTTPS.');
  }
  return { httpOnly: true, secure: production, sameSite, path: '/' };
}

export function signAccessToken(user) {
  return jwt.sign(
    { tokenVersion: user.tokenVersion },
    getJwtSecret(),
    {
      algorithm: 'HS256',
      subject: String(user._id),
      issuer,
      audience,
      expiresIn: TOKEN_LIFETIME_SECONDS,
    },
  );
}

export function verifyAccessToken(token) {
  return jwt.verify(token, getJwtSecret(), {
    algorithms: ['HS256'], issuer, audience,
    maxAge: TOKEN_LIFETIME_SECONDS,
  });
}
