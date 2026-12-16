import mongoose from "mongoose";
import dns from "node:dns";

dns.setServers(["8.8.8.8", "8.8.4.4"]);

export const connectDB = async () => {
	try {
		await mongoose.connect(process.env.MONGO_URI);
		console.log("MongoDB connected:", mongoose.connection.host);
	} catch (error) {
		console.error("Database connection failed:", error.message);
		process.exit(1);
	}
};
