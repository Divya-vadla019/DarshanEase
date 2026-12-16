import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import api from "../services/api";
import { ArrowUpRight, Funnel, MapPin, Search } from "lucide-react";

const API_ORIGIN = (
	import.meta.env.VITE_API_URL || "http://localhost:5000/api"
).replace(/\/api\/?$/, "");

const imageUrl = (value) => {
	if (!value) return "";
	if (/^https?:\/\//i.test(value)) return value;
	return `${API_ORIGIN}${value.startsWith("/") ? "" : "/"}${value}`;
};

const categories = [
	"All",
	"Shiva",
	"Vishnu",
	"Devi",
	"Ganesha",
	"Hanuman",
	"Other",
];

const getDisplayName = (name = "") =>
	name.replace(/\s*\(Demo Listing\)\s*/i, "").trim();

const getShortDescription = (description = "") => {
	const text = description.trim();

	if (text.length <= 200) return text;

	return `${text.slice(0, 200).trimEnd()}...`;
};

const getDisplayTimings = (timings = "") => {
	if (!timings || /demo|verify|sample/i.test(timings)) return "";
	return timings;
};

export default function Temples() {
	const [temples, setTemples] = useState([]);
	const [search, setSearch] = useState("");
	const [city, setCity] = useState("");
	const [category, setCategory] = useState("All");
	const [showMobileCityFilter, setShowMobileCityFilter] = useState(false);
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState("");

	// Debounced automatic search with cancellation of stale requests.
	useEffect(() => {
		const controller = new AbortController();

		const timer = setTimeout(async () => {
			setLoading(true);
			setError("");

			try {
				const { data } = await api.get("/temples", {
					params: {
						search: search.trim(),
						city: city.trim(),
					},
					signal: controller.signal,
				});

				setTemples(data.temples || []);
			} catch (err) {
				if (controller.signal.aborted || err.code === "ERR_CANCELED") {
					return;
				}

				setError(
					err.response?.data?.message ||
						"Could not load temples. Please try again.",
				);
			} finally {
				if (!controller.signal.aborted) {
					setLoading(false);
				}
			}
		}, 350);

		return () => {
			clearTimeout(timer);
			controller.abort();
		};
	}, [search, city]);

	const visibleTemples = useMemo(() => {
		if (category === "All") return temples;

		return temples.filter(
			(temple) =>
				(temple.category || "Other").toLowerCase() === category.toLowerCase(),
		);
	}, [temples, category]);

	const clearFilters = () => {
		setSearch("");
		setCity("");
		setCategory("All");
	};

	const hasActiveCityFilter = Boolean(city.trim());

	return (
		<main className="temples-page">
			<div className="container py-4 py-md-5">
				<section className="temple-heading">
					<div>
						<span className="eyebrow">Discover sacred places</span>
						<h1>Find your moment of peace.</h1>
						<p>
							Explore India's sacred destinations and plan your next darshan
							with confidence.
						</p>
					</div>

					{/* <div className="temple-count">
						<strong>{temples.length}</strong>
						<span>Temples to explore</span>
					</div> */}
				</section>

				{/* Automatic search and location filters */}
				<section className="temple-search" aria-label="Temple search">
					<div className="search-bar-row">
						<div className="search-field search-input-field">
							<span aria-hidden="true">
								<Search size={14} />
							</span>

							<input
								type="search"
								aria-label="Search temples"
								placeholder="Search temple, deity or description"
								value={search}
								onChange={(event) => setSearch(event.target.value)}
							/>

							{search && (
								<button
									type="button"
									className="search-clear"
									aria-label="Clear temple search"
									onClick={() => setSearch("")}
								>
									×
								</button>
							)}
						</div>

						<button
							type="button"
							className={`mobile-filter-btn d-md-none ${
								showMobileCityFilter || hasActiveCityFilter ? "active" : ""
							}`}
							aria-expanded={showMobileCityFilter}
							aria-label="Toggle city, state or location filter"
							onClick={() => setShowMobileCityFilter((prev) => !prev)}
						>
							<Funnel size={12} />
							{hasActiveCityFilter && <span className="filter-dot" />}
						</button>
					</div>

					<div
						className={`search-field city-field ${
							showMobileCityFilter ? "mobile-city-open" : ""
						}`}
					>
						<span aria-hidden="true">
							<MapPin size={14} />
						</span>

						<input
							type="search"
							aria-label="Filter by city, state or location"
							placeholder="City, state or location"
							value={city}
							onChange={(event) => setCity(event.target.value)}
						/>

						{city && (
							<button
								type="button"
								className="search-clear"
								aria-label="Clear location filter"
								onClick={() => setCity("")}
							>
								×
							</button>
						)}
					</div>
				</section>

				{/* Deity category filters */}
				<div className="category-row" aria-label="Filter by deity category">
					{categories.map((item) => (
						<button
							key={item}
							type="button"
							className={`category-chip ${category === item ? "active" : ""}`}
							aria-pressed={category === item}
							onClick={() => setCategory(item)}
						>
							{item === "All" ? "✦" : "ॐ"} {item}
						</button>
					))}
				</div>

				{error && <div className="alert alert-danger">{error}</div>}

				{loading ? (
					<div className="temple-loading">Finding sacred places…</div>
				) : (
					<>
						<div className="results-line">
							<span>
								{visibleTemples.length}{" "}
								{visibleTemples.length === 1 ? "temple" : "temples"} found
							</span>
							<span>Explore sacred destinations</span>
						</div>

						<div className="row g-3 g-lg-4">
							{visibleTemples.map((temple, index) => {
								const displayName = getDisplayName(temple.name);
								const timings = getDisplayTimings(temple.timings);

								return (
									<div className="col-md-6 col-lg-3" key={temple._id}>
										<article
											className="temple-card temple-card-modern h-100"
											style={{ "--card-order": index }}
										>
											<Link
												to={`/temples/${temple._id}`}
												className="temple-image-wrap"
												aria-label={`View ${displayName}`}
											>
												{temple.images?.[0] ? (
													<img
														loading="lazy"
														src={imageUrl(temple.images[0])}
														alt={displayName}
														onError={(event) => {
															event.currentTarget.style.display = "none";
															const placeholder =
																event.currentTarget.nextElementSibling;
															if (placeholder) {
																placeholder.style.display = "grid";
															}
														}}
													/>
												) : null}

												<div
													className="temple-placeholder"
													style={{
														display: temple.images?.[0] ? "none" : "grid",
													}}
												>
													🛕
												</div>

												<span className="image-view">Explore temple ↗</span>
											</Link>

											<div className="temple-card-content">
												<div className="temple-meta">
													<span>{temple.category || "Other"}</span>
													<p className="temple-location">
														<span aria-hidden="true">
															<MapPin size={14} />
														</span>
														{temple.city}
														{temple.state ? `, ${temple.state}` : ""}
													</p>
												</div>

												<h3 title={displayName}>{displayName}</h3>

												<p
													className="temple-description"
													title={temple.description || ""}
												>
													{getShortDescription(temple.description || "")}
												</p>

												{timings && (
													<div className="temple-card-bottom">
														<span className="timing-label">◷ {timings}</span>

														<Link
															to={`/temples/${temple._id}`}
															className="temple-arrow"
															aria-label={`View details for ${displayName}`}
														>
															↗
														</Link>
													</div>
												)}

												{!timings && (
													<div className="temple-card-bottom temple-card-bottom-minimal">
														<span className="timing-label">
															View temple details
														</span>

														<Link
															to={`/temples/${temple._id}`}
															className="temple-arrow"
															aria-label={`View details for ${displayName}`}
														>
															view <ArrowUpRight size={14} />
														</Link>
													</div>
												)}
											</div>
										</article>
									</div>
								);
							})}
						</div>

						{!visibleTemples.length && (
							<div className="empty-state temple-empty">
								<div>🛕</div>
								<h3>No temples found</h3>
								<p>Try another temple name, city, state or category.</p>

								<button
									type="button"
									className="btn btn-outline-dark"
									onClick={clearFilters}
								>
									Clear all filters
								</button>
							</div>
						)}
					</>
				)}
			</div>
		</main>
	);
}
