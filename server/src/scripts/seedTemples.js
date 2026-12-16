import dotenv from "dotenv";
import path from "node:path";
import { fileURLToPath } from "node:url";
import mongoose from "mongoose";

import { connectDB } from "../config/db.js";
import User from "../models/User.js";
import Temple from "../models/Temple.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({
	path: path.resolve(__dirname, "../../.env"),
});

// Images are stored directly inside server/uploadsimg/
// Express must serve this folder using the /uploadsimg URL.
const IMAGE_BASE_PATH = "/uploadsimg";

// Demo temple records with their corresponding local images.
const demoTemples = [
	{
		name: "Sri Venkateswara Temple (Demo Listing)",
		category: "Vishnu",
		deity: "Lord Venkateswara",
		description:
			"Demo listing inspired by the renowned hill shrine at Tirumala. Use this record to test temple discovery, details and darshan booking flows.",
		address: "Tirumala, Tirupati district",
		city: "Tirupati",
		state: "Andhra Pradesh",
		timings: "Demo timings — verify with the official temple website",
		images: [`${IMAGE_BASE_PATH}/Sri_Venkateswara_Temple.jpg`],
	},
	{
		name: "Sri Mallikarjuna Swamy Temple (Demo Listing)",
		category: "Shiva",
		deity: "Lord Mallikarjuna",
		description:
			"Demo listing for a Jyotirlinga pilgrimage destination in Srisailam. This sample content is for development and testing only.",
		address: "Srisailam, Nandyal district",
		city: "Srisailam",
		state: "Andhra Pradesh",
		timings: "Demo timings — verify with the official temple website",
		images: [`${IMAGE_BASE_PATH}/Sri_Mallikarjuna_Swamy.jpg`],
	},
	{
		name: "Sri Meenakshi Amman Temple (Demo Listing)",
		category: "Devi",
		deity: "Goddess Meenakshi",
		description:
			"Demo listing inspired by the historic temple complex in Madurai, included to demonstrate the temple discovery experience.",
		address: "Madurai, Tamil Nadu",
		city: "Madurai",
		state: "Tamil Nadu",
		timings: "Demo timings — verify with the official temple website",
		images: [`${IMAGE_BASE_PATH}/Sri_Meenakshi_Amman.jpg`],
	},
	{
		name: "Sri Ramanathaswamy Temple (Demo Listing)",
		category: "Shiva",
		deity: "Lord Shiva",
		description:
			"Demo listing for the famous pilgrimage site at Rameswaram. Details and timings must be verified before production use.",
		address: "Rameswaram, Ramanathapuram district",
		city: "Rameswaram",
		state: "Tamil Nadu",
		timings: "Demo timings — verify with the official temple website",
		images: [`${IMAGE_BASE_PATH}/Sri_Ramanathaswamy_Temple.jpg`],
	},
	{
		name: "Shri Kashi Vishwanath Temple (Demo Listing)",
		category: "Shiva",
		deity: "Lord Shiva",
		description:
			"Demo listing inspired by the sacred temple in Varanasi. This is not an official listing and is not affiliated with the temple trust.",
		address: "Vishwanath Gali, Varanasi",
		city: "Varanasi",
		state: "Uttar Pradesh",
		timings: "Demo timings — verify with the official temple website",
		images: [`${IMAGE_BASE_PATH}/Shri_Kashi_Vishwanath.jpg`],
	},
	{
		name: "Shri Jagannath Temple (Demo Listing)",
		category: "Vishnu",
		deity: "Lord Jagannath",
		description:
			"Demo listing inspired by the important pilgrimage destination in Puri. Sample content for testing only.",
		address: "Grand Road, Puri",
		city: "Puri",
		state: "Odisha",
		timings: "Demo timings — verify with the official temple website",
		images: [`${IMAGE_BASE_PATH}/Shri_Jagannath_Temple.jpg`],
	},
	{
		name: "Shree Siddhivinayak Temple (Demo Listing)",
		category: "Ganesha",
		deity: "Lord Ganesha",
		description:
			"Demo listing inspired by the well-known Ganesha temple in Mumbai. Verify all visit information with official sources.",
		address: "Prabhadevi, Mumbai",
		city: "Mumbai",
		state: "Maharashtra",
		timings: "Demo timings — verify with the official temple website",
		images: [`${IMAGE_BASE_PATH}/Shree_Siddhivinayak.jpg`],
	},
	{
		name: "Shri Mata Vaishno Devi Shrine (Demo Listing)",
		category: "Devi",
		deity: "Mata Vaishno Devi",
		description:
			"Demo listing inspired by the hill shrine near Katra. Actual travel permissions, registration and yatra details must be checked officially.",
		address: "Trikuta Hills, Katra",
		city: "Katra",
		state: "Jammu and Kashmir",
		timings: "Demo timings — verify with the official shrine board",
		images: [`${IMAGE_BASE_PATH}/Shri_Mata_Vaishno_Devi_Shrine.jpg`],
	},
	{
		name: "Shri Hanuman Garhi Temple (Demo Listing)",
		category: "Hanuman",
		deity: "Lord Hanuman",
		description:
			"Demo listing inspired by the Hanuman temple in Ayodhya. Included as sample content for category filtering and cards.",
		address: "Hanuman Garhi, Ayodhya",
		city: "Ayodhya",
		state: "Uttar Pradesh",
		timings: "Demo timings — verify with the official temple website",
		images: [`${IMAGE_BASE_PATH}/Shri_Hanuman_Garhi_Temple.jpg`],
	},
	{
		name: "Shri Swaminarayan Akshardham (Demo Listing)",
		category: "Other",
		deity: "Swaminarayan",
		description:
			"Demo listing inspired by the cultural and spiritual complex in Delhi. Check official visitor guidance before planning a real visit.",
		address: "Pandav Nagar, New Delhi",
		city: "New Delhi",
		state: "Delhi",
		timings: "Demo timings — verify with the official website",
		images: [`${IMAGE_BASE_PATH}/Shri_Swaminarayan_Akshardham.jpg`],
	},
	{
		name: "Sri Kanaka Durga Temple (Demo Listing)",
		category: "Devi",
		deity: "Goddess Kanaka Durga",
		description:
			"Demo listing inspired by the famous hilltop temple located in Vijayawada. Sample content for testing temple discovery and darshan booking features.",
		address: "Indrakeeladri Hill, Vijayawada",
		city: "Vijayawada",
		state: "Andhra Pradesh",
		timings: "Demo timings — verify with the official temple website",
		images: [`${IMAGE_BASE_PATH}/Sri_Kanaka_Durga.webp`],
	},
	{
		name: "Sri Padmavathi Ammavari Temple (Demo Listing)",
		category: "Devi",
		deity: "Goddess Padmavathi",
		description:
			"Demo listing inspired by the renowned temple dedicated to Goddess Padmavathi in Tiruchanur. Included for testing pilgrimage discovery.",
		address: "Tiruchanur, Tirupati",
		city: "Tirupati",
		state: "Andhra Pradesh",
		timings: "Demo timings — verify with the official temple website",
		images: [`${IMAGE_BASE_PATH}/Sri_Padmavathi_Ammavari.jpg`],
	},
	{
		name: "Sri Yaganti Uma Maheswara Temple (Demo Listing)",
		category: "Shiva",
		deity: "Lord Shiva",
		description:
			"Demo listing inspired by the historic Uma Maheswara temple in Yaganti, known for its spiritual and architectural significance.",
		address: "Yaganti, Banaganapalle",
		city: "Yaganti",
		state: "Andhra Pradesh",
		timings: "Demo timings — verify with the official temple website",
		images: [`${IMAGE_BASE_PATH}/Sri_Yaganti_Uma_Maheswara.jpg`],
	},
	{
		name: "Sri Ranganathaswamy Temple (Demo Listing)",
		category: "Vishnu",
		deity: "Lord Ranganatha",
		description:
			"Demo listing inspired by the famous Sri Ranganathaswamy Temple in Srirangam, Tamil Nadu. Sample content for temple browsing and booking tests.",
		address: "Srirangam, Tiruchirappalli",
		city: "Srirangam",
		state: "Tamil Nadu",
		timings: "Demo timings — verify with the official temple website",
		images: [`${IMAGE_BASE_PATH}/Sri_Ranganathaswamy_Temple.jpg`],
	},
	{
		name: "Sri Bhadrachalam Seetha Ramachandra Swamy Temple (Demo Listing)",
		category: "Vishnu",
		deity: "Lord Rama",
		description:
			"Demo listing inspired by the famous temple dedicated to Lord Rama in Bhadrachalam. Included as sample data for testing temple details and darshan booking.",
		address: "Bhadrachalam, Bhadradri Kothagudem district",
		city: "Bhadrachalam",
		state: "Telangana",
		timings: "Demo timings — verify with the official temple website",
		images: [
			`${IMAGE_BASE_PATH}/Sri_Bhadrachalam_Seetha_Ramachandra_Swamy.jpg`,
		],
	},
];

