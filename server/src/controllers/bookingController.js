import mongoose from "mongoose";
import Booking from "../models/Booking.js";
import Darshan from "../models/Darshan.js";
import DarshanSlot from "../models/DarshanSlot.js";
import Temple from "../models/Temple.js";
import { createBookingReference } from "../utils/booking.js";
import { streamTicket } from "../utils/ticketPdf.js";

const CONVENIENCE_FEE = 20;

const httpError = (status, message) => {
	const error = new Error(message);
	error.status = status;
	return error;
};

const getIndiaToday = () =>
	new Intl.DateTimeFormat("en-CA", {
		timeZone: "Asia/Kolkata",
	}).format(new Date());

const populateBooking = (query) =>
	query
		.populate("devotee", "name email phone")
		.populate("temple", "name city state images")
		.populate("darshan", "name price")
		.populate("slot", "visitDate startTime endTime");

export async function createBooking(req, res, next) {
	const {
		darshanId,
		slotId,
		devoteeName,
		devoteePhone,
		quantity: requestedQuantity,
		idempotencyKey,
	} = req.body;

	const quantity = Number(requestedQuantity);
	const name = typeof devoteeName === "string" ? devoteeName.trim() : "";
	const phone = typeof devoteePhone === "string" ? devoteePhone.trim() : "";

	if (
		!darshanId ||
		!slotId ||
		!name ||
		!phone ||
		!Number.isInteger(quantity) ||
		quantity < 1
	) {
		return res.status(400).json({
			message: "Please provide valid booking details and ticket quantity.",
		});
	}

	if (!/^[+()\d\s.-]{7,20}$/.test(phone)) {
		return res.status(400).json({
			message: "Please enter a valid contact phone number.",
		});
	}

	if (
		idempotencyKey !== undefined &&
		(typeof idempotencyKey !== "string" ||
			idempotencyKey.length < 8 ||
			idempotencyKey.length > 100)
	) {
		return res.status(400).json({
			message: "Invalid booking request key.",
		});
	}

	let session;

	try {
		session = await mongoose.startSession();

		let bookingId = null;
		let createdNewBooking = false;

		await session.withTransaction(async () => {
			bookingId = null;
			createdNewBooking = false;

			// Return the previous result if this exact request was already processed.
			if (idempotencyKey) {
				const existing = await Booking.findOne({
					devotee: req.user._id,
					idempotencyKey,
				}).session(session);

				if (existing) {
					bookingId = existing._id;
					return;
				}
			}

			const darshan = await Darshan.findOne({
				_id: darshanId,
				isActive: true,
			}).session(session);

			if (!darshan) {
				throw httpError(404, "Darshan category is unavailable.");
			}

			if (quantity > darshan.maxTicketsPerBooking) {
				throw httpError(
					400,
					`Maximum ${darshan.maxTicketsPerBooking} tickets allowed per booking.`,
				);
			}

			const temple = await Temple.findOne({
				_id: darshan.temple,
				isActive: true,
			}).session(session);

			if (!temple) {
				throw httpError(404, "Temple is unavailable.");
			}

			const selectedSlot = await DarshanSlot.findOne({
				_id: slotId,
				darshan: darshan._id,
				isActive: true,
			}).session(session);

			if (!selectedSlot) {
				throw httpError(404, "Selected time slot is unavailable.");
			}

			const today = getIndiaToday();
			if (selectedSlot.visitDate < today) {
				throw httpError(400, "Visit date must be today or a future date.");
			}
			if (selectedSlot.visitDate === today) {
				const currentTime = new Intl.DateTimeFormat("en-GB", {
					timeZone: "Asia/Kolkata", hour: "2-digit", minute: "2-digit", hourCycle: "h23",
				}).format(new Date());
				if (selectedSlot.startTime <= currentTime) {
					throw httpError(400, "This darshan time has already ended. Please select another slot.");
				}
			}

			// Atomically update capacity inside the transaction.
			const updatedSlot = await DarshanSlot.findOneAndUpdate(
				{
					_id: selectedSlot._id,
					darshan: darshan._id,
					isActive: true,
					$expr: {
						$gte: [
							{
								$subtract: [
									"$capacity",
									{ $add: ["$bookedCount", "$reservedCount"] },
								],
							},
							quantity,
						],
					},
				},
				{
					$inc: { bookedCount: quantity },
				},
				{
					new: true,
					session,
					runValidators: true,
				},
			);

			if (!updatedSlot) {
				throw httpError(
					409,
					"This slot is unavailable or does not have enough seats.",
				);
			}

			const totalAmount = Number(
				(darshan.price * quantity + CONVENIENCE_FEE).toFixed(2),
			);

			// DEMO PAYMENT ONLY. No real payment is collected.
			const [booking] = await Booking.create(
				[
					{
						bookingReference: createBookingReference(),
						idempotencyKey: idempotencyKey || undefined,
						devotee: req.user._id,
						temple: temple._id,
						darshan: darshan._id,
						slot: updatedSlot._id,
						devoteeName: name,
						devoteePhone: phone,
						visitDate: new Date(`${selectedSlot.visitDate}T00:00:00.000Z`),
						quantity,
						unitPrice: darshan.price,
						convenienceFee: CONVENIENCE_FEE,
						totalAmount,
						status: "confirmed",
						paymentStatus: "simulated_success",
						paymentMode: "demo",
						simulatedPaymentAt: new Date(),
					},
				],
				{ session },
			);

			bookingId = booking._id;
			createdNewBooking = true;
		});

		if (!bookingId) {
			throw new Error("Booking could not be completed.");
		}

		const populated = await populateBooking(Booking.findById(bookingId));

		if (!populated) {
			throw new Error("Booking was saved but could not be retrieved.");
		}

		return res.status(createdNewBooking ? 201 : 200).json({
			booking: populated,
			message: createdNewBooking
				? "Booking confirmed successfully. Demo payment simulated; no real money was collected."
				: "This booking request was already processed.",
			payment: {
				mode: "demo",
				status: "simulated_success",
				realPaymentCollected: false,
			},
		});
	} catch (error) {
		// If two identical requests arrive simultaneously, return the first result.
		if (error.code === 11000 && idempotencyKey) {
			try {
				const existing = await Booking.findOne({
					devotee: req.user._id,
					idempotencyKey,
				});

				if (existing) {
					const populated = await populateBooking(
						Booking.findById(existing._id),
					);

					return res.status(200).json({
						booking: populated,
						message: "This booking request was already processed.",
						payment: {
							mode: "demo",
							status: "simulated_success",
							realPaymentCollected: false,
						},
					});
				}
			} catch (lookupError) {
				return next(lookupError);
			}
		}

		return next(error);
	} finally {
		if (session) {
			await session.endSession();
		}
	}
}

