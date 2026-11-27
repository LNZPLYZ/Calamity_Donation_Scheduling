
import { Router } from "express";
import { authenticate } from "../middleware/authenticate.js";
import { authorizeRoles } from "../middleware/authorizeRoles.js";

import {
  createAssistanceRequest,
  getMyAssistanceRequests,
} from "../controllers/assistanceRequestController.js";

const router = Router();

// Submit an assistance request
router.post(
  "/",
  authenticate,
  authorizeRoles("Receiver"),
  createAssistanceRequest,
);

router.get(
  "/mine",
  authenticate,
  authorizeRoles("Receiver"),
  getMyAssistanceRequests
);

export default router;
