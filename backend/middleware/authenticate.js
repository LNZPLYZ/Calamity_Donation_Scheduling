import User from '../models/userModel.js';
import { verifyAuthToken } from '../utils/authToken.js';

function sendUnauthorized(res) {
  return res.status(401).json({
    success: false,
    message: 'Invalid or expired token',
  });
}

export async function authenticate(req, res, next) {
  // Protected requests must send: Authorization: Bearer <JWT>.
  const authorization = req.get('Authorization');
  const [scheme, token, ...extraParts] = authorization?.trim().split(/\s+/) || [];

  if (scheme !== 'Bearer' || !token || extraParts.length > 0) {
    return res.status(401).json({
      success: false,
      message: 'Authentication required',
    });
  }

  let payload;
  try {
    // Verification checks the token signature and its expiration.
    payload = verifyAuthToken(token);
  } catch (error) {
    if (
      error.name === 'JsonWebTokenError' ||
      error.name === 'TokenExpiredError' ||
      error.name === 'NotBeforeError'
    ) {
      return sendUnauthorized(res);
    }

    return next(error);
  }

  if (typeof payload === 'string' || typeof payload.sub !== 'string') {
    return sendUnauthorized(res);
  }

  try {
    // Load the current role from MongoDB so role changes take effect immediately.
    const user = await User.findById(payload.sub).select(
      '_id first_name last_name email role account_status',
    );

    if (!user || user.account_status !== 'Active') {
      return sendUnauthorized(res);
    }

    // Controllers and role middleware can now use this safe, public user object.
    req.user = {
      id: user._id,
      first_name: user.first_name,
      last_name: user.last_name,
      email: user.email,
      role: user.role,
    };

    next();
  } catch (error) {
    next(error);
  }
}
