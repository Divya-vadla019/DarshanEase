import mongoose from "mongoose";
import DarshanSlot from "../models/DarshanSlot.js";
import Darshan from "../models/Darshan.js";
import Temple from "../models/Temple.js";

const getIndiaToday = () =>
	new Intl.DateTimeFormat("en-CA", {
		timeZone: "Asia/Kolkata",
	}).format(new Date());

const isValidDate = (value) => {
	if (!/^\d{4}-\d{2}-\d{2}$/.test(value || "")) {
		return false;
	}

	const date = new Date(`${value}T00:00:00.000Z`);

	return (
		!Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value
	);
};

const isValidTime = (value) => /^([01]\d|2[0-3]):[0-5]\d$/.test(value || "");

const canManageDarshan = async (darshanId, user) => {
	const darshan = await Darshan.findById(darshanId);

	if (!darshan || !darshan.isActive) {
		return { error: "Darshan category not found or inactive." };
	}

	const temple = await Temple.findById(darshan.temple);

	if (!temple || !temple.isActive) {
		return { error: "Temple not found or inactive." };
	}

	const isAdmin = user.role === "admin";
	const isOwner = String(temple.organizer) === String(user._id);

	if (!isAdmin && !isOwner) {
		return {
			error: "You are not authorized to manage this darshan.",
		};
	}

	return { darshan, temple };
};

export async function createDarshanSlot(req, res, next) {
	try {
		const { darshanId, visitDate, startTime, endTime, capacity } = req.body;

		const numericCapacity = Number(capacity);

		if (
			!darshanId ||
			!mongoose.Types.ObjectId.isValid(darshanId) ||
			!isValidDate(visitDate) ||
			!isValidTime(startTime) ||
			!isValidTime(endTime) ||
			startTime >= endTime ||
			!Number.isInteger(numericCapacity) ||
			numericCapacity < 1
		) {
			return res.status(400).json({
				message: "Enter a valid darshan, future date, time range and capacity.",
			});
		}

		if (visitDate < getIndiaToday()) {
			return res.status(400).json({
				message: "You cannot create a slot for a past date.",
			});
		}

		const access = await canManageDarshan(darshanId, req.user);

		if (access.error) {
			return res.status(403).json({
				message: access.error,
			});
		}

		const overlap = await DarshanSlot.findOne({
			darshan: darshanId,
			visitDate,
			isActive: true,
			startTime: { $lt: endTime },
			endTime: { $gt: startTime },
		});

		if (overlap) {
			return res.status(409).json({
				message: "This time overlaps with an existing active slot.",
			});
		}

		const slot = await DarshanSlot.create({
			darshan: darshanId,
			visitDate,
			startTime,
			endTime,
			capacity: numericCapacity,
		});

		return res.status(201).json({
			message: "Darshan slot created successfully.",
			slot,
		});
	} catch (error) {
		if (error.code === 11000) {
			return res.status(409).json({
				message: "A slot with this date and start time already exists.",
			});
		}

		return next(error);
	}
}

export async function listDarshanSlots(req, res, next) {
	try {
		const { darshanId, visitDate } = req.query;

		if (
			!darshanId ||
			!mongoose.Types.ObjectId.isValid(darshanId) ||
			!isValidDate(visitDate)
		) {
			return res.status(400).json({
				message: "A valid darshan ID and visit date are required.",
			});
		}

		const darshan = await Darshan.findOne({
			_id: darshanId,
			isActive: true,
		});

		if (!darshan) {
			return res.status(404).json({
				message: "Darshan category not found or inactive.",
			});
		}

		if (visitDate < getIndiaToday()) {
			return res.json({ slots: [] });
		}

		const slotFilter = { darshan: darshanId, visitDate, isActive: true };
		if (visitDate === getIndiaToday()) {
			const currentTime = new Intl.DateTimeFormat("en-GB", {
				timeZone: "Asia/Kolkata", hour: "2-digit", minute: "2-digit", hourCycle: "h23",
			}).format(new Date());
			slotFilter.startTime = { $gt: currentTime };
		}
		const slots = await DarshanSlot.find(slotFilter).sort({ startTime: 1 });

		const availableSlots = slots.map((slot) => ({
			...slot.toObject(),
			availableCount: Math.max(
				0,
				slot.capacity - slot.bookedCount - slot.reservedCount,
			),
		}));

		return res.json({
			slots: availableSlots,
		});
	} catch (error) {
		return next(error);
	}
}

export async function updateDarshanSlot(req, res, next) {
	try {
		const slot = await DarshanSlot.findById(req.params.id);

		if (!slot) {
			return res.status(404).json({
				message: "Darshan slot not found.",
			});
		}

		const access = await canManageDarshan(slot.darshan, req.user);

		if (access.error) {
			return res.status(403).json({
				message: access.error,
			});
		}

		const { visitDate, startTime, endTime, capacity, isActive } = req.body;

		const nextDate = visitDate ?? slot.visitDate;
		const nextStart = startTime ?? slot.startTime;
		const nextEnd = endTime ?? slot.endTime;
		const nextCapacity =
			capacity === undefined ? slot.capacity : Number(capacity);
		const nextActive = typeof isActive === "boolean" ? isActive : slot.isActive;

		if (
			!isValidDate(nextDate) ||
			!isValidTime(nextStart) ||
			!isValidTime(nextEnd) ||
			nextStart >= nextEnd ||
			!Number.isInteger(nextCapacity) ||
			nextCapacity < 1 ||
			nextCapacity < slot.bookedCount + slot.reservedCount
		) {
			return res.status(400).json({
				message:
					"Invalid date, time or capacity. Capacity cannot be below existing bookings.",
			});
		}

		if (nextActive && nextDate < getIndiaToday()) {
			return res.status(400).json({
				message: "An active slot cannot be scheduled for a past date.",
			});
		}

		if (nextActive) {
			const overlap = await DarshanSlot.findOne({
				_id: { $ne: slot._id },
				darshan: slot.darshan,
				visitDate: nextDate,
				isActive: true,
				startTime: { $lt: nextEnd },
				endTime: { $gt: nextStart },
			});

			if (overlap) {
				return res.status(409).json({
					message: "This time overlaps with another active slot.",
				});
			}
		}

		slot.visitDate = nextDate;
		slot.startTime = nextStart;
		slot.endTime = nextEnd;
		slot.capacity = nextCapacity;
		slot.isActive = nextActive;

		await slot.save();

		return res.json({
			message: "Darshan slot updated successfully.",
			slot,
		});
	} catch (error) {
		if (error.code === 11000) {
			return res.status(409).json({
				message: "A slot with this date and start time already exists.",
			});
		}

		return next(error);
	}
}

export async function deleteDarshanSlot(req, res, next) {
	try {
		const slot = await DarshanSlot.findById(req.params.id);

		if (!slot) {
			return res.status(404).json({
				message: "Darshan slot not found.",
			});
		}

		const access = await canManageDarshan(slot.darshan, req.user);

		if (access.error) {
			return res.status(403).json({
				message: access.error,
			});
		}

		slot.isActive = false;
		await slot.save();

		return res.json({
			message: "Darshan slot deactivated successfully.",
		});
	} catch (error) {
		return next(error);
	}
}
