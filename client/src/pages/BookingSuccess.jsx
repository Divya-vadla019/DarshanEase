import { Link, useLocation } from "react-router-dom";

export default function BookingSuccess() {
	const { state } = useLocation();
	const booking = state?.booking;
	const payment = state?.payment;

	if (!booking) {
		return (
			<main className="container py-5">
				<h2>Booking confirmation</h2>
				<p>View your reservation history to find your booking.</p>
				<Link to="/my-bookings" className="btn btn-gold">
					View my bookings
				</Link>
			</main>
		);
	}

	return (
		<main className="container py-5">
			<div className="success-card mx-auto">
				<div className="success-icon">✓</div>
				<h1>Booking confirmed!</h1>

				<p className="text-secondary">
					Your demo payment was successful. No real money was collected.
				</p>

				<div className="reference">{booking.bookingReference}</div>

				<p>
					<strong>{booking.temple?.name}</strong>
					<br />
					{booking.darshan?.name}
				</p>

				<p>
					Visit: {new Date(booking.visitDate).toLocaleDateString("en-IN")}
					<br />
					Tickets: {booking.quantity}
					{booking.slot && (
						<>
							<br />
							Time: {booking.slot.startTime} - {booking.slot.endTime}
						</>
					)}
				</p>

				<h3>₹{Number(booking.totalAmount).toFixed(2)}</h3>

				<p className="small text-success">
					Payment status: {payment?.status || booking.paymentStatus}
				</p>

				<Link className="btn btn-gold mt-3" to="/my-bookings">
					Go to my bookings
				</Link>
			</div>
		</main>
	);
}
