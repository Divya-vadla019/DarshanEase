import multer from "multer";
import path from "path";
import fs from "fs";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// server/uploads — the same directory served by server.js
const uploadDir = path.resolve(__dirname, "../../uploads");

fs.mkdirSync(uploadDir, { recursive: true });

const storage = multer.diskStorage({
	destination: (req, file, cb) => {
		cb(null, uploadDir);
	},

	filename: (req, file, cb) => {
		const safeName = file.originalname
			.replace(/[^a-zA-Z0-9.-]/g, "-")
			.slice(-80);

		cb(null, `${Date.now()}-${safeName}`);
	},
});

export const uploadTempleImages = multer({
	storage,
	limits: {
		fileSize: 3 * 1024 * 1024,
		files: 5,
	},
	fileFilter: (req, file, cb) => {
		const allowedTypes = ["image/jpeg", "image/png", "image/webp"];

		if (!allowedTypes.includes(file.mimetype)) {
			return cb(new Error("Only JPG, PNG and WEBP images are allowed."));
		}

		cb(null, true);
	},
}).array("images", 5);
