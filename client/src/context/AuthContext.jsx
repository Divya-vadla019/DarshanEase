import React, { createContext, useContext, useEffect, useState } from "react";
import api from "../services/api";

const AuthContext = createContext(null);
export function AuthProvider({ children }) {
	const [user, setUser] = useState(null);
	const [loading, setLoading] = useState(true);
	useEffect(() => {
		const token = localStorage.getItem("darshanease_token");

		if (!token) {
			setLoading(false);
			return;
		}

		api
			.get("/auth/me")
			.then((r) => {
				setUser(r.data.user);
			})
			.catch((error) => {
				console.error(
					"Authentication restoration failed:",
					error.response?.status,
					error.response?.data,
				);

				localStorage.removeItem("darshanease_token");
				setUser(null);
			})
			.finally(() => {
				setLoading(false);
			});
	}, []);
	const acceptAuth = (data) => {
		localStorage.setItem("darshanease_token", data.token);
		setUser(data.user);
	};
	const logout = () => {
		localStorage.removeItem("darshanease_token");
		setUser(null);
	};
	return (
		<AuthContext.Provider value={{ user, loading, acceptAuth, logout }}>
			{children}
		</AuthContext.Provider>
	);
}
export const useAuth = () => useContext(AuthContext);
