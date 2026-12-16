import jwt from "jsonwebtoken";
import { validationResult } from "express-validator";
import User from "../models/User.js";

const makeToken = (user) =>
	jwt.sign({ id: user._id, role: user.role }, process.env.JWT_SECRET, {
		expiresIn: process.env.JWT_EXPIRES_IN || "7d",
	});
const publicUser = (user) => ({
	id: user._id,
	name: user.name,
	email: user.email,
	phone: user.phone,
	role: user.role,
});

export async function register(req, res, next) {
	try {
		const errors = validationResult(req);
		if (!errors.isEmpty())
			return res.status(400).json({
				message: "Please correct the form fields.",
				errors: errors.array(),
			});
		const { name, email, phone, password } = req.body;
		const user = await User.create({
			name,
			email,
			phone,
			password,
			role: "devotee",
		});
		res.status(201).json({ token: makeToken(user), user: publicUser(user) });
	} catch (e) {
		next(e);
	}
}

export async function login(req, res, next) {
	try {
		const { email, password } = req.body;
		if (!email || !password)
			return res
				.status(400)
				.json({ message: "Email and password are required." });
		const user = await User.findOne({ email: email.toLowerCase() }).select(
			"+password",
		);
		if (!user || !(await user.comparePassword(password)))
			return res.status(401).json({ message: "Invalid email or password." });
		if (!user.isActive)
			return res.status(403).json({
				message: "Your account is disabled. Contact the administrator.",
			});
		res.json({ token: makeToken(user), user: publicUser(user) });
	} catch (e) {
		next(e);
	}
}

export function me(req, res) {
	res.json({ user: publicUser(req.user) });
}