async function seedTemples() {
	try {
		// Confirm the existing image folder is available.
		const imageFolder = path.resolve(__dirname, "../../uploadsimg");

		if (!mongoose.connection.readyState) {
			await connectDB();
		}

		const fs = await import("node:fs");

		if (!fs.existsSync(imageFolder)) {
			throw new Error(`Image folder not found: ${imageFolder}`);
		}

		// Check all image files before updating database records.
		for (const temple of demoTemples) {
			const filename = temple.images[0].split("/").pop();
			const imagePath = path.join(imageFolder, filename);

			if (!fs.existsSync(imagePath)) {
				throw new Error(`Missing image for ${temple.name}: ${filename}`);
			}
		}

		const requestedOrganizerEmail =
			process.env.ORGANIZER_EMAIL?.trim().toLowerCase();

		const organizer = requestedOrganizerEmail
			? await User.findOne({
					email: requestedOrganizerEmail,
					role: "organizer",
					isActive: true,
				})
			: await User.findOne({
					role: "admin",
					isActive: true,
				});

		if (!organizer) {
			throw new Error(
				requestedOrganizerEmail
					? "The ORGANIZER_EMAIL account was not found or is not an active Organizer."
					: "No active Admin account found. Run the Admin seed script first.",
			);
		}

		let created = 0;
		let updated = 0;
		let unchanged = 0;

		for (const temple of demoTemples) {
			const result = await Temple.updateOne(
				{ name: temple.name },
				{
					$set: {
						...temple,
						organizer: organizer._id,
						isActive: true,
					},
				},
				{ upsert: true },
			);

			if (result.upsertedCount > 0) {
				created++;
			} else if (result.modifiedCount > 0) {
				updated++;
			} else {
				unchanged++;
			}

			console.log(`Processed: ${temple.name}`);
		}

		console.log("\n========== TEMPLE SEED RESULT ==========");
		console.log(`Total temples: ${demoTemples.length}`);
		console.log(`Created: ${created}`);
		console.log(`Updated: ${updated}`);
		console.log(`Unchanged: ${unchanged}`);
		console.log("Image folder: server/uploadsimg");
		console.log("Image URL prefix: /uploadsimg/");
		console.log("========================================\n");
	} catch (error) {
		console.error("Temple seeding failed:", error.message);
		process.exitCode = 1;
	} finally {
		if (mongoose.connection.readyState !== 0) {
			await mongoose.disconnect();
		}
	}
}

await seedTemples();
