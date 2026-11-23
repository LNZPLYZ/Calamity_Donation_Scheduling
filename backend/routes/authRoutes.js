import { Router } from 'express';
import {
  getCurrentUser,
  login,
  signup,
  updateUserRole,
} from '../controllers/authController.js';
import { authenticate } from '../middleware/authenticate.js';
import { authorizeRoles } from '../middleware/authorizeRoles.js';
import { USER_ROLES } from '../config/roles.js';

const router = Router();

router.post('/signup', signup);
router.post('/login', login);
router.get('/me', authenticate, getCurrentUser);
router.patch(
  '/users/:id/role',
  authenticate,
  authorizeRoles(USER_ROLES.ADMINISTRATOR),
  updateUserRole,
);

export default router;
