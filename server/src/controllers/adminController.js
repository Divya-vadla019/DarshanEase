import User from "../models/User.js";
import Temple from "../models/Temple.js";
import Booking from "../models/Booking.js";

export async function dashboard(req, res, next) {
	try {
		const [devotees, organizers, temples, bookings, revenue] =
			await Promise.all([
				User.countDocuments({ role: "devotee" }),
				User.countDocuments({ role: "organizer" }),
				Temple.countDocuments({ isActive: true }),
				Booking.countDocuments(),
				Booking.aggregate([
					{ $match: { status: "confirmed" } },
					{ $group: { _id: null, total: { $sum: "$totalAmount" } } },
				]),
			]);
		res.json({
			stats: {
				devotees,
				organizers,
				temples,
				bookings,
				recordedBookingValue: revenue[0]?.total || 0,
			},
		});
	} catch (e) {
		next(e);
	}
}

export async function users(req, res, next) {
	try {
		const filter = {};
		if (req.query.role) filter.role = req.query.role;
		const list = await User.find(filter)
			.select("-password")
			.sort({ createdAt: -1 })
			.limit(300);
		res.json({ users: list });
	} catch (e) {
		next(e);
	}
}

export async function updateUserStatus(req, res, next) {
	try {
		if (req.params.id === String(req.user._id))
			return res
				.status(400)
				.json({ message: "You cannot disable your own account." });
		const user = await User.findById(req.params.id);
		if (!user) return res.status(404).json({ message: "User not found." });
		user.isActive = Boolean(req.body.isActive);
		await user.save();
		res.json({
			user: {
				id: user._id,
				name: user.name,
				email: user.email,
				role: user.role,
				isActive: user.isActive,
			},
		});
	} catch (e) {
		next(e);
	}
}

export async function updateUser(req, res, next) {
	try {
		const { name, email, phone } = req.body;
		const user = await User.findById(req.params.id);
		if (!user) return res.status(404).json({ message: "User not found." });
		if (name !== undefined) user.name = String(name).trim();
		if (email !== undefined) user.email = String(email).trim().toLowerCase();
		if (phone !== undefined) user.phone = String(phone).trim();
		await user.save();
		res.json({
			user: {
				id: user._id,
				name: user.name,
				email: user.email,
				phone: user.phone,
				role: user.role,
				isActive: user.isActive,
			},
		});
	} catch (e) {
		next(e);
	}
}

export async function allBookings(req, res, next) {
	try {
		const bookings = await Booking.find()
			.populate("devotee", "name email phone")
			.populate("temple", "name city state")
			.populate("darshan", "name price")
			.populate("slot", "visitDate startTime endTime")
			.sort({ createdAt: -1 })
			.limit(500);

		res.json({ bookings });
	} catch (error) {
		next(error);
	}
}

export async function createOrganizer(req, res, next) {
	try {
		const name = String(req.body.name || "").trim();
		const email = String(req.body.email || "")
			.trim()
			.toLowerCase();
		const password = String(req.body.password || "");
		const phone = String(req.body.phone || "").trim();
		const templeId = req.body.templeId || null;

		if (!name || !email || password.length < 8) {
			return res
				.status(400)
				.json({
					message:
						"Name, valid email and a password of at least 8 characters are required.",
				});
		}
		if (await User.exists({ email })) {
			return res
				.status(409)
				.json({
					message: "An account already exists with this email address.",
				});
		}

		const organizer = await User.create({
			name,
			email,
			phone,
			password,
			role: "organizer",
		});
		let assignedTemple = null;

		if (templeId) {
			assignedTemple = await Temple.findOne({ _id: templeId, isActive: true });
			if (!assignedTemple) {
				await User.findByIdAndDelete(organizer._id);
				return res
					.status(404)
					.json({ message: "Selected active temple was not found." });
			}
			assignedTemple.organizer = organizer._id;
			await assignedTemple.save();
		}

		return res.status(201).json({
			message: "Organizer account created successfully.",
			organizer: {
				_id: organizer._id,
				name: organizer.name,
				email: organizer.email,
				phone: organizer.phone,
				role: organizer.role,
				isActive: organizer.isActive,
			},
			assignedTemple,
		});
	} catch (error) {
		next(error);
	}
}

export async function deleteOrganizer(req, res, next) {
	try {
		const organizer = await User.findOne({
			_id: req.params.id,
			role: "organizer",
		});
		if (!organizer)
			return res.status(404).json({ message: "Organizer account not found." });

		// Preserve existing public temple records and transfer their management to the Admin.
		await Temple.updateMany(
			{ organizer: organizer._id },
			{ $set: { organizer: req.user._id } },
		);
		organizer.isActive = false;
		await organizer.save();

		return res.json({
			message:
				"Organizer account deactivated. Its temples are now managed by Admin.",
		});
	} catch (error) {
		next(error);
	}
}

export async function adminTemples(req, res, next) {
	try {
		const temples = await Temple.find({ isActive: true })
			.populate("organizer", "name email")
			.sort({ createdAt: -1 });
		return res.json({ temples });
	} catch (error) {
		next(error);
	}
}

export async function assignTempleOrganizer(req, res, next) {
	try {
		const [temple, organizer] = await Promise.all([
			Temple.findOne({ _id: req.params.id, isActive: true }),
			User.findOne({
				_id: req.body.organizerId,
				role: "organizer",
				isActive: true,
			}),
		]);
		if (!temple) return res.status(404).json({ message: "Temple not found." });
		if (!organizer)
			return res.status(404).json({ message: "Active organizer not found." });
		temple.organizer = organizer._id;
		await temple.save();
		return res.json({
			message: "Temple assigned successfully.",
			temple: await temple.populate("organizer", "name email"),
		});
	} catch (error) {
		next(error);
	}
}

export async function updateAdminPassword(req, res, next) {
	try {
		const currentPassword = String(req.body.currentPassword || "");
		const newPassword = String(req.body.newPassword || "");
		if (newPassword.length < 8)
			return res
				.status(400)
				.json({ message: "New password must contain at least 8 characters." });

		const admin = await User.findById(req.user._id).select("+password");
		if (!admin || !(await admin.comparePassword(currentPassword))) {
			return res
				.status(400)
				.json({ message: "Current password is incorrect." });
		}
		admin.password = newPassword;
		await admin.save();
		return res.json({
			message:
				"Admin password updated successfully. Use the new password next time you log in.",
		});
	} catch (error) {
		next(error);
	}
}
