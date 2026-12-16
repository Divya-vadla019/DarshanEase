import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import api from "../services/api";
import Notice from "../components/Notice";
import { useAuth } from "../context/AuthContext";

const API_ORIGIN = (
	import.meta.env.VITE_API_URL || "http://localhost:5000/api"
).replace(/\/api\/?$/, "");

const imageUrl = (value) => {
	if (!value) return "";

	if (/^https?:\/\//i.test(value)) {
		return value;
	}

	return `${API_ORIGIN}${value.startsWith("/") ? "" : "/"}${value}`;
};
const CONVENIENCE_FEE = 20;

const getLocalDate = () =>
	new Intl.DateTimeFormat("en-CA", {
		timeZone: "Asia/Kolkata",
		year: "numeric",
		month: "2-digit",
		day: "2-digit",
	}).format(new Date());

const makeRequestKey = () =>
	globalThis.crypto?.randomUUID?.() ||
	`${Date.now()}-${Math.random().toString(36).slice(2)}`;

export default function TempleDetail() {
	const { id } = useParams();
	const { user } = useAuth();
	const navigate = useNavigate();
	const requestKey = useRef("");

	const [data, setData] = useState(null);
	const [error, setError] = useState("");

	// In-page booking modal state
	const [bookingOpen, setBookingOpen] = useState(false);
	const [selectedDarshanId, setSelectedDarshanId] = useState("");
	const [slots, setSlots] = useState([]);
	const [loadingSlots, setLoadingSlots] = useState(false);
	const [bookingError, setBookingError] = useState("");
	const [busy, setBusy] = useState(false);
	const [form, setForm] = useState({
		devoteeName: user?.name || "",
		devoteePhone: user?.phone || "",
		visitDate: "",
		slotId: "",
		quantity: 1,
	});

	useEffect(() => {
		setForm((previous) => ({
			...previous,
			devoteeName: previous.devoteeName || user?.name || "",
			devoteePhone: previous.devoteePhone || user?.phone || "",
		}));
	}, [user]);

	useEffect(() => {
		let cancelled = false;
		api
			.get(`/temples/${id}`)
			.then((response) => {
				if (!cancelled) setData(response.data);
			})
			.catch((err) => {
				if (!cancelled)
					setError(err.response?.data?.message || "Unable to load temple.");
			});
		return () => {
			cancelled = true;
		};
	}, [id]);

	const darshans = data?.darshans || [];
	const selectedDarshan =
		darshans.find((item) => item._id === selectedDarshanId) || null;
	const selectedSlot = slots.find((slot) => slot._id === form.slotId) || null;
	const quantity = Number(form.quantity);

	const ticketAmount = useMemo(
		() =>
			selectedDarshan && Number.isInteger(quantity) && quantity > 0
				? selectedDarshan.price * quantity
				: 0,
		[selectedDarshan, quantity],
	);
	const totalAmount = ticketAmount + CONVENIENCE_FEE;

	// Fetch available slots only when the booking card is open and a date is chosen
	useEffect(() => {
		if (!bookingOpen || !selectedDarshanId || !form.visitDate) {
			setSlots([]);
			return;
		}
		let cancelled = false;
		async function loadSlots() {
			setLoadingSlots(true);
			setSlots([]);
			setBookingError("");
			setForm((previous) => ({ ...previous, slotId: "" }));
			try {
				const response = await api.get("/darshan-slots", {
					params: { darshanId: selectedDarshanId, visitDate: form.visitDate },
				});
				if (!cancelled) setSlots(response.data.slots || []);
			} catch (err) {
				if (!cancelled)
					setBookingError(
						err.response?.data?.message ||
							"Unable to load available time slots.",
					);
			} finally {
				if (!cancelled) setLoadingSlots(false);
			}
		}
		loadSlots();
		return () => {
			cancelled = true;
		};
	}, [bookingOpen, selectedDarshanId, form.visitDate]);

	function openBookingCard(darshanItem) {
		if (!user) {
			navigate("/login", { state: { from: `/temples/${id}` } });
			return;
		}
		requestKey.current = "";
		setBookingError("");
		setSlots([]);
		setSelectedDarshanId(darshanItem?._id || darshans[0]?._id || "");
		setForm({
			devoteeName: user?.name || "",
			devoteePhone: user?.phone || "",
			visitDate: "",
			slotId: "",
			quantity: 1,
		});
		setBookingOpen(true);
	}

	function closeBookingCard() {
		if (busy) return;
		requestKey.current = "";
		setBookingError("");
		setSlots([]);
		setBookingOpen(false);
	}

	function update(event) {
		requestKey.current = "";
		setForm((previous) => ({
			...previous,
			[event.target.name]: event.target.value,
		}));
	}

	async function submit(event) {
		event.preventDefault();
		setBookingError("");

		if (!selectedDarshan)
			return setBookingError(
				"No active darshan category is configured for this temple yet.",
			);
		if (!selectedSlot)
			return setBookingError("Please select an available time slot.");
		if (
			!Number.isInteger(quantity) ||
			quantity < 1 ||
			quantity > selectedDarshan.maxTicketsPerBooking ||
			quantity > selectedSlot.availableCount
		)
			return setBookingError(
				"Please select a valid ticket quantity within the available capacity.",
			);
		if (!/^[+()\d\s.-]{7,20}$/.test(form.devoteePhone.trim()))
			return setBookingError("Please enter a valid contact phone number.");

		setBusy(true);
		if (!requestKey.current) requestKey.current = makeRequestKey();
		try {
			const response = await api.post("/bookings", {
				darshanId: selectedDarshanId,
				slotId: form.slotId,
				devoteeName: form.devoteeName.trim(),
				devoteePhone: form.devoteePhone.trim(),
				quantity,
				idempotencyKey: requestKey.current,
			});
			setBookingOpen(false);
			navigate("/booking-success", {
				state: {
					booking: response.data.booking,
					payment: response.data.payment,
				},
			});
		} catch (err) {
			setBookingError(
				err.response?.data?.message || "Booking failed. Please try again.",
			);
		} finally {
			setBusy(false);
		}
	}

	if (error)
		return <div className="container py-5 alert alert-danger">{error}</div>;
	if (!data) return <div className="container py-5">Loading temple…</div>;

	const { temple } = data;
	const canBook = !user || user.role === "devotee";

	return (
		<main className="container py-5">
			<Link
				to="/temples"
				className="text-decoration-none border px-3 py-2 border-black rounded-3 All-temples-back-btn"
			>
				← All temples
			</Link>
			<div className="row g-5 mt-1">
				<div className="col-lg-7">
					{temple.images?.[0] ? (
						<img
							className="detail-image"
							src={imageUrl(temple.images[0])}
							alt={temple.name}
						/>
					) : (
						<div className="detail-placeholder">🛕</div>
					)}
					<span className="eyebrow mt-4 d-block">
						{temple.city}, {temple.state}
					</span>
					<h1 className="mt-2">{temple.name}</h1>
					{temple.deity && (
						<p className="text-secondary mb-2 temple-name-user">
							Presiding deity: {temple.deity}
						</p>
					)}
					<p className="lead temple-description-user">{temple.description}</p>
					<p>
						<strong>Address:</strong> {temple.address}
					</p>
					<p>
						<strong>Timings:</strong> {temple.timings}
					</p>
					{temple.website && (
						<p>
							<strong>Website:</strong>{" "}
							<a href={temple.website} target="_blank" rel="noreferrer">
								Official temple website ↗
							</a>
						</p>
					)}
					{canBook ? (
						<button
							type="button"
							className="btn btn-gold mt-2"
							onClick={() => openBookingCard(darshans[0] || null)}
						>
							Book Darshan
						</button>
					) : (
						<button className="btn btn-outline-secondary mt-2" disabled>
							Devotee account required to book
						</button>
					)}
					{!user && (
						<p className="small text-secondary mt-2">
							You will be asked to log in before continuing your booking.
						</p>
					)}
				</div>

				<div className="col-lg-5">
					<div className="booking-panel">
						<h3>Darshan options</h3>
						<p className="text-secondary">
							Choose your darshan category when booking.
						</p>
						{darshans.length ? (
							darshans.map((item) => (
								<div className="darshan-option" key={item._id}>
									<div>
										<strong>{item.name}</strong>
										<div className="small text-secondary">
											{item.description || "Temple darshan reservation"}
										</div>
										<div className="fw-bold mt-2">
											₹{Number(item.price).toFixed(2)}{" "}
											<small className="text-secondary fw-normal">
												/ ticket
											</small>
										</div>
									</div>
									{canBook ? (
										<button
											type="button"
											className="btn btn-gold"
											onClick={() => openBookingCard(item)}
										>
											Book
										</button>
									) : (
										<span className="small text-secondary">Devotee only</span>
									)}
								</div>
							))
						) : (
							<div className="empty-state">
								<p className="mb-2">
									Darshan categories are being configured for this temple.
								</p>
								<p className="small mb-0">
									You can open the booking flow; booking becomes available as
									soon as an Organizer adds categories and time slots.
								</p>
							</div>
						)}
					</div>
				</div>
			</div>

			{bookingOpen && (
				<div
					className="inline-booking-backdrop"
					role="dialog"
					aria-modal="true"
					aria-labelledby="inline-booking-title"
				>
					<div className="inline-booking-card">
						<div className="inline-booking-header">
							<div>
								<h3 id="inline-booking-title" className="mb-0">
									Book your darshan
								</h3>
								<p className="text-secondary small mb-0">
									Temple Name -{" "}
									<span className="temple-name-book-you-darshan">
										{" "}
										{temple?.name || "Temple booking"}
									</span>
								</p>
							</div>
							<button
								type="button"
								className="inline-booking-close"
								aria-label="Close booking card"
								onClick={closeBookingCard}
								disabled={busy}
							>
								×
							</button>
						</div>

						<Notice error={bookingError} />

						{!darshans.length ? (
							<div className="inline-booking-body">
								<p className="text-secondary mb-0">
									An Admin or the temple&apos;s Organizer must add an active
									darshan category and time slots before devotees can reserve
									tickets.
								</p>
							</div>
						) : (
							<form onSubmit={submit} className="inline-booking-form">
								<div className="inline-booking-body">
									<div className="mb-2">
										<label
											className="form-label mb-1"
											htmlFor="darshan-category"
										>
											Darshan category
										</label>
										<select
											id="darshan-category"
											className="form-select form-select-sm"
											value={selectedDarshanId}
											onChange={(event) => {
												requestKey.current = "";
												setSelectedDarshanId(event.target.value);
												setForm((previous) => ({ ...previous, slotId: "" }));
											}}
											required
										>
											{darshans.map((item) => (
												<option key={item._id} value={item._id}>
													{item.name} — ₹{Number(item.price).toFixed(2)} /
													ticket
												</option>
											))}
										</select>
									</div>

									{/* Single row: Devotee name + Contact phone */}
									<div className="inline-booking-pair mb-2">
										<div>
											<label className="form-label mb-1" htmlFor="devotee-name">
												Devotee name
											</label>
											<input
												id="devotee-name"
												className="form-control form-control-sm"
												name="devoteeName"
												value={form.devoteeName}
												onChange={update}
												maxLength="100"
												required
											/>
										</div>
										<div>
											<label
												className="form-label mb-1"
												htmlFor="devotee-phone"
											>
												Contact phone
											</label>
											<input
												id="devotee-phone"
												className="form-control form-control-sm"
												name="devoteePhone"
												type="tel"
												value={form.devoteePhone}
												onChange={update}
												maxLength="20"
												required
											/>
										</div>
									</div>

									{/* Single row: Visit date + Ticket quantity */}
									<div className="inline-booking-pair mb-2">
										<div>
											<label className="form-label mb-1" htmlFor="visit-date">
												Visit date
											</label>
											<input
												id="visit-date"
												className="form-control form-control-sm"
												name="visitDate"
												type="date"
												min={getLocalDate()}
												value={form.visitDate}
												onChange={(event) => {
													requestKey.current = "";
													setForm((previous) => ({
														...previous,
														visitDate: event.target.value,
														slotId: "",
													}));
													setSlots([]);
												}}
												required
											/>
										</div>
										<div>
											<label
												className="form-label mb-1"
												htmlFor="ticket-quantity"
											>
												Ticket quantity (max{" "}
												{selectedDarshan?.maxTicketsPerBooking || 0})
											</label>
											<input
												id="ticket-quantity"
												className="form-control form-control-sm"
												name="quantity"
												type="number"
												min="1"
												max={Math.min(
													selectedDarshan?.maxTicketsPerBooking || 1,
													selectedSlot?.availableCount ||
														selectedDarshan?.maxTicketsPerBooking ||
														1,
												)}
												step="1"
												value={form.quantity}
												onChange={update}
												required
											/>
										</div>
									</div>

									{form.visitDate && (
										<div className="mb-2">
											<label className="form-label mb-1">
												Available time slots
											</label>
											{loadingSlots ? (
												<p className="small text-secondary mb-0">
													Loading slots…
												</p>
											) : slots.length ? (
												<div className="inline-slot-grid">
													{slots.map((slot) => (
														<button
															type="button"
															key={slot._id}
															disabled={slot.availableCount < 1}
															aria-pressed={form.slotId === slot._id}
															onClick={() => {
																requestKey.current = "";
																setForm((previous) => ({
																	...previous,
																	slotId: slot._id,
																}));
															}}
															className={`inline-slot-btn ${
																form.slotId === slot._id ? "selected" : ""
															}`}
														>
															<strong>
																{slot.startTime} – {slot.endTime}
															</strong>
															<span>
																{slot.availableCount > 0
																	? `${slot.availableCount} seats left`
																	: "Full"}
															</span>
														</button>
													))}
												</div>
											) : (
												<p className="small text-secondary mb-0">
													No slots available for this date. Choose another date.
												</p>
											)}
										</div>
									)}

									<div className="price-summary inline-price-summary">
										<div>
											<span>
												Ticket price ×{" "}
												{Number.isInteger(quantity) ? quantity : 0}
											</span>
											<strong>₹{ticketAmount.toFixed(2)}</strong>
										</div>
										<div>
											<span>Convenience fee</span>
											<strong>₹{CONVENIENCE_FEE.toFixed(2)}</strong>
										</div>
										<hr className="my-1" />
										<div className="fw-bold">
											<span>Total</span>
											<span>₹{totalAmount.toFixed(2)}</span>
										</div>
									</div>

									<p className="small text-secondary mt-2 mb-0">
										Demo payment only. No actual money will be collected.
									</p>
								</div>

								<div className="inline-booking-footer">
									<button
										type="button"
										className="btn btn-outline-secondary"
										onClick={closeBookingCard}
										disabled={busy}
									>
										Cancel
									</button>
									<button
										type="submit"
										className="btn btn-gold"
										disabled={
											busy ||
											!selectedSlot ||
											loadingSlots ||
											!Number.isInteger(quantity) ||
											quantity < 1 ||
											quantity > (selectedDarshan?.maxTicketsPerBooking || 0) ||
											quantity > (selectedSlot?.availableCount || 0)
										}
									>
										{busy ? "Confirming booking…" : "Continue with payment"}
									</button>
								</div>
							</form>
						)}
					</div>
				</div>
			)}
		</main>
	);
}
