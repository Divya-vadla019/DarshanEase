import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import api from "../services/api";
import Notice from "../components/Notice";
import { useAuth } from "../context/AuthContext";

const CONVENIENCE_FEE = 20;
const getLocalDate = () => {
	const parts = new Intl.DateTimeFormat("en-CA", {
		timeZone: "Asia/Kolkata",
		year: "numeric",
		month: "2-digit",
		day: "2-digit",
	}).format(new Date());
	return parts;
};
const makeRequestKey = () =>
	globalThis.crypto?.randomUUID?.() ||
	`${Date.now()}-${Math.random().toString(36).slice(2)}`;

export default function Booking() {
	const { darshanId, templeId } = useParams();
	const navigate = useNavigate();
	const { user } = useAuth();
	const requestKey = useRef("");
	const [temple, setTemple] = useState(null);
	const [darshans, setDarshans] = useState([]);
	const [selectedDarshanId, setSelectedDarshanId] = useState(darshanId || "");
	const [slots, setSlots] = useState([]);
	const [loading, setLoading] = useState(true);
	const [loadingSlots, setLoadingSlots] = useState(false);
	const [error, setError] = useState("");
	const [busy, setBusy] = useState(false);
	const [form, setForm] = useState({
		devoteeName: user?.name || "",
		devoteePhone: user?.phone || "",
		visitDate: "",
		slotId: "",
		quantity: 1,
	});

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

	useEffect(() => {
		setForm((previous) => ({
			...previous,
			devoteeName: previous.devoteeName || user?.name || "",
			devoteePhone: previous.devoteePhone || user?.phone || "",
		}));
	}, [user]);

	useEffect(() => {
		let cancelled = false;
		async function load() {
			setLoading(true);
			setError("");
			try {
				if (templeId) {
					const response = await api.get(`/temples/${templeId}`);
					if (cancelled) return;
					setTemple(response.data.temple);
					const list = response.data.darshans || [];
					setDarshans(list);
					setSelectedDarshanId((current) =>
						current && list.some((d) => d._id === current)
							? current
							: list[0]?._id || "",
					);
				} else {
					const response = await api.get("/darshan");
					if (cancelled) return;
					const item = (response.data.darshans || []).find(
						(d) => d._id === darshanId,
					);
					if (!item) throw new Error("This darshan category is unavailable.");
					setTemple(item.temple);
					setDarshans([item]);
					setSelectedDarshanId(item._id);
				}
			} catch (err) {
				if (!cancelled)
					setError(
						err.response?.data?.message ||
							err.message ||
							"Unable to load booking details.",
					);
			} finally {
				if (!cancelled) setLoading(false);
			}
		}
		load();
		return () => {
			cancelled = true;
		};
	}, [darshanId, templeId]);

	useEffect(() => {
		if (!selectedDarshanId || !form.visitDate) {
			setSlots([]);
			return;
		}
		let cancelled = false;
		async function loadSlots() {
			setLoadingSlots(true);
			setSlots([]);
			setForm((previous) => ({ ...previous, slotId: "" }));
			try {
				const response = await api.get("/darshan-slots", {
					params: { darshanId: selectedDarshanId, visitDate: form.visitDate },
				});
				if (!cancelled) setSlots(response.data.slots || []);
			} catch (err) {
				if (!cancelled)
					setError(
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
	}, [selectedDarshanId, form.visitDate]);

	function update(event) {
		requestKey.current = "";
		setForm((previous) => ({
			...previous,
			[event.target.name]: event.target.value,
		}));
	}

	async function submit(event) {
		event.preventDefault();
		setError("");
		if (!selectedDarshan)
			return setError(
				"No active darshan category is configured for this temple yet.",
			);
		if (!selectedSlot) return setError("Please select an available time slot.");
		if (
			!Number.isInteger(quantity) ||
			quantity < 1 ||
			quantity > selectedDarshan.maxTicketsPerBooking ||
			quantity > selectedSlot.availableCount
		)
			return setError(
				"Please select a valid ticket quantity within the available capacity.",
			);
		if (!/^[+()\d\s.-]{7,20}$/.test(form.devoteePhone.trim()))
			return setError("Please enter a valid contact phone number.");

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
			navigate("/booking-success", {
				state: {
					booking: response.data.booking,
					payment: response.data.payment,
				},
			});
		} catch (err) {
			setError(
				err.response?.data?.message || "Booking failed. Please try again.",
			);
		} finally {
			setBusy(false);
		}
	}

	if (loading)
		return <main className="container py-5">Loading booking details…</main>;

	return (
		<main className="container py-5">
			<div className="row justify-content-center">
				<div className="col-lg-8">
					<Link
						to={temple ? `/temples/${temple._id}` : "/temples"}
						className="text-decoration-none"
					>
						← Back to temple
					</Link>
					<h1 className="mt-3">Book your darshan</h1>
					<p className="text-secondary">{temple?.name || "Temple booking"}</p>
					<Notice error={error} />
					{!darshans.length ? (
						<div className="booking-panel">
							<h4>Booking is not configured yet</h4>
							<p className="text-secondary mb-0">
								An Admin or the temple's Organizer must add an active darshan
								category and time slots before devotees can reserve tickets.
							</p>
						</div>
					) : (
						<div className="booking-panel">
							<form onSubmit={submit}>
								<label className="form-label" htmlFor="darshan-category">
									Darshan category
								</label>
								<select
									id="darshan-category"
									className="form-select mb-3"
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
											{item.name} — ₹{Number(item.price).toFixed(2)} / ticket
										</option>
									))}
								</select>
								<label className="form-label" htmlFor="devotee-name">
									Devotee name
								</label>
								<input
									id="devotee-name"
									className="form-control mb-3"
									name="devoteeName"
									value={form.devoteeName}
									onChange={update}
									maxLength="100"
									required
								/>
								<label className="form-label" htmlFor="devotee-phone">
									Contact phone
								</label>
								<input
									id="devotee-phone"
									className="form-control mb-3"
									name="devoteePhone"
									type="tel"
									value={form.devoteePhone}
									onChange={update}
									maxLength="20"
									required
								/>
								<label className="form-label" htmlFor="visit-date">
									Visit date
								</label>
								<input
									id="visit-date"
									className="form-control mb-3"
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
								{form.visitDate && (
									<>
										<label className="form-label">Available time slots</label>
										{loadingSlots ? (
											<p>Loading slots…</p>
										) : slots.length ? (
											<div className="row g-2 mb-3">
												{slots.map((slot) => (
													<div className="col-sm-6" key={slot._id}>
														<button
															type="button"
															disabled={slot.availableCount < 1}
															aria-pressed={form.slotId === slot._id}
															onClick={() => {
																requestKey.current = "";
																setForm((previous) => ({
																	...previous,
																	slotId: slot._id,
																}));
															}}
															className={`btn w-100 text-start ${form.slotId === slot._id ? "btn-dark" : "btn-outline-secondary"}`}
														>
															<strong>
																{slot.startTime} – {slot.endTime}
															</strong>
															<br />
															<small>
																{slot.availableCount > 0
																	? `${slot.availableCount} seats available`
																	: "Fully booked"}
															</small>
														</button>
													</div>
												))}
											</div>
										) : (
											<p className="text-secondary">
												No slots are available for this date. Choose another
												date.
											</p>
										)}
									</>
								)}
								<label className="form-label" htmlFor="ticket-quantity">
									Ticket quantity (maximum{" "}
									{selectedDarshan?.maxTicketsPerBooking || 0})
								</label>
								<input
									id="ticket-quantity"
									className="form-control mb-4"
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
								<div className="price-summary">
									<div>
										<span>
											Ticket price × {Number.isInteger(quantity) ? quantity : 0}
										</span>
										<strong>₹{ticketAmount.toFixed(2)}</strong>
									</div>
									<div>
										<span>Convenience fee</span>
										<strong>₹{CONVENIENCE_FEE.toFixed(2)}</strong>
									</div>
									<hr />
									<div className="fs-5">
										<strong>Total</strong>
										<strong>₹{totalAmount.toFixed(2)}</strong>
									</div>
								</div>
								<p className="small text-secondary mt-3">
									Demo payment only. No actual money will be collected. A
									payment gateway can be integrated later.
								</p>
								<button
									type="submit"
									className="btn btn-gold btn-lg w-100"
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
									{busy ? "Confirming booking…" : "Continue with demo payment"}
								</button>
							</form>
						</div>
					)}
				</div>
			</div>
		</main>
	);
}
