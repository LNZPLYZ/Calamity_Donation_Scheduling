
import { Router } from "express";
import { authenticate } from "../middleware/authenticate.js";
import { authorizeRoles } from "../middleware/authorizeRoles.js";

import {
  createAssistanceRequest,
  getMyAssistanceRequests,
  listWorkflowRequests,
  listVolunteers,
  reviewAssistanceRequest,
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

router.get(
  "/",
  authenticate,
  authorizeRoles("Administrator", "Volunteer"),
  listWorkflowRequests,
);

router.get(
  "/volunteers",
  authenticate,
  authorizeRoles("Administrator"),
  listVolunteers,
);

router.patch(
  "/:id/review",
  authenticate,
  authorizeRoles("Administrator"),
  reviewAssistanceRequest,
);

export default router;
