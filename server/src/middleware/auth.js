import jwt from "jsonwebtoken";
import User from "../models/User.js";

export async function protect(req, res, next) {
	try {
		const header = req.headers.authorization || "";
		const token = header.startsWith("Bearer ") ? header.slice(7) : null;
		if (!token)
			return res.status(401).json({ message: "Authentication required." });
		const payload = jwt.verify(token, process.env.JWT_SECRET);
		const user = await User.findById(payload.id);
		if (!user || !user.isActive)
			return res.status(401).json({ message: "Account unavailable." });
		req.user = user;
		next();
	} catch (error) {
		console.error("JWT verification failed:", error.name, error.message);

		return res.status(401).json({
			message: "Invalid or expired token.",
			error: error.name,
		});
	}
}

export const allowRoles =
	(...roles) =>
	(req, res, next) => {
		if (!req.user || !roles.includes(req.user.role)) {
			return res
				.status(403)
				.json({
					message: "You do not have permission to perform this action.",
				});
		}
		next();
	};
