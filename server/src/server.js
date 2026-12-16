import "dotenv/config";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import path from "path";
import { fileURLToPath } from "url";
import { connectDB } from "./config/db.js";
import authRoutes from "./routes/authRoutes.js";
import templeRoutes from "./routes/templeRoutes.js";
import darshanRoutes from "./routes/darshanRoutes.js";
import bookingRoutes from "./routes/bookingRoutes.js";
import darshanSlotRoutes from "./routes/darshanSlotRoutes.js";
import adminRoutes from "./routes/adminRoutes.js";
import { notFound, errorHandler } from "./middleware/error.js";
import { expireCompletedBookings } from "./utils/bookingExpiry.js";

const app = express();
const __dirname = path.dirname(fileURLToPath(import.meta.url));
app.use(helmet({ crossOriginResourcePolicy: { policy: "cross-origin" } }));
app.use(
	cors({
		origin: process.env.CLIENT_URL?.split(",") || "http://localhost:5173",
	}),
);
app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: true }));
app.use(morgan("dev"));
app.use(
	"/uploadsimg",
	express.static(path.resolve(__dirname, "../uploadsimg")),
);
app.get("/api/health", (req, res) =>
	res.json({ status: "ok", service: "DarshanEase API" }),
);
app.use("/api/auth", authRoutes);
app.use("/api/temples", templeRoutes);
app.use("/api/darshan", darshanRoutes);
app.use("/api/bookings", bookingRoutes);
app.use("/api/darshan-slots", darshanSlotRoutes);
app.use("/api/admin", adminRoutes);
app.use(notFound);
app.use(errorHandler);

const port = process.env.PORT || 5000;
connectDB()
	.then(() => {
		const expireTimer = setInterval(() => {
			expireCompletedBookings().catch((error) =>
				console.error("Booking expiry check failed:", error.message),
			);
		}, 60 * 1000);
		expireTimer.unref();
		expireCompletedBookings().catch((error) =>
			console.error("Initial booking expiry check failed:", error.message),
		);
		app.listen(port, () => console.log(`DarshanEase API running on ${port}`));
	})
	.catch((err) => {
		console.error("Database connection failed:", err.message);
		process.exit(1);
	});
