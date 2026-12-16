import { Router } from "express";

import {
	createDarshanSlot,
	listDarshanSlots,
	updateDarshanSlot,
	deleteDarshanSlot,
} from "../controllers/darshanSlotController.js";

import { protect, allowRoles } from "../middleware/auth.js";

const router = Router();

// Public: View available slots
router.get("/", listDarshanSlots);

// Organizer/Admin: Create, update and deactivate slots
router.post("/", protect, allowRoles("organizer", "admin"), createDarshanSlot);

router.put(
	"/:id",
	protect,
	allowRoles("organizer", "admin"),
	updateDarshanSlot,
);

router.delete(
	"/:id",
	protect,
	allowRoles("organizer", "admin"),
	deleteDarshanSlot,
);

export default router;
