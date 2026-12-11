import { Router } from 'express';
import {
  activateUser,
  deactivateUser,
  getCurrentUser,
  listUsers,
  login,
  signup,
  updateProfile,
  updateUserRole,
} from '../controllers/authController.js';
import { authenticate } from '../middleware/authenticate.js';
import { authorizeRoles } from '../middleware/authorizeRoles.js';
import { USER_ROLES } from '../config/roles.js';

const router = Router();

router.post('/signup', signup);
router.post('/login', login);
router.get('/me', authenticate, getCurrentUser);
router.patch('/profile', authenticate, updateProfile);
router.get(
  '/users',
  authenticate,
  authorizeRoles(USER_ROLES.ADMINISTRATOR),
  listUsers,
);
router.patch(
  '/users/:id/role',
  authenticate,
  authorizeRoles(USER_ROLES.ADMINISTRATOR),
  updateUserRole,
);
router.patch(
  '/users/:id/activate',
  authenticate,
  authorizeRoles(USER_ROLES.ADMINISTRATOR),
  activateUser,
);
router.patch(
  '/users/:id/deactivate',
  authenticate,
  authorizeRoles(USER_ROLES.ADMINISTRATOR),
  deactivateUser,
);

export default router;
