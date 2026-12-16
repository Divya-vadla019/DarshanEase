import mongoose from "mongoose";

const darshanSchema = new mongoose.Schema(
	{
		temple: {
			type: mongoose.Schema.Types.ObjectId,
			ref: "Temple",
			required: true,
			index: true,
		},
		name: {
			type: String,
			required: true,
			enum: ["Normal Darshan", "VIP Darshan", "Special Darshan", "Other"],
		},
		description: {
			type: String,
			default: "",
			trim: true,
		},
		price: {
			type: Number,
			required: true,
			min: 0,
		},
		maxTicketsPerBooking: {
			type: Number,
			default: 10,
			min: 1,
			max: 100,
		},
		isActive: {
			type: Boolean,
			default: true,
		},
	},
	{ timestamps: true },
);

darshanSchema.index({ temple: 1, isActive: 1 });

export default mongoose.models.Darshan ||
	mongoose.model("Darshan", darshanSchema);
