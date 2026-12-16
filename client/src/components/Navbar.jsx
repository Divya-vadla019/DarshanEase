import { useEffect, useRef, useState } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { LogOut, User } from "lucide-react";
import { useAuth } from "../context/AuthContext";

const SCROLL_THRESHOLD = 10;

export default function Navbar() {
	const { user, logout } = useAuth();
	const location = useLocation();

	const [isVisible, setIsVisible] = useState(true);
	const [userMenuOpen, setUserMenuOpen] = useState(false);
	const [confirmLogoutOpen, setConfirmLogoutOpen] = useState(false);

	const navRef = useRef(null);
	const spacerRef = useRef(null);
	const userMenuRef = useRef(null);
	const hoverCloseTimer = useRef(null);
	const lastScrollY = useRef(0);
	const accumulatedDelta = useRef(0);
	const ticking = useRef(false);
	const isVisibleRef = useRef(true);

	const updateVisibility = (nextVisible) => {
		if (isVisibleRef.current !== nextVisible) {
			isVisibleRef.current = nextVisible;
			setIsVisible(nextVisible);
		}
	};

	const clearHoverTimer = () => {
		if (hoverCloseTimer.current) {
			clearTimeout(hoverCloseTimer.current);
			hoverCloseTimer.current = null;
		}
	};

	const closeAllMenus = () => {
		clearHoverTimer();
		setUserMenuOpen(false);
		setConfirmLogoutOpen(false);
	};

	// Keep spacer height and CSS variable matched to fixed navbar height
	useEffect(() => {
		const navEl = navRef.current;
		const spacerEl = spacerRef.current;
		if (!navEl || !spacerEl) return;

		const syncSpacerHeight = () => {
			const height = navEl.offsetHeight;
			spacerEl.style.height = `${height}px`;
			document.documentElement.style.setProperty(
				"--app-nav-spacer-h",
				`${height}px`,
			);
		};

		syncSpacerHeight();

		if (typeof ResizeObserver !== "undefined") {
			const observer = new ResizeObserver(syncSpacerHeight);
			observer.observe(navEl);
			return () => observer.disconnect();
		}

		window.addEventListener("resize", syncSpacerHeight, { passive: true });
		return () => window.removeEventListener("resize", syncSpacerHeight);
	}, []);

	// Reset menus and keep navbar visible on route change
	useEffect(() => {
		closeAllMenus();
		lastScrollY.current = Math.max(
			window.scrollY || window.pageYOffset || 0,
			0,
		);
		accumulatedDelta.current = 0;
		updateVisibility(true);
	}, [location.pathname, location.search, location.hash]);

	// Close dropdown on outside click or Escape (but keep centered logout modal locked to No / yes, Logout / Escape)
	useEffect(() => {
		if (!userMenuOpen && !confirmLogoutOpen) return;

		const handleOutsideClick = (event) => {
			if (confirmLogoutOpen) return;
			if (userMenuRef.current && !userMenuRef.current.contains(event.target)) {
				setUserMenuOpen(false);
			}
		};

		const handleKeyDown = (event) => {
			if (event.key === "Escape") {
				if (confirmLogoutOpen) {
					setConfirmLogoutOpen(false);
				} else {
					setUserMenuOpen(false);
				}
			}
		};

		document.addEventListener("mousedown", handleOutsideClick);
		document.addEventListener("touchstart", handleOutsideClick, {
			passive: true,
		});
		document.addEventListener("keydown", handleKeyDown);

		return () => {
			document.removeEventListener("mousedown", handleOutsideClick);
			document.removeEventListener("touchstart", handleOutsideClick);
			document.removeEventListener("keydown", handleKeyDown);
		};
	}, [userMenuOpen, confirmLogoutOpen]);

	useEffect(() => () => clearHoverTimer(), []);

	// Scroll direction listener: scroll down -> hide, scroll up -> show
	useEffect(() => {
		lastScrollY.current = Math.max(
			window.scrollY || window.pageYOffset || 0,
			0,
		);

		const handleScroll = () => {
			if (ticking.current) return;

			ticking.current = true;
			window.requestAnimationFrame(() => {
				const currentScrollY = Math.max(
					window.scrollY || window.pageYOffset || 0,
					0,
				);
				const navEl = navRef.current;
				const mobileMenuOpen = Boolean(
					navEl?.querySelector("#mainNav.show, #mainNav.collapsing"),
				);

				if (
					currentScrollY <= SCROLL_THRESHOLD ||
					mobileMenuOpen ||
					userMenuOpen ||
					confirmLogoutOpen
				) {
					accumulatedDelta.current = 0;
					lastScrollY.current = currentScrollY;
					updateVisibility(true);
					ticking.current = false;
					return;
				}

				const stepDelta = currentScrollY - lastScrollY.current;
				lastScrollY.current = currentScrollY;

				if (
					(stepDelta > 0 && accumulatedDelta.current < 0) ||
					(stepDelta < 0 && accumulatedDelta.current > 0)
				) {
					accumulatedDelta.current = 0;
				}

				accumulatedDelta.current += stepDelta;

				const navHeight = navEl?.offsetHeight || 56;

				if (
					accumulatedDelta.current >= SCROLL_THRESHOLD &&
					currentScrollY > navHeight
				) {
					updateVisibility(false);
					accumulatedDelta.current = 0;
				} else if (accumulatedDelta.current <= -SCROLL_THRESHOLD) {
					updateVisibility(true);
					accumulatedDelta.current = 0;
				}

				ticking.current = false;
			});
		};

		window.addEventListener("scroll", handleScroll, { passive: true });
		return () => window.removeEventListener("scroll", handleScroll);
	}, [userMenuOpen, confirmLogoutOpen]);

	const handleNavInteraction = () => {
		accumulatedDelta.current = 0;
		updateVisibility(true);
	};

	const handleUserMouseEnter = () => {
		if (
			!confirmLogoutOpen &&
			window.matchMedia("(hover: hover) and (pointer: fine)").matches
		) {
			clearHoverTimer();
			setUserMenuOpen(true);
		}
	};

	const handleUserMouseLeave = () => {
		if (
			!confirmLogoutOpen &&
			window.matchMedia("(hover: hover) and (pointer: fine)").matches
		) {
			clearHoverTimer();
			hoverCloseTimer.current = setTimeout(() => {
				setUserMenuOpen(false);
			}, 140);
		}
	};

	const handleUserClick = () => {
		clearHoverTimer();
		handleNavInteraction();
		if (confirmLogoutOpen) return;
		setUserMenuOpen((prev) => !prev);
	};

	const handleOpenLogoutConfirm = () => {
		clearHoverTimer();
		setUserMenuOpen(false);
		setConfirmLogoutOpen(true);
	};

	const handleCancelLogout = () => {
		setConfirmLogoutOpen(false);
	};

	const handleConfirmLogout = () => {
		closeAllMenus();
		logout();
	};

	return (
		<>
			<nav
				ref={navRef}
				className={`navbar navbar-expand-lg navbar-dark app-nav ${
					isVisible ? "app-nav--visible" : "app-nav--hidden"
				}`}
			>
				<div className="container">
					<Link
						className="navbar-brand fw-bold"
						to="/"
						onClick={() => {
							closeAllMenus();
							handleNavInteraction();
						}}
					>
						🛕 DarshanEase
					</Link>
					<button
						className="navbar-toggler"
						type="button"
						data-bs-toggle="collapse"
						data-bs-target="#mainNav"
						aria-controls="mainNav"
						aria-expanded="false"
						aria-label="Toggle navigation"
						onClick={handleNavInteraction}
					>
						<span className="navbar-toggler-icon" />
					</button>
					<div className="collapse navbar-collapse" id="mainNav">
						<div className="navbar-nav ms-auto align-items-lg-center gap-lg-2">
							<NavLink
								end
								className="nav-link nav-link--underline"
								to="/"
								onClick={() => {
									closeAllMenus();
									handleNavInteraction();
								}}
							>
								Home
							</NavLink>
							<NavLink
								className="nav-link nav-link--underline"
								to="/temples"
								onClick={() => {
									closeAllMenus();
									handleNavInteraction();
								}}
							>
								Explore Temples
							</NavLink>
							{user ? (
								<div
									ref={userMenuRef}
									className={`app-user-menu ${
										userMenuOpen || confirmLogoutOpen ? "is-open" : ""
									}`}
									onMouseEnter={handleUserMouseEnter}
									onMouseLeave={handleUserMouseLeave}
								>
									<button
										type="button"
										className={`app-user-trigger ${
											userMenuOpen || confirmLogoutOpen ? "active" : ""
										}`}
										aria-expanded={userMenuOpen || confirmLogoutOpen}
										aria-haspopup="menu"
										aria-label={
											user.name ? `${user.name} account menu` : "User menu"
										}
										onClick={handleUserClick}
									>
										<User size={14} />
										{user.name && (
											<span className="app-user-name">{user.name}</span>
										)}
									</button>

									{userMenuOpen && !confirmLogoutOpen && (
										<div className="app-user-dropdown" role="menu">
											{user.role === "admin" && (
												<NavLink
													role="menuitem"
													className={({ isActive }) =>
														`app-user-dropdown-item ${isActive ? "active" : ""}`
													}
													to="/admin"
													onClick={() => {
														closeAllMenus();
														handleNavInteraction();
													}}
												>
													Admin
												</NavLink>
											)}
											{user.role === "devotee" && (
												<NavLink
													role="menuitem"
													className={({ isActive }) =>
														`app-user-dropdown-item app-my-bookings-link ${
															isActive ? "active" : ""
														}`
													}
													to="/my-bookings"
													onClick={() => {
														closeAllMenus();
														handleNavInteraction();
													}}
												>
													My Bookings
												</NavLink>
											)}
											{user.role === "organizer" && (
												<NavLink
													role="menuitem"
													className="app-user-dropdown-item"
													to="/organizer"
													onClick={() => {
														closeAllMenus();
														handleNavInteraction();
													}}
												>
													Organizer
												</NavLink>
											)}
											<button
												type="button"
												role="menuitem"
												className="app-user-dropdown-item app-user-logout-btn"
												onClick={handleOpenLogoutConfirm}
											>
												Logout <LogOut size={14} aria-hidden="true" />
											</button>
										</div>
									)}
								</div>
							) : (
								<>
									<NavLink
										className="nav-link"
										to="/login"
										onClick={handleNavInteraction}
									>
										Login
									</NavLink>
									<NavLink
										className="btn btn-sm btn-light ms-lg-2"
										to="/register"
										onClick={handleNavInteraction}
									>
										Get started
									</NavLink>
								</>
							)}
						</div>
					</div>
				</div>
			</nav>
			<div ref={spacerRef} className="app-nav-spacer" aria-hidden="true" />

			{confirmLogoutOpen && (
				<div
					className="app-logout-backdrop"
					onClick={(e) => e.stopPropagation()}
				>
					<div
						className="app-logout-confirm"
						role="dialog"
						aria-modal="true"
						aria-label="Confirm logout"
						onClick={(e) => e.stopPropagation()}
					>
						<p className="app-logout-title">Are you sure !</p>
						<p className="app-logout-subtitle">
							<span>you want logout from DarshamEase</span>
							<LogOut size={14} aria-hidden="true" />
						</p>
						<div className="app-logout-actions">
							<button
								type="button"
								className="app-logout-no"
								onClick={handleCancelLogout}
							>
								No
							</button>
							<button
								type="button"
								className="app-logout-yes"
								onClick={handleConfirmLogout}
							>
								yes, Logout
							</button>
						</div>
					</div>
				</div>
			)}
		</>
	);
}
