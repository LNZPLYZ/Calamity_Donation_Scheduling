import { Router } from 'express';
import {
  createDonation,
  deleteDonation,
  getDonationById,
  getDonations,
  updateDonation,
} from '../controllers/donationController.js';

const router = Router();

router.route('/').post(createDonation).get(getDonations);
router
  .route('/:id')
  .get(getDonationById)
  .put(updateDonation)
  .delete(deleteDonation);

export default router;
