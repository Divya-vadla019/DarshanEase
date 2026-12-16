import { Router } from "express";
import {
  dashboard, users, updateUser, updateUserStatus, allBookings,
  createOrganizer, deleteOrganizer, adminTemples, assignTempleOrganizer,
  updateAdminPassword,
} from "../controllers/adminController.js";
import { protect, allowRoles } from "../middleware/auth.js";

const router = Router();
router.use(protect, allowRoles("admin"));
router.get("/dashboard", dashboard);
router.get("/users", users);
router.get("/bookings", allBookings);
router.get("/temples", adminTemples);
router.post("/organizers", createOrganizer);
router.delete("/organizers/:id", deleteOrganizer);
router.patch("/temples/:id/organizer", assignTempleOrganizer);
router.patch("/password", updateAdminPassword);
router.patch("/users/:id", updateUser);
router.patch("/users/:id/status", updateUserStatus);
export default router;
