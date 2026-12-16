import mongoose from "mongoose";

const templeSchema = new mongoose.Schema(
	{
		name: { type: String, required: true, trim: true, maxlength: 150 },
		description: { type: String, required: true, maxlength: 3000 },
		address: { type: String, required: true },
		city: { type: String, required: true, index: true },
		state: { type: String, required: true },
		timings: { type: String, required: true },
		category: { type: String, default: "Other", trim: true, maxlength: 60 },
		deity: { type: String, default: "", trim: true, maxlength: 100 },
		website: { type: String, default: "", trim: true },
		images: [{ type: String }],
		organizer: {
			type: mongoose.Schema.Types.ObjectId,
			ref: "User",
			required: true,
			index: true,
		},
		isActive: { type: Boolean, default: true },
	},
	{ timestamps: true },
);

templeSchema.index({
	name: "text",
	description: "text",
	city: "text",
	state: "text",
});
export default mongoose.model("Temple", templeSchema);
