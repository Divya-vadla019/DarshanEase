import { useEffect, useState } from "react";
import api from "../services/api";
import Notice from "../components/Notice";

const emptyTemple = {
	name: "",
	description: "",
	address: "",
	city: "",
	state: "",
	timings: "",
	category: "Other",
	deity: "",
	website: "",
};

const getImageUrl = (image) => {
	if (!image) return "";

	if (/^https?:\/\//i.test(image)) {
		return image;
	}

	const apiOrigin = (
		api.defaults.baseURL || "http://localhost:5000/api"
	).replace(/\/api\/?$/, "");

	return `${apiOrigin}${image.startsWith("/") ? "" : "/"}${image}`;
};

const getLocalDate = () => {
	const date = new Date();
	const year = date.getFullYear();
	const month = String(date.getMonth() + 1).padStart(2, "0");
	const day = String(date.getDate()).padStart(2, "0");

	return `${year}-${month}-${day}`;
};

export default function Organizer() {
	const [temples, setTemples] = useState([]);
	const [darshans, setDarshans] = useState([]);
	const [bookings, setBookings] = useState([]);
	const [slots, setSlots] = useState([]);

	const [form, setForm] = useState(emptyTemple);
	const [images, setImages] = useState([]);
	const [editingTemple, setEditingTemple] = useState(null);
	const [editForm, setEditForm] = useState(emptyTemple);
	const [editImages, setEditImages] = useState([]);
	const [editSaving, setEditSaving] = useState(false);
	const [previews, setPreviews] = useState([]);

	const [darshan, setDarshan] = useState({
		temple: "",
		name: "Normal Darshan",
		description: "",
		price: "",
		maxTicketsPerBooking: 10,
	});

	const [slotForm, setSlotForm] = useState({
		darshanId: "",
		startTime: "09:00",
		endTime: "10:00",
		capacity: 50,
	});

	const [slotDate, setSlotDate] = useState(getLocalDate());
	const [error, setError] = useState("");
	const [success, setSuccess] = useState("");
	const [saving, setSaving] = useState(false);
	const [loading, setLoading] = useState(true);
	const [loadingSlots, setLoadingSlots] = useState(false);

	async function load() {
		try {
			const [templeResponse, bookingResponse, darshanResponse] =
				await Promise.all([
					api.get("/temples/mine"),
					api.get("/bookings/organizer"),
					api.get("/darshan"),
				]);

			const ownTemples = templeResponse.data.temples || [];
			const templeIds = new Set(ownTemples.map((temple) => String(temple._id)));

			const ownDarshans = (darshanResponse.data.darshans || []).filter(
				(item) => item.temple && templeIds.has(String(item.temple._id)),
			);

			setTemples(ownTemples);
			setDarshans(ownDarshans);
			setBookings(bookingResponse.data.bookings || []);
			setError("");
		} catch (err) {
			setError(err.response?.data?.message || "Unable to load organizer data.");
		} finally {
			setLoading(false);
		}
	}

	useEffect(() => {
		load();
	}, []);

	useEffect(() => {
		const urls = images.map((file) => URL.createObjectURL(file));
		setPreviews(urls);

		return () => {
			urls.forEach((url) => URL.revokeObjectURL(url));
		};
	}, [images]);

	const [editPreviews, setEditPreviews] = useState([]);

	useEffect(() => {
		const urls = editImages.map((file) => URL.createObjectURL(file));
		setEditPreviews(urls);

		return () => {
			urls.forEach((url) => URL.revokeObjectURL(url));
		};
	}, [editImages]);

	useEffect(() => {
		if (!slotForm.darshanId || !slotDate) {
			setSlots([]);
			return;
		}

		let cancelled = false;

		async function loadSlots() {
			setLoadingSlots(true);

			try {
				const response = await api.get("/darshan-slots", {
					params: {
						darshanId: slotForm.darshanId,
						visitDate: slotDate,
					},
				});

				if (!cancelled) {
					setSlots(response.data.slots || []);
				}
			} catch (err) {
				if (!cancelled) {
					setSlots([]);
					setError(err.response?.data?.message || "Unable to load time slots.");
				}
			} finally {
				if (!cancelled) {
					setLoadingSlots(false);
				}
			}
		}

		loadSlots();

		return () => {
			cancelled = true;
		};
	}, [slotForm.darshanId, slotDate]);

	function chooseImages(event) {
		const files = Array.from(event.target.files || []);

		if (files.length > 5) {
			setError("Choose up to 5 images.");
			event.target.value = "";
			return;
		}

		const invalid = files.some(
			(file) =>
				!["image/jpeg", "image/png", "image/webp"].includes(file.type) ||
				file.size > 3 * 1024 * 1024,
		);

		if (invalid) {
			setError("Each image must be JPG, PNG or WEBP and no larger than 3 MB.");
			event.target.value = "";
			return;
		}

		setError("");
		setImages(files);
	}

	async function createTemple(event) {
		event.preventDefault();
		setError("");
		setSuccess("");
		setSaving(true);

		try {
			const payload = new FormData();

			Object.entries(form).forEach(([key, value]) => {
				payload.append(key, value);
			});

			images.forEach((file) => {
				payload.append("images", file);
			});

			await api.post("/temples", payload);

			setForm(emptyTemple);
			setImages([]);
			setSuccess("Temple profile created successfully.");

			await load();
		} catch (err) {
			setError(err.response?.data?.message || "Could not create temple.");
		} finally {
			setSaving(false);
		}
	}

	function openEditTemple(temple) {
		setEditingTemple(temple);
		setEditForm({
			name: temple.name || "",
			description: temple.description || "",
			address: temple.address || "",
			city: temple.city || "",
			state: temple.state || "",
			timings: temple.timings || "",
			category: temple.category || "Other",
			deity: temple.deity || "",
			website: temple.website || "",
		});
		setEditImages([]);
		setError("");
		setSuccess("");
	}

	function closeEditTemple() {
		if (editSaving) return;
		setEditingTemple(null);
		setEditImages([]);
	}

	async function saveTempleChanges(event) {
		event.preventDefault();
		if (!editingTemple) return;

		setError("");
		setSuccess("");
		setEditSaving(true);

		try {
			const payload = new FormData();
			Object.entries(editForm).forEach(([key, value]) => {
				payload.append(key, value);
			});
			editImages.forEach((file) => payload.append("images", file));

			await api.put(`/temples/${editingTemple._id}`, payload);
			setEditingTemple(null);
			setEditImages([]);
			setSuccess("Temple details updated successfully.");
			await load();
		} catch (err) {
			setError(
				err.response?.data?.message || "Could not update temple details.",
			);
		} finally {
			setEditSaving(false);
		}
	}

	async function editDarshan(item) {
		const priceText = window.prompt(
			`Ticket price for ${item.name}`,
			String(item.price),
		);
		if (priceText === null) return;
		const price = Number(priceText);
		if (!Number.isFinite(price) || price < 0) {
			setError("Enter a valid non-negative ticket price.");
			return;
		}
		try {
			await api.put(`/darshan/${item._id}`, { price });
			setSuccess("Darshan price updated successfully.");
			await load();
		} catch (err) {
			setError(
				err.response?.data?.message || "Could not update darshan category.",
			);
		}
	}

	async function disableDarshan(item) {
		if (
			!window.confirm(
				`Deactivate ${item.name}? Existing booking history will be retained.`,
			)
		)
			return;
		try {
			await api.delete(`/darshan/${item._id}`);
			setSuccess("Darshan category deactivated.");
			await load();
		} catch (err) {
			setError(
				err.response?.data?.message || "Could not deactivate darshan category.",
			);
		}
	}

	async function deleteSlot(slot) {
		if (!window.confirm("Deactivate this time slot?")) return;
		try {
			await api.delete(`/darshan-slots/${slot._id}`);
			const response = await api.get("/darshan-slots", {
				params: { darshanId: slotForm.darshanId, visitDate: slotDate },
			});
			setSlots(response.data.slots || []);
			setSuccess("Time slot deactivated.");
		} catch (err) {
			setError(
				err.response?.data?.message || "Could not deactivate time slot.",
			);
		}
	}

	async function createDarshan(event) {
		event.preventDefault();
		setError("");
		setSuccess("");
		setSaving(true);

		try {
			const response = await api.post("/darshan", {
				...darshan,
				price: Number(darshan.price),
				maxTicketsPerBooking: Number(darshan.maxTicketsPerBooking),
			});

			const newDarshanId = response.data.darshan?._id;

			setDarshan((previous) => ({
				...previous,
				name: "Normal Darshan",
				description: "",
				price: "",
				maxTicketsPerBooking: 10,
			}));

			await load();

			if (newDarshanId) {
				setSlotForm((previous) => ({
					...previous,
					darshanId: newDarshanId,
				}));
			}

			setSuccess("Darshan category created successfully.");
		} catch (err) {
			setError(
				err.response?.data?.message || "Could not create darshan category.",
			);
		} finally {
			setSaving(false);
		}
	}

	async function createSlot(event) {
		event.preventDefault();
		setError("");
		setSuccess("");

		if (!slotForm.darshanId) {
			setError("Please select a darshan category.");
			return;
		}

		if (slotForm.startTime >= slotForm.endTime) {
			setError("End time must be later than start time.");
			return;
		}

		if (
			!Number.isInteger(Number(slotForm.capacity)) ||
			Number(slotForm.capacity) < 1
		) {
			setError("Enter a valid positive seat capacity.");
			return;
		}

		setSaving(true);

		try {
			await api.post("/darshan-slots", {
				...slotForm,
				visitDate: slotDate,
				capacity: Number(slotForm.capacity),
			});

			const response = await api.get("/darshan-slots", {
				params: {
					darshanId: slotForm.darshanId,
					visitDate: slotDate,
				},
			});

			setSlots(response.data.slots || []);
			setSuccess("Time slot created successfully.");
		} catch (err) {
			setError(err.response?.data?.message || "Could not create time slot.");
		} finally {
			setSaving(false);
		}
	}

	return (
		<main className="container py-5 organizer-page">
			<div className="section-heading">
				<span className="eyebrow">Manage your sacred destination</span>
				<h1>Organizer dashboard</h1>
				<p className="text-secondary">
					Create temple profiles, configure darshan categories, schedule time
					slots and monitor reservations.
				</p>
			</div>

			<Notice error={error} success={success} />

			{loading ? (
				<p>Loading organizer dashboard...</p>
			) : (
				<>
					<div className="row g-4 mt-1">
						<div className="col-lg-6">
							<div className="dashboard-panel h-100">
								<h4>Create temple profile</h4>
								<p className="text-secondary small">
									Add the essential information devotees need.
								</p>

								<form onSubmit={createTemple}>
									{[
										["name", "Temple name"],
										["description", "Description"],
										["address", "Full address"],
										["city", "City"],
										["state", "State"],
										["timings", "Operating timings"],
										["deity", "Presiding deity"],
										["website", "Official website"],
									].map(([key, label]) => (
										<div className="mb-3" key={key}>
											<label className="form-label">{label}</label>

											{key === "description" ? (
												<textarea
													className="form-control"
													rows="3"
													required
													maxLength="3000"
													value={form[key]}
													onChange={(event) =>
														setForm({
															...form,
															[key]: event.target.value,
														})
													}
												/>
											) : (
												<input
													className="form-control"
													required={!["deity", "website"].includes(key)}
													value={form[key]}
													onChange={(event) =>
														setForm({
															...form,
															[key]: event.target.value,
														})
													}
												/>
											)}
										</div>
									))}

									<div className="mb-3">
										<label className="form-label">Temple category</label>
										<select
											className="form-select"
											value={form.category}
											onChange={(event) =>
												setForm({
													...form,
													category: event.target.value,
												})
											}
										>
											{[
												"Shiva",
												"Vishnu",
												"Devi",
												"Ganesha",
												"Hanuman",
												"Other",
											].map((value) => (
												<option key={value}>{value}</option>
											))}
										</select>
									</div>

									<label className="form-label">
										Temple photos (up to 5, 3 MB each)
									</label>

									<input
										className="form-control"
										type="file"
										accept="image/jpeg,image/png,image/webp"
										multiple
										onChange={chooseImages}
									/>

									{previews.length > 0 && (
										<div className="organizer-image-preview">
											{previews.map((src, index) => (
												<div key={src}>
													<img src={src} alt={`Temple preview ${index + 1}`} />
													<button
														type="button"
														aria-label="Remove image"
														onClick={() =>
															setImages((current) =>
																current.filter(
																	(_, imageIndex) => imageIndex !== index,
																),
															)
														}
													>
														×
													</button>
												</div>
											))}
										</div>
									)}

									<button className="btn btn-gold mt-3" disabled={saving}>
										{saving ? "Creating..." : "Create temple profile"}
									</button>
								</form>
							</div>
						</div>

						<div className="col-lg-6">
							<div className="dashboard-panel h-100">
								<h4>Configure darshan category</h4>
								<p className="text-secondary small">
									Set ticket pricing and booking limits.
								</p>

								<form onSubmit={createDarshan}>
									<label className="form-label">Temple</label>
									<select
										className="form-select mb-3"
										required
										value={darshan.temple}
										onChange={(event) =>
											setDarshan({
												...darshan,
												temple: event.target.value,
											})
										}
									>
										<option value="">Choose temple</option>
										{temples.map((temple) => (
											<option value={temple._id} key={temple._id}>
												{temple.name}
											</option>
										))}
									</select>

									<label className="form-label">Category</label>
									<select
										className="form-select mb-3"
										value={darshan.name}
										onChange={(event) =>
											setDarshan({
												...darshan,
												name: event.target.value,
											})
										}
									>
										{[
											"Normal Darshan",
											"VIP Darshan",
											"Special Darshan",
											"Other",
										].map((name) => (
											<option key={name}>{name}</option>
										))}
									</select>

									<label className="form-label">Description</label>
									<input
										className="form-control mb-3"
										value={darshan.description}
										onChange={(event) =>
											setDarshan({
												...darshan,
												description: event.target.value,
											})
										}
									/>

									<label className="form-label">Price per ticket (₹)</label>
									<input
										className="form-control mb-3"
										type="number"
										min="0"
										step="0.01"
										required
										value={darshan.price}
										onChange={(event) =>
											setDarshan({
												...darshan,
												price: event.target.value,
											})
										}
									/>

									<label className="form-label">
										Maximum tickets per booking
									</label>
									<input
										className="form-control mb-3"
										type="number"
										min="1"
										max="100"
										required
										value={darshan.maxTicketsPerBooking}
										onChange={(event) =>
											setDarshan({
												...darshan,
												maxTicketsPerBooking: event.target.value,
											})
										}
									/>

									<button
										className="btn btn-gold"
										disabled={saving || !temples.length}
									>
										Add category
									</button>
								</form>
							</div>
						</div>
					</div>

					<section className="dashboard-panel mt-4">
						<h4>Manage darshan categories</h4>
						<div className="table-responsive">
							<table className="table align-middle mb-0">
								<thead>
									<tr>
										<th>Temple</th>
										<th>Category</th>
										<th>Price</th>
										<th>Actions</th>
									</tr>
								</thead>
								<tbody>
									{darshans.map((item) => (
										<tr key={item._id}>
											<td>{item.temple?.name || "—"}</td>
											<td>{item.name}</td>
											<td>₹{Number(item.price).toFixed(2)}</td>
											<td className="d-flex gap-2">
												<button
													type="button"
													className="btn btn-sm btn-outline-dark"
													onClick={() => editDarshan(item)}
												>
													Edit price
												</button>
												<button
													type="button"
													className="btn btn-sm btn-outline-danger"
													onClick={() => disableDarshan(item)}
												>
													Deactivate
												</button>
											</td>
										</tr>
									))}
								</tbody>
							</table>
							{!darshans.length && (
								<p className="text-secondary mb-0 p-3">
									No darshan categories configured yet.
								</p>
							)}
						</div>
					</section>

					<section className="dashboard-panel mt-4">
						<h4>Create darshan time slots</h4>
						<p className="text-secondary small">
							Devotees can only book dates and times for which you have created
							an active slot.
						</p>

						<form onSubmit={createSlot}>
							<div className="row g-3">
								<div className="col-md-6">
									<label className="form-label">Darshan category</label>
									<select
										className="form-select"
										required
										value={slotForm.darshanId}
										onChange={(event) =>
											setSlotForm({
												...slotForm,
												darshanId: event.target.value,
											})
										}
									>
										<option value="">Choose darshan category</option>
										{darshans.map((item) => (
											<option key={item._id} value={item._id}>
												{item.temple?.name} — {item.name}
											</option>
										))}
									</select>
								</div>

								<div className="col-md-6">
									<label className="form-label">Slot date</label>
									<input
										className="form-control"
										type="date"
										min={getLocalDate()}
										required
										value={slotDate}
										onChange={(event) => setSlotDate(event.target.value)}
									/>
								</div>

								<div className="col-md-4">
									<label className="form-label">Start time</label>
									<input
										className="form-control"
										type="time"
										required
										value={slotForm.startTime}
										onChange={(event) =>
											setSlotForm({
												...slotForm,
												startTime: event.target.value,
											})
										}
									/>
								</div>

								<div className="col-md-4">
									<label className="form-label">End time</label>
									<input
										className="form-control"
										type="time"
										required
										value={slotForm.endTime}
										onChange={(event) =>
											setSlotForm({
												...slotForm,
												endTime: event.target.value,
											})
										}
									/>
								</div>

								<div className="col-md-4">
									<label className="form-label">Seat capacity</label>
									<input
										className="form-control"
										type="number"
										min="1"
										step="1"
										required
										value={slotForm.capacity}
										onChange={(event) =>
											setSlotForm({
												...slotForm,
												capacity: event.target.value,
											})
										}
									/>
								</div>
							</div>

							<button
								className="btn btn-gold mt-3"
								disabled={saving || !darshans.length}
							>
								{saving ? "Saving..." : "Create time slot"}
							</button>
						</form>

						<hr className="my-4" />

						<h5>Slots for selected date</h5>

						{loadingSlots ? (
							<p>Loading slots...</p>
						) : slots.length ? (
							<div className="table-responsive">
								<table className="table align-middle">
									<thead>
										<tr>
											<th>Time</th>
											<th>Capacity</th>
											<th>Booked</th>
											<th>Available</th>
											<th>Action</th>
										</tr>
									</thead>
									<tbody>
										{slots.map((slot) => (
											<tr key={slot._id}>
												<td>
													{slot.startTime} - {slot.endTime}
												</td>
												<td>{slot.capacity}</td>
												<td>{slot.bookedCount}</td>
												<td>{slot.availableCount}</td>
												<td>
													<button
														type="button"
														className="btn btn-sm btn-outline-danger"
														onClick={() => deleteSlot(slot)}
													>
														Deactivate
													</button>
												</td>
											</tr>
										))}
									</tbody>
								</table>
							</div>
						) : (
							<p className="text-secondary mb-0">
								No time slots created for this category and date.
							</p>
						)}
					</section>

					<section className="mt-5">
						<span className="eyebrow">Your listings</span>
						<h3>Your temples ({temples.length})</h3>

						<div className="row g-3">
							{temples.map((temple) => (
								<div className="col-md-6 col-lg-4" key={temple._id}>
									<div className="feature-card h-100">
										<h5>{temple.name}</h5>
										<p className="text-secondary mb-2">
											{temple.city}, {temple.state}
										</p>
										<div className="organizer-your-listing">
											<span className="small text-success">
												● Active listing
											</span>
											<button
												type="button"
												className="btn btn-sm btn-outline-dark edit-temple-btn"
												onClick={() => openEditTemple(temple)}
											>
												Edit temple
											</button>
										</div>
									</div>
								</div>
							))}
						</div>

						{!temples.length && (
							<p className="text-secondary">
								No temple profiles yet. Create your first listing above.
							</p>
						)}
					</section>

					<section className="mt-5">
						<span className="eyebrow">Reservation activity</span>
						<h3>Temple bookings ({bookings.length})</h3>

						<div className="table-responsive dashboard-panel">
							<table className="table align-middle mb-0">
								<thead>
									<tr>
										<th>Reference</th>
										<th>Devotee</th>
										<th>Temple</th>
										<th>Date</th>
										<th>Time</th>
										<th>Tickets</th>
										<th>Amount</th>
										<th>Status</th>
									</tr>
								</thead>
								<tbody>
									{bookings.map((booking) => (
										<tr key={booking._id}>
											<td>{booking.bookingReference}</td>
											<td>{booking.devoteeName}</td>
											<td>{booking.temple?.name || "—"}</td>
											<td>
												{new Date(booking.visitDate).toLocaleDateString(
													"en-IN",
													{
														timeZone: "Asia/Kolkata",
													},
												)}
											</td>
											<td>
												{booking.slot
													? `${booking.slot.startTime} - ${booking.slot.endTime}`
													: "—"}
											</td>
											<td>{booking.quantity}</td>
											<td>₹{Number(booking.totalAmount).toFixed(2)}</td>
											<td>{booking.status}</td>
										</tr>
									))}
								</tbody>
							</table>

							{!bookings.length && (
								<p className="text-secondary mb-0 p-3">
									No reservations received yet.
								</p>
							)}
						</div>
					</section>
				</>
			)}
			{editingTemple && (
				<div
					className="modal d-block"
					role="dialog"
					aria-modal="true"
					aria-labelledby="edit-temple-title"
					onMouseDown={(event) => {
						if (event.target === event.currentTarget) closeEditTemple();
					}}
					style={{
						position: "fixed",
						inset: 0,
						zIndex: 1060,
						background: "rgba(20, 16, 12, 0.62)",
						overflowY: "auto",
						padding: "32px 14px",
					}}
				>
					<div
						className="modal-dialog modal-lg modal-dialog-centered"
						style={{ maxWidth: "760px" }}
					>
						<div
							className="modal-content"
							style={{
								border: 0,
								borderRadius: "18px",
								boxShadow: "0 24px 80px rgba(0,0,0,.24)",
							}}
						>
							<div className="modal-header px-4 py-3">
								<div>
									<span className="eyebrow">Temple management</span>
									<h4 className="modal-title mb-0" id="edit-temple-title">
										Edit temple details
									</h4>
								</div>
								<button
									type="button"
									className="btn-close"
									aria-label="Close"
									onClick={closeEditTemple}
									disabled={editSaving}
								/>
							</div>

							<form onSubmit={saveTempleChanges}>
								<div className="modal-body p-4">
									<div className="row g-3">
										{[
											["name", "Temple name"],
											["address", "Full address"],
											["city", "City"],
											["state", "State"],
											["timings", "Operational timings"],
											["deity", "Presiding deity"],
											["website", "Official website"],
										].map(([key, label]) => (
											<div className="col-md-6" key={key}>
												<label className="form-label">{label}</label>
												<input
													className="form-control"
													required={!["deity", "website"].includes(key)}
													type={key === "website" ? "url" : "text"}
													value={editForm[key]}
													onChange={(event) =>
														setEditForm((current) => ({
															...current,
															[key]: event.target.value,
														}))
													}
												/>
											</div>
										))}
										<div className="col-12">
											<label className="form-label">Description</label>
											<textarea
												className="form-control"
												rows="4"
												maxLength="3000"
												required
												value={editForm.description}
												onChange={(event) =>
													setEditForm((current) => ({
														...current,
														description: event.target.value,
													}))
												}
											/>
										</div>
										<div className="col-md-6">
											<label className="form-label">Temple category</label>
											<select
												className="form-select"
												value={editForm.category}
												onChange={(event) =>
													setEditForm((current) => ({
														...current,
														category: event.target.value,
													}))
												}
											>
												{[
													"Shiva",
													"Vishnu",
													"Devi",
													"Ganesha",
													"Hanuman",
													"Other",
												].map((value) => (
													<option key={value} value={value}>
														{value}
													</option>
												))}
											</select>
										</div>
										<div className="col-md-6">
											<label className="form-label">Add temple images</label>

											<input
												className="form-control"
												type="file"
												accept="image/jpeg,image/png,image/webp"
												multiple
												onChange={(event) => {
													const files = Array.from(event.target.files || []);

													if (
														files.length > 5 ||
														files.some(
															(file) =>
																![
																	"image/jpeg",
																	"image/png",
																	"image/webp",
																].includes(file.type) ||
																file.size > 3 * 1024 * 1024,
														)
													) {
														setError(
															"Choose up to 5 JPG, PNG or WEBP images, each no larger than 3 MB.",
														);
														event.target.value = "";
														return;
													}

													setError("");
													setEditImages(files);
												}}
											/>

											{editPreviews.length > 0 && (
												<div className="col-12 mt-3">
													<label className="form-label">
														Selected images — {editPreviews.length}/5
													</label>

													<div className="organizer-image-preview">
														{editPreviews.map((src, index) => (
															<div className="organizer-preview-item" key={src}>
																<img
																	src={src}
																	alt={`New temple image ${index + 1}`}
																/>

																<button
																	type="button"
																	className="organizer-remove-image"
																	aria-label={`Remove image ${index + 1}`}
																	onClick={() => {
																		setEditImages((current) =>
																			current.filter((_, i) => i !== index),
																		);
																	}}
																>
																	×
																</button>
															</div>
														))}
													</div>
												</div>
											)}
										</div>

										{editingTemple.images?.length > 0 && (
											<div className="col-12 mt-3">
												<label className="form-label">
													Current temple images
												</label>

												<div className="organizer-image-preview">
													{editingTemple.images.map((image, index) => (
														<div
															className="organizer-preview-item"
															key={`${image}-${index}`}
														>
															<img
																src={getImageUrl(image)}
																alt={`Temple image ${index + 1}`}
																onError={(event) => {
																	event.currentTarget.style.opacity = "0.25";
																}}
															/>

															<span className="organizer-image-number">
																{index + 1}
															</span>
														</div>
													))}
												</div>

												<p className="text-muted small">
													Upload new images to add them to the existing temple
													gallery.
												</p>
											</div>
										)}

										{editPreviews.length > 0 && (
											<div className="col-12">
												<label className="form-label">New image previews</label>
												<div className="d-flex flex-wrap gap-2">
													{editPreviews.map((src) => (
														<img
															key={src}
															src={src}
															alt="New temple preview"
															style={{
																width: "76px",
																height: "64px",
																objectFit: "cover",
																borderRadius: "8px",
															}}
														/>
													))}
												</div>
											</div>
										)}
									</div>
								</div>
								<div className="modal-footer px-4 py-3">
									<button
										type="button"
										className="btn btn-outline-secondary"
										onClick={closeEditTemple}
										disabled={editSaving}
									>
										Cancel
									</button>
									<button
										type="submit"
										className="btn btn-gold"
										disabled={editSaving}
									>
										{editSaving ? "Saving changes..." : "Save changes"}
									</button>
								</div>
							</form>
						</div>
					</div>
				</div>
			)}
		</main>
	);
}
