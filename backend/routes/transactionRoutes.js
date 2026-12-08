import { Router } from "express";
import { authenticate } from "../middleware/authenticate.js";
import { authorizeRoles } from "../middleware/authorizeRoles.js";
import {
  cancelPickup,
  confirmDonationReceived,
  listActiveVolunteers,
  listEligibleDonations,
  listMyPickupTransactions,
  listReceivingQueue,
  listReceiptHistory,
  listTransactions,
  reschedulePickup,
  schedulePickup,
  updatePickupStatus,
} from "../controllers/transactionController.js";

const router = Router();

router.get(
  "/mine",
  authenticate,
  authorizeRoles("Donor", "Administrator"),
  listMyPickupTransactions,
);
router.get(
  "/volunteers",
  authenticate,
  authorizeRoles("Administrator"),
  listActiveVolunteers,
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
router.get(
  "/receiving-queue",
  authenticate,
  authorizeRoles("Receiver", "Administrator"),
  listReceivingQueue,
);
router.get(
  "/receipts",
  authenticate,
  authorizeRoles("Receiver", "Administrator"),
  listReceiptHistory,
);
router.post(
  "/donations/:donationId/receive",
  authenticate,
  authorizeRoles("Receiver", "Administrator"),
  confirmDonationReceived,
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
  authorizeRoles("Volunteer", "Administrator"),
  updatePickupStatus,
);

export default router;