export async function myBookings(req, res, next) {
	try {
		const bookings = await Booking.find({
			devotee: req.user._id,
		})
			.populate("temple", "name city state images")
			.populate("darshan", "name price")
			.populate("slot", "visitDate startTime endTime")
			.sort({ createdAt: -1 });

		return res.json({ bookings });
	} catch (error) {
		return next(error);
	}
}

export async function organizerBookings(req, res, next) {
	try {
		let filter = {};

		if (req.user.role === "organizer") {
			const templeIds = await Temple.find({
				organizer: req.user._id,
			}).distinct("_id");

			filter = {
				temple: { $in: templeIds },
			};
		}

		const bookings = await Booking.find(filter)
			.populate("temple", "name city state")
			.populate("darshan", "name price")
			.populate("slot", "visitDate startTime endTime")
			.populate("devotee", "name email phone")
			.sort({ createdAt: -1 });

		return res.json({ bookings });
	} catch (error) {
		return next(error);
	}
}

export async function downloadTicket(req, res, next) {
	try {
		const booking = await Booking.findById(req.params.id)
			.populate("temple", "name")
			.populate("darshan", "name")
			.populate("slot", "visitDate startTime endTime");

		if (!booking) {
			return res.status(404).json({
				message: "Booking not found.",
			});
		}

		if (booking.status !== "confirmed") {
			return res.status(400).json({
				message: "Ticket is available only for confirmed bookings.",
			});
		}

		const isOwner = booking.devotee.equals(req.user._id);

		const isOrganizer =
			req.user.role === "organizer" &&
			(await Temple.exists({
				_id: booking.temple._id,
				organizer: req.user._id,
			}));

		if (!isOwner && !isOrganizer && req.user.role !== "admin") {
			return res.status(403).json({
				message: "You cannot access this ticket.",
			});
		}

		return await streamTicket(res, booking);
	} catch (error) {
		return next(error);
	}
}
