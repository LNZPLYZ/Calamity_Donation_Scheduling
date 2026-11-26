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
} from "../controllers/donationController.js";

const router = Router();

router.route("/").post(createDonation).get(getDonations);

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
  createDonation
);

router
  .route("/:id")
  .get(getDonationById)
  .put(updateDonation)
  .delete(deleteDonation);

export default router;
