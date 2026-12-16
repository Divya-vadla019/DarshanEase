import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";

import { connectDB } from "../config/db.js";
import User from "../models/User.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({
	path: path.resolve(__dirname, "../../.env"),
});

const resetAdminPassword = async () => {
	try {
		const newPassword = process.env.ADMIN_PASSWORD;

		if (!newPassword || newPassword.length < 8) {
			throw new Error("ADMIN_PASSWORD is missing or invalid.");
		}

		await connectDB();

		const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
		if (!email) {
			throw new Error("ADMIN_EMAIL is missing from server/.env.");
		}

		const user = await User.findOne({ email });

		if (!user) {
			console.log("No account found with email:", email);
			return;
		}

		console.log("Account found.");
		console.log("Name:", user.name);
		console.log("Email:", user.email);
		console.log("Current role:", user.role);

		if (user.role !== "admin") {
			console.log(
				"Password NOT changed. This account is not assigned the admin role.",
			);
			return;
		}

		user.password = newPassword;
		await user.save();

		console.log("Admin password updated successfully.");
	} catch (error) {
		console.error("Password reset failed:", error.message);
		process.exitCode = 1;
	} finally {
		const mongoose = await import("mongoose");

		if (mongoose.default.connection.readyState !== 0) {
			await mongoose.default.connection.close();
		}
	}
};

await resetAdminPassword();
