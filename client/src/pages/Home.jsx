import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../services/api";
import { ArrowRight, MapPin } from "lucide-react";

const API_ORIGIN = (
	import.meta.env.VITE_API_URL || "http://localhost:5000/api"
).replace(/\/api\/?$/, "");
const imageUrl = (value) =>
	!value ? "" : /^https?:\/\//i.test(value) ? value : `${API_ORIGIN}${value}`;
export default function Home() {
	const [temples, setTemples] = useState([]);
	useEffect(() => {
		api
			.get("/temples")
			.then(({ data }) => setTemples((data.temples || []).slice(0, 8)))
			.catch(() => {});
	}, []);
	return (
		<>
			<section className="hero-section home-hero-bleed">
				<div className="container py-5">
					<div className="row align-items-center min-vh-50">
						<div className="col-lg-7">
							<span className="eyebrow">
								A simpler way to plan your pilgrimage
							</span>
							<h1 className="display-3 fw-bold mt-3">
								Your journey to <span>divine moments</span> starts here.
							</h1>
							<p className="lead mt-3">
								Discover sacred destinations, compare darshan options and keep
								your reservations organized in one place.
							</p>
							<Link to="/temples" className="btn btn-gold  mt-2">
								Explore temples <span aria-hidden="true">→</span>
							</Link>
							<div className="hero-trust">
								<span>✦ Thoughtful planning</span>
								<span>✦ Easy reservations</span>
								<span>✦ One place for your bookings</span>
							</div>
						</div>
						<div className="col-lg-5 mt-5 mt-lg-0">
							<div className="hero-card">
								<div className="hero-symbol">ॐ</div>
								<h3>Plan with peace of mind</h3>
								<p>Temple information and booking records, together.</p>
								<div className="d-flex gap-2 flex-wrap">
									<span className="pill">Normal Darshan</span>
									<span className="pill">VIP Darshan</span>
								</div>
								<div className="hero-card-foot">
									<span>YOUR PILGRIMAGE, SIMPLIFIED</span>
									<span>✧</span>
								</div>
							</div>
						</div>
					</div>
				</div>
			</section>
			<section className="container py-5 home-featured">
				<div className="section-top">
					<div>
						<span className="eyebrow">Begin your journey</span>
						<h2>Places that inspire devotion</h2>
						<p>
							Explore temples and find the right darshan experience for your
							visit.
						</p>
					</div>
					<Link to="/temples" className="text-link">
						View all temples ↗
					</Link>
				</div>
				<div className="row g-4">
					{temples.map((t) => (
						<div className="col-md-3" key={t._id}>
							<div className="home-temple-card">
								{t.images?.[0] ? (
									<img
										src={imageUrl(t.images[0])}
										alt={t.name}
										loading="lazy"
									/>
								) : (
									<div className="temple-placeholder">🛕</div>
								)}
								<div>
									<h3 className="home-cards">{t.name}</h3>
									<Link
										to={`/temples/${t._id}`}
										className="home-cards-description"
									>
										Discover temple <ArrowRight size={14} />
									</Link>
								</div>
								{/* <span>
				<MapPin size={14} /> {t.city}, {t.state}
			</span> */}
							</div>
						</div>
					))}

					{!temples.length && (
						<div className="col-12">
							<div className="featured-empty">
								Temple highlights will appear here once sample temple data is
								added. <Link to="/temples">Explore temples →</Link>
							</div>
						</div>
					)}
				</div>
			</section>
			<section className="container py-4">
				<div className="row g-4">
					{[
						["01", "Explore", "Browse temple details, locations and timings."],
						["02", "Reserve", "Choose a darshan category and ticket quantity."],
						[
							"03",
							"Manage",
							"View booking history and download PDF confirmations.",
						],
					].map(([n, t, d]) => (
						<div className="col-md-4" key={t}>
							<div className="feature-card h-100">
								<div className="feature-number">{n}</div>
								<h4>{t}</h4>
								<p className="text-secondary mb-0">{d}</p>
							</div>
						</div>
					))}
				</div>
			</section>
		</>
	);
}
