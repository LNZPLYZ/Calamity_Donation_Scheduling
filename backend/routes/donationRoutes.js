import { Router } from "express";
import { authenticate } from "../middleware/authenticate.js";
import { authorizeRoles } from "../middleware/authorizeRoles.js";

import {
  createDonation,
  deleteDonation,
  getDonationById,
  getDonations,
  updateDonation,
  getDonorDonationTotal,
  getMyDonations,
} from "../controllers/donationController.js";

const router = Router();

router.get("/", getDonations);
// Total donation requests of the logged-in donor
router.get(
  "/total",
  authenticate,
  authorizeRoles("Donor"),
  getDonorDonationTotal,
);

router.post(
  '/',
  authenticate,
  authorizeRoles('Donor'),
  createDonation,
);

router.get(
  '/mine',
  authenticate,
  authorizeRoles("Donor"),
  getMyDonations,
);

router.get("/:id", getDonationById);

router.put(
  '/:id',
  authenticate,
  authorizeRoles("Donor"),
  updateDonation,
);

router.delete(
  '/:id',
  authenticate,
  authorizeRoles("Donor"),
  deleteDonation,
);

export default router;
