import { Router } from "express";
import { authenticate } from "../middleware/authenticate.js";
import { authorizeRoles } from "../middleware/authorizeRoles.js";
import {
  donationsByCalamity,
  donationsByCategory,
  donatedVsReceived,
  overallSummary,
  pickupAssignments,
  pickupStatus,
  receivedDonations,
  volunteerActivity,
} from "../controllers/reportController.js";

const router = Router();

router.use(authenticate, authorizeRoles("Administrator"));

router.get("/donations-by-calamity", donationsByCalamity);
router.get("/donations-by-category", donationsByCategory);
router.get("/pickup-assignments", pickupAssignments);
router.get("/pickup-status", pickupStatus);
router.get("/received-donations", receivedDonations);
router.get("/donated-vs-received", donatedVsReceived);
router.get("/volunteer-activity", volunteerActivity);
router.get("/summary", overallSummary);

export default router;
