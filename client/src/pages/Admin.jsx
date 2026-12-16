import { useEffect, useState } from "react";
import { Eye, EyeOff, X } from "lucide-react";
import api from "../services/api";
import Notice from "../components/Notice";
import { useAuth } from "../context/AuthContext";

const emptyOrganizer = {
	name: "",
	email: "",
	phone: "",
	password: "",
	templeId: "",
};

const emptyPasswordForm = {
	currentPassword: "",
	newPassword: "",
};

export default function Admin() {
	const { user } = useAuth();
	const [stats, setStats] = useState(null);
	const [users, setUsers] = useState([]);
	const [organizerAccounts, setOrganizerAccounts] = useState([]);
	const [bookings, setBookings] = useState([]);
	const [temples, setTemples] = useState([]);
	const [assignOrganizerOpen, setAssignOrganizerOpen] = useState(false);
	const [passwordFormOpen, setPasswordFormOpen] = useState(false);
	const [filter, setFilter] = useState("");
	const [error, setError] = useState("");
	const [success, setSuccess] = useState("");
	const [loading, setLoading] = useState(true);
	const [organizerModal, setOrganizerModal] = useState(false);
	const [organizerForm, setOrganizerForm] = useState(emptyOrganizer);
	const [creatingOrganizer, setCreatingOrganizer] = useState(false);
	const [showOrganizerPassword, setShowOrganizerPassword] = useState(false);
	const [passwordForm, setPasswordForm] = useState(emptyPasswordForm);
	const [showAdminPassword, setShowAdminPassword] = useState(false);
	const [showCurrentAdminPassword, setShowCurrentAdminPassword] =
		useState(false);
	const [savingPassword, setSavingPassword] = useState(false);

	async function load() {
		setLoading(true);
		setError("");
		try {
			const [statsRes, usersRes, organizersRes, bookingsRes, templesRes] =
				await Promise.all([
					api.get("/admin/dashboard"),
					api.get("/admin/users", { params: filter ? { role: filter } : {} }),
					api.get("/admin/users", { params: { role: "organizer" } }),
					api.get("/admin/bookings"),
					api.get("/admin/temples"),
				]);
			setStats(statsRes.data.stats);
			setUsers(usersRes.data.users || []);
			setOrganizerAccounts(organizersRes.data.users || []);
			setBookings(bookingsRes.data.bookings || []);
			setTemples(templesRes.data.temples || []);
		} catch (err) {
			setError(err.response?.data?.message || "Unable to load admin data.");
		} finally {
			setLoading(false);
		}
	}

	useEffect(() => {
		load();
	}, [filter]);

	useEffect(() => {
		if (!organizerModal) return undefined;
		const previousOverflow = document.body.style.overflow;
		document.body.style.overflow = "hidden";
		return () => {
			document.body.style.overflow = previousOverflow;
		};
	}, [organizerModal]);

	async function createOrganizer(event) {
		event.preventDefault();
		setError("");
		setSuccess("");
		setCreatingOrganizer(true);
		try {
			const response = await api.post("/admin/organizers", organizerForm);
			setSuccess(response.data.message || "Organizer account created.");
			setOrganizerForm(emptyOrganizer);
			setOrganizerModal(false);
			await load();
		} catch (err) {
			setError(
				err.response?.data?.message || "Could not create organizer account.",
			);
		} finally {
			setCreatingOrganizer(false);
		}
	}

	async function deleteOrganizer(organizer) {
		const confirmed = window.confirm(
			`Deactivate organizer account for ${organizer.name}? Their temple listings will remain available and become Admin-managed.`,
		);
		if (!confirmed) return;
		setError("");
		setSuccess("");
		try {
			const response = await api.delete(`/admin/organizers/${organizer._id}`);
			setSuccess(response.data.message);
			await load();
		} catch (err) {
			setError(
				err.response?.data?.message || "Could not delete organizer account.",
			);
		}
	}

	async function assignTemple(templeId, organizerId) {
		if (!organizerId) return;
		setError("");
		setSuccess("");
		setAssignOrganizerOpen(false);
		try {
			const response = await api.patch(`/admin/temples/${templeId}/organizer`, {
				organizerId,
			});
			setSuccess(response.data.message);
			await load();
		} catch (err) {
			setError(err.response?.data?.message || "Could not assign temple.");
		}
	}

	async function editUser(item) {
		const name = window.prompt("User name", item.name);
		if (name === null) return;
		const email = window.prompt("Email address", item.email);
		if (email === null) return;
		const phone = window.prompt("Phone number", item.phone || "");
		if (phone === null) return;
		try {
			await api.patch(`/admin/users/${item._id}`, { name, email, phone });
			setSuccess("User details updated.");
			await load();
		} catch (err) {
			setError(err.response?.data?.message || "Could not update user details.");
		}
	}

	async function toggleUser(item) {
		try {
			await api.patch(`/admin/users/${item._id}/status`, {
				isActive: !item.isActive,
			});
			setSuccess(
				`Account ${item.isActive ? "disabled" : "enabled"} successfully.`,
			);
			await load();
		} catch (err) {
			setError(
				err.response?.data?.message || "Could not update account status.",
			);
		}
	}

	function handleTogglePasswordForm() {
		setError("");
		setPasswordFormOpen((prev) => {
			if (prev) {
				setPasswordForm(emptyPasswordForm);
				setShowCurrentAdminPassword(false);
				setShowAdminPassword(false);
			}
			return !prev;
		});
	}

	async function updatePassword(event) {
		event.preventDefault();
		setError("");
		setSuccess("");
		setSavingPassword(true);
		try {
			const response = await api.patch("/admin/password", passwordForm);
			setSuccess(response.data.message);
			setPasswordForm(emptyPasswordForm);
			setShowCurrentAdminPassword(false);
			setShowAdminPassword(false);
			setPasswordFormOpen(false);
		} catch (err) {
			setError(err.response?.data?.message || "Could not update password.");
		} finally {
			setSavingPassword(false);
		}
	}

	const organizers = organizerAccounts;
	const activeOrganizers = organizers.filter((item) => item.isActive);

	return (
		<main className="container py-5">
			<div className="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-4">
				<div>
					<span className="eyebrow">Platform control</span>
					<h1 className="mb-1">Administrator dashboard</h1>
					<p className="text-secondary mb-0">
						Signed in as {user?.name} · {user?.email}
					</p>
				</div>
			</div>
			<Notice error={error} success={success} />
			{loading && <p>Loading dashboard…</p>}

			{stats && (
				<div className="row g-3 mt-2">
					{Object.entries(stats).map(([key, value]) => (
						<div className="col-6 col-lg" key={key}>
							<div className="stat-card">
								<div className="text-secondary small text-capitalize">
									{key.replace(/([A-Z])/g, " $1")}
								</div>
								<div className="fs-3 fw-bold">
									{key === "recordedBookingValue"
										? `₹${Number(value).toFixed(2)}`
										: value}
								</div>
							</div>
						</div>
					))}
				</div>
			)}

			<section className="dashboard-panel mt-4">
				<div className="d-flex justify-content-between align-items-center flex-wrap gap-2">
					<div>
						<h3 className="mb-1">Organizer accounts ({organizers.length})</h3>
						<p className="text-secondary mb-0">
							Only Admin can create Organizer login credentials.
						</p>
					</div>
					<button
						type="button"
						className="btn btn-gold"
						onClick={() => setOrganizerModal(true)}
					>
						+ Create Organizer
					</button>
				</div>
				<div className="table-responsive mt-3">
					<table className="table align-middle mb-0">
						<thead>
							<tr>
								<th>Name</th>
								<th>Email</th>
								<th>Phone</th>
								<th>Status</th>
								<th>Action</th>
							</tr>
						</thead>
						<tbody>
							{organizers.map((item) => (
								<tr key={item._id}>
									<td>{item.name}</td>
									<td>{item.email}</td>
									<td>{item.phone || "—"}</td>
									<td>
										<span
											className={`badge ${item.isActive ? "text-bg-success" : "text-bg-secondary"}`}
										>
											{item.isActive ? "Active" : "Deactivated"}
										</span>
									</td>
									<td>
										{item.isActive && (
											<button
												type="button"
												className="btn btn-sm btn-outline-danger"
												onClick={() => deleteOrganizer(item)}
											>
												Delete
											</button>
										)}
									</td>
								</tr>
							))}
						</tbody>
					</table>
					{!organizers.length && (
						<p className="text-secondary p-3 mb-0">
							No Organizer accounts have been created.
						</p>
					)}
				</div>
			</section>

			<section className="dashboard-panel mt-4">
				<div className="d-flex justify-content-between align-items-start flex-wrap gap-2">
					<div>
						<h3 className="mb-1">Temple ownership</h3>
						<p className="text-secondary mb-0">
							Assign existing temple listings to an active Organizer. Admin
							retains access to every temple.
						</p>
					</div>
					<button
						type="button"
						className={
							assignOrganizerOpen ? "btn btn-outline-secondary" : "btn btn-gold"
						}
						aria-expanded={assignOrganizerOpen}
						onClick={() => setAssignOrganizerOpen((prev) => !prev)}
					>
						{assignOrganizerOpen ? "Cancel" : "Assign Organizer"}
					</button>
				</div>

				{assignOrganizerOpen && (
					<div className="table-responsive mt-3">
						<table className="table align-middle mb-0">
							<thead>
								<tr>
									<th>Temple</th>
									<th>Location</th>
									<th>Current manager</th>
									<th>Assign Organizer</th>
								</tr>
							</thead>
							<tbody>
								{temples.map((temple) => (
									<tr key={temple._id}>
										<td>{temple.name}</td>
										<td>
											{temple.city}, {temple.state}
										</td>
										<td>{temple.organizer?.name || "Admin"}</td>
										<td>
											<select
												className="form-select form-select-sm"
												value={temple.organizer?._id || ""}
												onChange={(event) =>
													assignTemple(temple._id, event.target.value)
												}
											>
												<option value="">Select Organizer</option>
												{activeOrganizers.map((organizer) => (
													<option key={organizer._id} value={organizer._id}>
														{organizer.name} ({organizer.email})
													</option>
												))}
											</select>
										</td>
									</tr>
								))}
							</tbody>
						</table>
						{!temples.length && (
							<p className="text-secondary p-3 mb-0">
								No active temple listings.
							</p>
						)}
					</div>
				)}
			</section>

			<section className="dashboard-panel mt-4">
				<div className="d-flex justify-content-between align-items-center flex-wrap gap-2 mb-3">
					<h3 className="mb-0">Registered users ({users.length})</h3>
					<select
						className="form-select w-auto"
						value={filter}
						onChange={(event) => setFilter(event.target.value)}
					>
						<option value="">All roles</option>
						<option value="devotee">Devotees</option>
						<option value="organizer">Organizers</option>
						<option value="admin">Administrators</option>
					</select>
				</div>
				<div className="table-responsive">
					<table className="table align-middle mb-0">
						<thead>
							<tr>
								<th>Name</th>
								<th>Email</th>
								<th>Phone</th>
								<th>Role</th>
								<th>Status</th>
								<th>Actions</th>
							</tr>
						</thead>
						<tbody>
							{users.map((item) => (
								<tr key={item._id}>
									<td>{item.name}</td>
									<td>{item.email}</td>
									<td>{item.phone || "—"}</td>
									<td className="text-capitalize">{item.role}</td>
									<td>{item.isActive ? "Active" : "Disabled"}</td>
									<td className="d-flex gap-2">
										<button
											type="button"
											className="btn btn-sm btn-outline-dark"
											onClick={() => editUser(item)}
										>
											Edit
										</button>
										{item.role !== "admin" && (
											<button
												type="button"
												className="btn btn-sm btn-outline-secondary"
												onClick={() => toggleUser(item)}
											>
												{item.isActive ? "Disable" : "Enable"}
											</button>
										)}
									</td>
								</tr>
							))}
						</tbody>
					</table>
				</div>
			</section>

			<section className="dashboard-panel mt-4">
				<h3>All platform bookings ({bookings.length})</h3>
				<p className="text-secondary">
					Devotee, temple, visit date, darshan time, quantity and demo payment
					amount.
				</p>
				<div className="table-responsive">
					<table className="table table-hover align-middle mb-0">
						<thead>
							<tr>
								<th>Reference</th>
								<th>Devotee</th>
								<th>Email</th>
								<th>Temple</th>
								<th>Darshan</th>
								<th>Date</th>
								<th>Time</th>
								<th>Tickets</th>
								<th>Paid amount</th>
								<th>Booking</th>
								<th>Payment</th>
							</tr>
						</thead>
						<tbody>
							{bookings.map((booking) => (
								<tr key={booking._id}>
									<td>{booking.bookingReference}</td>
									<td>{booking.devotee?.name || booking.devoteeName}</td>
									<td>{booking.devotee?.email || "—"}</td>
									<td>{booking.temple?.name || "—"}</td>
									<td>{booking.darshan?.name || "—"}</td>
									<td>
										{new Date(booking.visitDate).toLocaleDateString("en-IN", {
											timeZone: "Asia/Kolkata",
										})}
									</td>
									<td>
										{booking.slot
											? `${booking.slot.startTime} – ${booking.slot.endTime}`
											: "—"}
									</td>
									<td>{booking.quantity}</td>
									<td>₹{Number(booking.totalAmount).toFixed(2)}</td>
									<td>
										<span
											className={`badge ${booking.status === "confirmed" ? "text-bg-success" : "text-bg-secondary"}`}
										>
											{booking.status}
										</span>
									</td>
									<td>
										{booking.paymentStatus === "simulated_success"
											? "Paid"
											: booking.paymentStatus}
										<div className="small text-secondary">No real payment</div>
									</td>
								</tr>
							))}
						</tbody>
					</table>
					{!bookings.length && !loading && (
						<p className="text-secondary p-3 mb-0">
							No bookings have been received yet.
						</p>
					)}
				</div>
			</section>

			<section className="dashboard-panel mt-4">
				<div className="d-flex justify-content-between align-items-start flex-wrap gap-2">
					<div>
						<h3 className="mb-1">Admin account security</h3>
						<p className="text-secondary mb-0">
							Change the password for the current Admin account.
						</p>
					</div>
					<button
						type="button"
						className={
							passwordFormOpen ? "btn btn-outline-secondary" : "btn btn-gold"
						}
						aria-expanded={passwordFormOpen}
						onClick={handleTogglePasswordForm}
					>
						{passwordFormOpen ? "Cancel" : "Update password"}
					</button>
				</div>

				{passwordFormOpen && (
					<form className="row g-3 mt-2" onSubmit={updatePassword}>
						<div className="col-md-5">
							<label className="form-label">Current password</label>
							<div className="password-input-wrap">
								<input
									className="form-control"
									type={showCurrentAdminPassword ? "text" : "password"}
									value={passwordForm.currentPassword}
									onChange={(e) =>
										setPasswordForm({
											...passwordForm,
											currentPassword: e.target.value,
										})
									}
									required
								/>
								<button
									type="button"
									className="password-toggle"
									aria-label={
										showCurrentAdminPassword ? "Hide password" : "Show password"
									}
									onClick={() => setShowCurrentAdminPassword((value) => !value)}
								>
									{showCurrentAdminPassword ? (
										<EyeOff size={19} />
									) : (
										<Eye size={19} />
									)}
								</button>
							</div>
						</div>
						<div className="col-md-5">
							<label className="form-label">New password</label>
							<div className="password-input-wrap">
								<input
									className="form-control"
									type={showAdminPassword ? "text" : "password"}
									minLength="8"
									value={passwordForm.newPassword}
									onChange={(e) =>
										setPasswordForm({
											...passwordForm,
											newPassword: e.target.value,
										})
									}
									required
								/>
								<button
									type="button"
									className="password-toggle"
									aria-label={
										showAdminPassword ? "Hide password" : "Show password"
									}
									onClick={() => setShowAdminPassword((value) => !value)}
								>
									{showAdminPassword ? <EyeOff size={19} /> : <Eye size={19} />}
								</button>
							</div>
						</div>
						<div className="col-md-2 d-flex align-items-end">
							<button
								type="submit"
								className="btn btn-gold w-100"
								disabled={savingPassword}
							>
								{savingPassword ? "Saving…" : "Update"}
							</button>
						</div>
					</form>
				)}
			</section>

			{organizerModal && (
				<div className="organizer-modal-backdrop" role="presentation">
					<section
						className="organizer-modal"
						role="dialog"
						aria-modal="true"
						aria-labelledby="organizer-modal-title"
					>
						<button
							type="button"
							className="organizer-modal-close"
							aria-label="Close create organizer dialog"
							onClick={() => {
								setOrganizerModal(false);
								setOrganizerForm(emptyOrganizer);
							}}
						>
							<X size={22} />
						</button>
						<h2 id="organizer-modal-title">Create Organizer</h2>
						<p className="text-secondary">
							Create login credentials. Share the email and password securely
							with the Organizer.
						</p>
						<form onSubmit={createOrganizer}>
							<label className="form-label">Organizer name</label>
							<input
								className="form-control mb-3"
								value={organizerForm.name}
								onChange={(e) =>
									setOrganizerForm({ ...organizerForm, name: e.target.value })
								}
								required
								maxLength="100"
							/>
							<label className="form-label">Email address</label>
							<input
								className="form-control mb-3"
								type="email"
								value={organizerForm.email}
								onChange={(e) =>
									setOrganizerForm({ ...organizerForm, email: e.target.value })
								}
								required
							/>
							<label className="form-label">Phone (optional)</label>
							<input
								className="form-control mb-3"
								type="tel"
								value={organizerForm.phone}
								onChange={(e) =>
									setOrganizerForm({ ...organizerForm, phone: e.target.value })
								}
							/>
							<label className="form-label">Temporary password</label>
							<div className="password-input-wrap mb-3">
								<input
									className="form-control"
									type={showOrganizerPassword ? "text" : "password"}
									minLength="8"
									value={organizerForm.password}
									onChange={(e) =>
										setOrganizerForm({
											...organizerForm,
											password: e.target.value,
										})
									}
									required
								/>
								<button
									type="button"
									className="password-toggle"
									aria-label={
										showOrganizerPassword ? "Hide password" : "Show password"
									}
									onClick={() => setShowOrganizerPassword((value) => !value)}
								>
									{showOrganizerPassword ? (
										<EyeOff size={19} />
									) : (
										<Eye size={19} />
									)}
								</button>
							</div>
							<label className="form-label">
								Assign existing temple (optional)
							</label>
							<select
								className="form-select mb-4"
								value={organizerForm.templeId}
								onChange={(e) =>
									setOrganizerForm({
										...organizerForm,
										templeId: e.target.value,
									})
								}
							>
								<option value="">Organizer can create a new temple</option>
								{temples.map((temple) => (
									<option key={temple._id} value={temple._id}>
										{temple.name} — {temple.city}
									</option>
								))}
							</select>
							<button
								type="submit"
								className="btn btn-gold w-100"
								disabled={creatingOrganizer}
							>
								{creatingOrganizer
									? "Creating account…"
									: "Create Organizer account"}
							</button>
						</form>
					</section>
				</div>
			)}
		</main>
	);
}
