import { Router } from "express";
import {
	createBooking,
	myBookings,
	organizerBookings,
	downloadTicket,
} from "../controllers/bookingController.js";
import { protect, allowRoles } from "../middleware/auth.js";

const router = Router();
router.use(protect);
router.post("/", allowRoles("devotee"), createBooking);
router.get("/my", allowRoles("devotee"), myBookings);
router.get("/organizer", allowRoles("organizer", "admin"), organizerBookings);
router.get("/:id/ticket", downloadTicket);
export default router;
