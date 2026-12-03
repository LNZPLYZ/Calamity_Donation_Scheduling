import { Router } from "express";
import { authenticate } from "../middleware/authenticate.js";
import { authorizeRoles } from "../middleware/authorizeRoles.js";
import {
  cancelPickup,
  confirmDonationReceived,
  createDistribution,
  listEligibleDonations,
  listDistributionOptions,
  listMyDistributions,
  listMyPickupTransactions,
  listTransactions,
  reschedulePickup,
  schedulePickup,
  updatePickupStatus,
} from "../controllers/transactionController.js";

const router = Router();

router.get(
  "/mine",
  authenticate,
  authorizeRoles("Donor"),
  listMyPickupTransactions,
);
router.get(
  "/my-distributions",
  authenticate,
  authorizeRoles("Receiver"),
  listMyDistributions,
);
router.get(
  "/distribution-options",
  authenticate,
  authorizeRoles("Administrator"),
  listDistributionOptions,
);
router.get(
  "/eligible-donations",
  authenticate,
  authorizeRoles("Administrator"),
  listEligibleDonations,
);
router.get(
  "/",
  authenticate,
  authorizeRoles("Administrator", "Volunteer"),
  listTransactions,
);
router.post(
  "/pickups",
  authenticate,
  authorizeRoles("Administrator"),
  schedulePickup,
);
router.post(
  "/donations/:donationId/receive",
  authenticate,
  authorizeRoles("Administrator"),
  confirmDonationReceived,
);
router.post(
  "/distributions",
  authenticate,
  authorizeRoles("Administrator"),
  createDistribution,
);
router.patch(
  "/:id/schedule",
  authenticate,
  authorizeRoles("Administrator"),
  reschedulePickup,
);
router.patch(
  "/:id/cancel",
  authenticate,
  authorizeRoles("Administrator"),
  cancelPickup,
);
router.patch(
  "/:id/status",
  authenticate,
  authorizeRoles("Volunteer"),
  updatePickupStatus,
);

export default router;
