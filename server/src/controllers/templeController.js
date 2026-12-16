import Temple from "../models/Temple.js";
import Darshan from "../models/Darshan.js";

const escapeRegex = (value = "") =>
	String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const getUploadedImagePaths = (files = []) =>
	files.map((file) => `/uploads/${file.filename}`);

// GET /api/temples
export async function listTemples(req, res, next) {
	try {
		const { search = "", city = "" } = req.query;

		const filter = { isActive: true };
		const searchText = String(search).trim();
		const cityText = String(city).trim();

		if (searchText) {
			const regex = new RegExp(escapeRegex(searchText), "i");

			filter.$or = [
				{ name: regex },
				{ description: regex },
				{ deity: regex },
				{ city: regex },
				{ state: regex },
				{ address: regex },
			];
		}

		if (cityText) {
			const cityRegex = new RegExp(escapeRegex(cityText), "i");

			const locationConditions = [
				{ city: cityRegex },
				{ state: cityRegex },
				{ address: cityRegex },
			];

			if (filter.$or) {
				filter.$and = [{ $or: filter.$or }, { $or: locationConditions }];
				delete filter.$or;
			} else {
				filter.$or = locationConditions;
			}
		}

		const temples = await Temple.find(filter)
			.populate("organizer", "name")
			.sort({ createdAt: -1 })
			.lean();

		res.set("Cache-Control", "no-store");
		return res.status(200).json({ temples });
	} catch (error) {
		next(error);
	}
}

// GET /api/temples/:id
export async function getTemple(req, res, next) {
	try {
		const temple = await Temple.findOne({
			_id: req.params.id,
			isActive: true,
		}).populate("organizer", "name");

		if (!temple) {
			return res.status(404).json({
				message: "Temple not found.",
			});
		}

		const darshans = await Darshan.find({
			temple: temple._id,
			isActive: true,
		});

		res.set("Cache-Control", "no-store");

		return res.status(200).json({
			temple,
			darshans,
		});
	} catch (error) {
		next(error);
	}
}

// POST /api/temples
export async function createTemple(req, res, next) {
	try {
		const {
			name,
			description,
			address,
			city,
			state,
			timings,
			category,
			deity,
			website,
		} = req.body;

		const images = getUploadedImagePaths(req.files);

		const temple = await Temple.create({
			name,
			description,
			address,
			city,
			state,
			timings,
			category,
			deity,
			website,
			images,
			organizer: req.user._id,
		});

		res.set("Cache-Control", "no-store");

		return res.status(201).json({
			message: "Temple created successfully.",
			temple,
		});
	} catch (error) {
		next(error);
	}
}

// PUT /api/temples/:id
export async function updateTemple(req, res, next) {
	try {
		const temple = await Temple.findById(req.params.id);

		if (!temple) {
			return res.status(404).json({
				message: "Temple not found.",
			});
		}

		const isAdmin = req.user.role === "admin";
		const isOwner = temple.organizer && temple.organizer.equals(req.user._id);

		if (!isAdmin && !isOwner) {
			return res.status(403).json({
				message: "You are not authorized to update this temple.",
			});
		}

		const editableFields = [
			"name",
			"description",
			"address",
			"city",
			"state",
			"timings",
			"category",
			"deity",
			"website",
		];

		editableFields.forEach((field) => {
			if (req.body[field] !== undefined) {
				temple[field] = req.body[field];
			}
		});

		// Keep existing images and append newly uploaded images.
		const newImages = getUploadedImagePaths(req.files);

		if (newImages.length > 0) {
			temple.images = [...(temple.images || []), ...newImages];
		}

		await temple.save();

		res.set("Cache-Control", "no-store");

		return res.status(200).json({
			message: "Temple updated successfully.",
			temple,
		});
	} catch (error) {
		next(error);
	}
}

// DELETE /api/temples/:id
export async function deleteTemple(req, res, next) {
	try {
		const temple = await Temple.findById(req.params.id);

		if (!temple) {
			return res.status(404).json({
				message: "Temple not found.",
			});
		}

		const isAdmin = req.user.role === "admin";
		const isOwner = temple.organizer && temple.organizer.equals(req.user._id);

		if (!isAdmin && !isOwner) {
			return res.status(403).json({
				message: "You are not authorized to delete this temple.",
			});
		}

		temple.isActive = false;
		await temple.save();

		await Darshan.updateMany({ temple: temple._id }, { isActive: false });

		return res.status(200).json({
			message: "Temple deactivated successfully.",
		});
	} catch (error) {
		next(error);
	}
}

// GET /api/temples/mine
export async function myTemples(req, res, next) {
	try {
		const temples = await Temple.find({
			organizer: req.user._id,
		}).sort({ createdAt: -1 });

		res.set("Cache-Control", "no-store");

		return res.status(200).json({ temples });
	} catch (error) {
		next(error);
	}
}
