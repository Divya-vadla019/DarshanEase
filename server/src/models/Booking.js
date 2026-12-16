import mongoose from "mongoose";

const bookingSchema = new mongoose.Schema(
	{
		bookingReference: {
			type: String,
			required: true,
			unique: true,
			index: true,
		},

		idempotencyKey: {
			type: String,
			trim: true,
			maxlength: 100,
			default: undefined,
		},

		devotee: {
			type: mongoose.Schema.Types.ObjectId,
			ref: "User",
			required: true,
			index: true,
		},

		temple: {
			type: mongoose.Schema.Types.ObjectId,
			ref: "Temple",
			required: true,
		},

		darshan: {
			type: mongoose.Schema.Types.ObjectId,
			ref: "Darshan",
			required: true,
		},

		slot: {
			type: mongoose.Schema.Types.ObjectId,
			ref: "DarshanSlot",
			required: true,
		},

		devoteeName: {
			type: String,
			required: true,
			trim: true,
		},

		devoteePhone: {
			type: String,
			required: true,
			trim: true,
		},

		visitDate: {
			type: Date,
			required: true,
		},

		quantity: {
			type: Number,
			required: true,
			min: 1,
		},

		unitPrice: {
			type: Number,
			required: true,
			min: 0,
		},

		convenienceFee: {
			type: Number,
			required: true,
			min: 0,
		},

		totalAmount: {
			type: Number,
			required: true,
			min: 0,
		},

		status: {
			type: String,
			enum: ["pending", "confirmed", "cancelled", "expired"],
			default: "pending",
			index: true,
		},

		paymentStatus: {
			type: String,
			enum: ["pending", "simulated_success", "failed"],
			default: "pending",
		},

		paymentMode: {
			type: String,
			enum: ["demo"],
			default: "demo",
		},

		simulatedPaymentAt: {
			type: Date,
			default: null,
		},
	},
	{ timestamps: true },
);

bookingSchema.index(
	{ devotee: 1, idempotencyKey: 1 },
	{
		unique: true,
		partialFilterExpression: {
			idempotencyKey: { $type: "string" },
		},
	},
);

export default mongoose.models.Booking ||
	mongoose.model("Booking", bookingSchema);
