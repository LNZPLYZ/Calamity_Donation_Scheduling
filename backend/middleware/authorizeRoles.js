import { ALL_USER_ROLES } from '../config/roles.js';

export function authorizeRoles(...permittedRoles) {
  const invalidRoles = permittedRoles.filter(
    (role) => !ALL_USER_ROLES.includes(role),
  );

  if (permittedRoles.length === 0 || invalidRoles.length > 0) {
    throw new Error('authorizeRoles requires valid user roles');
  }

  // Use after authenticate: 401 means no valid identity; 403 means the role is not allowed.
  return function roleAuthorization(req, res, next) {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required',
      });
    }

    if (!permittedRoles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: 'You do not have permission to access this resource',
      });
    }

    next();
  };
}
