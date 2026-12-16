import { Router } from "express";
import {
	listTemples,
	getTemple,
	createTemple,
	updateTemple,
	deleteTemple,
	myTemples,
} from "../controllers/templeController.js";
import { protect, allowRoles } from "../middleware/auth.js";
import { uploadTempleImages } from "../middleware/upload.js";

const router = Router();
router.get("/", listTemples);
router.get("/mine", protect, allowRoles("organizer", "admin"), myTemples);
router.get("/:id", getTemple);
router.post(
	"/",
	protect,
	allowRoles("organizer", "admin"),
	uploadTempleImages,
	createTemple,
);
router.put(
	"/:id",
	protect,
	allowRoles("organizer", "admin"),
	uploadTempleImages,
	updateTemple,
);
router.delete("/:id", protect, allowRoles("organizer", "admin"), deleteTemple);
export default router;
