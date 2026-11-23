import jwt from 'jsonwebtoken';

function getJwtSecret() {
  if (!process.env.JWT_SECRET) {
    throw new Error('JWT_SECRET is not configured');
  }

  // Never hardcode the signing key; configure a private value in backend/.env.
  return process.env.JWT_SECRET;
}

export function createAuthToken(user) {
  // Store the user's ID as the subject; the middleware reloads current user data later.
  return jwt.sign(
    { sub: user._id.toString() },
    getJwtSecret(),
    { expiresIn: process.env.JWT_EXPIRES_IN || '1d' },
  );
}

export function verifyAuthToken(token) {
  return jwt.verify(token, getJwtSecret());
}
