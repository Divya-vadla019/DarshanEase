import Darshan from "../models/Darshan.js";
import Temple from "../models/Temple.js";

export async function listDarshan(req, res, next) {
	try {
		const filter = { isActive: true };
		if (req.query.temple) filter.temple = req.query.temple;
		const items = await Darshan.find(filter).populate("temple", "name city");
		res.json({ darshans: items });
	} catch (e) {
		next(e);
	}
}

export async function createDarshan(req, res, next) {
	try {
		const { temple, name, description, price, maxTicketsPerBooking } = req.body;
		const templeDoc = await Temple.findById(temple);
		if (!templeDoc || !templeDoc.isActive)
			return res.status(404).json({ message: "Active temple not found." });
		if (req.user.role !== "admin" && !templeDoc.organizer.equals(req.user._id))
			return res
				.status(403)
				.json({ message: "You cannot manage this temple." });
		const item = await Darshan.create({
			temple,
			name,
			description,
			price: Number(price),
			maxTicketsPerBooking: Number(maxTicketsPerBooking || 10),
		});
		res.status(201).json({ darshan: item });
	} catch (e) {
		next(e);
	}
}

export async function updateDarshan(req, res, next) {
	try {
		const item = await Darshan.findById(req.params.id).populate("temple");
		if (!item)
			return res.status(404).json({ message: "Darshan service not found." });
		if (
			req.user.role !== "admin" &&
			!item.temple.organizer.equals(req.user._id)
		)
			return res
				.status(403)
				.json({ message: "You cannot manage this service." });
		[
			"name",
			"description",
			"price",
			"maxTicketsPerBooking",
			"isActive",
		].forEach((k) => {
			if (req.body[k] !== undefined)
				item[k] = ["price", "maxTicketsPerBooking"].includes(k)
					? Number(req.body[k])
					: req.body[k];
		});
		await item.save();
		res.json({ darshan: item });
	} catch (e) {
		next(e);
	}
}

export async function deleteDarshan(req, res, next) {
	try {
		const item = await Darshan.findById(req.params.id).populate("temple");
		if (!item)
			return res.status(404).json({ message: "Darshan service not found." });
		if (
			req.user.role !== "admin" &&
			!item.temple.organizer.equals(req.user._id)
		)
			return res
				.status(403)
				.json({ message: "You cannot manage this service." });
		item.isActive = false;
		await item.save();
		res.json({ message: "Darshan service deactivated." });
	} catch (e) {
		next(e);
	}
}
