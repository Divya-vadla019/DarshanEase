import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";

import { connectDB } from "../config/db.js";
import User from "../models/User.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load server/.env
dotenv.config({
	path: path.resolve(__dirname, "../../.env"),
});

const seedAdmin = async () => {
	try {
		if (!process.env.MONGO_URI) {
			throw new Error("MONGO_URI is missing. Check your server/.env file.");
		}

		await connectDB();

		const email = "admin@darshanease.local";
		const existing = await User.findOne({ email });

		if (existing) {
			console.log("Admin already exists. No changes made.");
		} else {
			await User.create({
				name: "Platform Administrator",
				email,
				phone: "",
				password: "Admin@12345",
				role: "admin",
			});

			console.log("Admin created successfully.");
			console.log("Email: admin@darshanease.local");
			console.log("Change the password immediately after first login.");
		}
	} catch (error) {
		console.error("Admin seeding failed:", error.message);
		process.exitCode = 1;
	} finally {
		const mongoose = await import("mongoose");
		await mongoose.default.connection.close();
	}
};

await seedAdmin();
