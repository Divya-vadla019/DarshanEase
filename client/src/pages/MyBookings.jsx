import { useEffect, useState } from "react";
import api from "../services/api";

export default function MyBookings() {
	const [bookings, setBookings] = useState([]);
	const [error, setError] = useState("");
	const [loading, setLoading] = useState(true);
	const [downloading, setDownloading] = useState("");

	useEffect(() => {
		let cancelled = false;

		async function loadBookings() {
			try {
				const response = await api.get("/bookings/my");

				if (!cancelled) {
					setBookings(response.data.bookings || []);
				}
			} catch (err) {
				if (!cancelled) {
					setError(
						err.response?.data?.message || "Could not load your bookings.",
					);
				}
			} finally {
				if (!cancelled) {
					setLoading(false);
				}
			}
		}

		loadBookings();

		return () => {
			cancelled = true;
		};
	}, []);

	async function downloadTicket(id, reference) {
		setError("");
		setDownloading(id);

		let objectUrl = "";

		try {
			const response = await api.get(`/bookings/${id}/ticket`, {
				responseType: "blob",
			});

			if (response.data.type && response.data.type !== "application/pdf") {
				throw new Error("The server did not return a PDF ticket.");
			}

			objectUrl = URL.createObjectURL(response.data);

			const link = document.createElement("a");
			link.href = objectUrl;
			link.download = `${reference}.pdf`;

			document.body.appendChild(link);
			link.click();
			link.remove();
		} catch (err) {
			setError(
				err.message ||
					err.response?.data?.message ||
					"Unable to download your ticket.",
			);
		} finally {
			// Give the browser time to start the download.
			if (objectUrl) {
				window.setTimeout(() => {
					URL.revokeObjectURL(objectUrl);
				}, 1000);
			}

			setDownloading("");
		}
	}

	return (
		<main className="container py-5">
			<h1>My bookings</h1>

			<p className="text-secondary">
				Your reservation history and downloadable tickets.
			</p>

			{error && (
				<div className="alert alert-danger" role="alert">
					{error}
				</div>
			)}

			{loading ? (
				<p>Loading your bookings...</p>
			) : bookings.length === 0 ? (
				<div className="empty-state">
					<h4>No bookings yet</h4>
					<p>Your confirmed temple reservations will appear here.</p>
					<a href="/temples" className="btn btn-gold">
						Explore temples
					</a>
				</div>
			) : (
				<div className="table-responsive">
					<table className="table align-middle">
						<thead>
							<tr>
								<th>Reference</th>
								<th>Temple</th>
								<th>Darshan</th>
								<th>Visit date</th>
								<th>Time slot</th>
								<th>Tickets</th>
								<th>Amount</th>
								<th>Status</th>
								<th>Ticket</th>
							</tr>
						</thead>

						<tbody>
							{bookings.map((booking) => (
								<tr key={booking._id}>
									<td className="fw-semibold">{booking.bookingReference}</td>

									<td>{booking.temple?.name || "—"}</td>

									<td>{booking.darshan?.name || "—"}</td>

									<td>
										{new Date(booking.visitDate).toLocaleDateString("en-IN", {
											timeZone: "Asia/Kolkata",
										})}
									</td>

									<td>
										{booking.slot
											? `${booking.slot.startTime} - ${booking.slot.endTime}`
											: "—"}
									</td>

									<td>{booking.quantity}</td>

									<td>₹{Number(booking.totalAmount).toFixed(2)}</td>

									<td>
										<span
											className={`badge ${
												booking.status === "confirmed"
													? "bg-success"
													: "bg-secondary"
											}`}
										>
											{booking.status}
										</span>

										<div className="small text-secondary">
											{booking.paymentStatus === "simulated_success"
												? "Demo payment"
												: booking.paymentStatus}
										</div>
									</td>

									<td>
										{booking.status === "confirmed" ? (
											<button
												type="button"
												className="btn btn-sm btn-outline-dark"
												disabled={downloading === booking._id}
												onClick={() =>
													downloadTicket(booking._id, booking.bookingReference)
												}
											>
												{downloading === booking._id
													? "Downloading..."
													: "Download PDF"}
											</button>
										) : (
											"Not available"
										)}
									</td>
								</tr>
							))}
						</tbody>
					</table>
				</div>
			)}

			<p className="small text-secondary mt-3">
				All payments in this project are simulated. No real money is collected.
			</p>
		</main>
	);
}
