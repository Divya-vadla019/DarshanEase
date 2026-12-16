import mongoose from "mongoose";

const darshanSlotSchema = new mongoose.Schema(
	{
		darshan: {
			type: mongoose.Schema.Types.ObjectId,
			ref: "Darshan",
			required: true,
			index: true,
		},

		// Calendar date in YYYY-MM-DD format
		visitDate: {
			type: String,
			required: true,
			match: /^\d{4}-\d{2}-\d{2}$/,
		},

		startTime: {
			type: String,
			required: true,
			match: /^([01]\d|2[0-3]):[0-5]\d$/,
		},

		endTime: {
			type: String,
			required: true,
			match: /^([01]\d|2[0-3]):[0-5]\d$/,
		},

		capacity: {
			type: Number,
			required: true,
			min: 1,
		},

		// Tickets temporarily held by pending bookings
		reservedCount: {
			type: Number,
			default: 0,
			min: 0,
		},

		// Tickets belonging to confirmed bookings
		bookedCount: {
			type: Number,
			default: 0,
			min: 0,
		},

		isActive: {
			type: Boolean,
			default: true,
		},
	},
	{ timestamps: true },
);

// Prevent duplicate time slots for the same darshan and date
darshanSlotSchema.index(
	{ darshan: 1, visitDate: 1, startTime: 1 },
	{ unique: true },
);

darshanSlotSchema.index({
	darshan: 1,
	visitDate: 1,
	isActive: 1,
});

darshanSlotSchema.pre("validate", function () {
	if (this.startTime && this.endTime && this.startTime >= this.endTime) {
		this.invalidate("endTime", "End time must be later than start time.");
	}

	if (this.capacity < this.bookedCount + this.reservedCount) {
		this.invalidate(
			"capacity",
			"Capacity cannot be lower than existing reservations and bookings.",
		);
	}

	if (this.visitDate) {
		const date = new Date(`${this.visitDate}T00:00:00Z`);

		if (
			Number.isNaN(date.getTime()) ||
			date.toISOString().slice(0, 10) !== this.visitDate
		) {
			this.invalidate("visitDate", "Enter a valid calendar date.");
		}
	}
});
export default mongoose.models.DarshanSlot ||
	mongoose.model("DarshanSlot", darshanSlotSchema);
