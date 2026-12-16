import { Router } from "express";
import { body } from "express-validator";
import { register, login, me } from "../controllers/authController.js";
import { protect } from "../middleware/auth.js";

const router = Router();
const validation = [
  body("name").trim().notEmpty().withMessage("Name is required."),
  body("email").isEmail().withMessage("Valid email is required."),
  body("password").isLength({ min: 8 }).withMessage("Password must contain at least 8 characters."),
];
router.post("/register", validation, register);
router.post("/login", login);
router.get("/me", protect, me);
export default router;
