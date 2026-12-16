import { Router } from "express";
import {
	listDarshan,
	createDarshan,
	updateDarshan,
	deleteDarshan,
} from "../controllers/darshanController.js";
import { protect, allowRoles } from "../middleware/auth.js";

const router = Router();
router.get("/", listDarshan);
router.post("/", protect, allowRoles("organizer", "admin"), createDarshan);
router.put("/:id", protect, allowRoles("organizer", "admin"), updateDarshan);
router.delete("/:id", protect, allowRoles("organizer", "admin"), deleteDarshan);
export default router;
