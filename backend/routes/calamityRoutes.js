import { Router } from "express";
import { authenticate } from "../middleware/authenticate.js";
import { authorizeRoles } from "../middleware/authorizeRoles.js";
import {
  createCalamity,
  deleteCalamity,
  getCalamity,
  listCalamities,
  updateCalamity,
} from "../controllers/calamityController.js";

const router = Router();

router.get("/", listCalamities);
router.get("/:id", getCalamity);
router.post("/", authenticate, authorizeRoles("Administrator"), createCalamity);
router.put("/:id", authenticate, authorizeRoles("Administrator"), updateCalamity);
router.delete("/:id", authenticate, authorizeRoles("Administrator"), deleteCalamity);

export default router;
