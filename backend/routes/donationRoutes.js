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

router.get(
  "/total",
  authenticate,
  authorizeRoles("Donor", "Administrator"),
  getDonorDonationTotal,
);

router.post(
  '/',
  authenticate,
  authorizeRoles('Donor', 'Administrator'),
  createDonation,
);

router.get(
  '/mine',
  authenticate,
  authorizeRoles("Donor", "Administrator"),
  getMyDonations,
);

router.get(
  "/",
  authenticate,
  authorizeRoles("Administrator"),
  getDonations,
);

router.get(
  "/:id",
  authenticate,
  authorizeRoles("Administrator"),
  getDonationById,
);

router.put(
  '/:id',
  authenticate,
  authorizeRoles("Donor", "Administrator"),
  updateDonation,
);

router.delete(
  '/:id',
  authenticate,
  authorizeRoles("Donor", "Administrator"),
  deleteDonation,
);

export default router;
