import React from "react";
import { BrowserRouter, Routes, Route, useLocation } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext";
import Navbar from "./components/Navbar";
import ProtectedRoute from "./components/ProtectedRoute";
import Home from "./pages/Home";
import Auth from "./pages/Auth";
import Temples from "./pages/Temples";
import TempleDetail from "./pages/TempleDetail";
import Booking from "./pages/Booking";
import BookingSuccess from "./pages/BookingSuccess";
import MyBookings from "./pages/MyBookings";
import Organizer from "./pages/Organizer";
import Admin from "./pages/Admin";

function Footer() {
  return <footer className="app-footer"><div className="container d-flex flex-wrap justify-content-between gap-2"><span>© {new Date().getFullYear()} DarshanEase</span><span>Plan your pilgrimage with clarity.</span></div></footer>;
}

function AppLayout() {
  const location = useLocation();
  const isAuthPage = ["/login", "/register"].includes(location.pathname);
  return <>
    {!isAuthPage && <Navbar />}
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/temples" element={<Temples />} />
      <Route path="/temples/:id" element={<TempleDetail />} />
      <Route path="/login" element={<Auth />} />
      <Route path="/register" element={<Auth mode="register" />} />
      <Route element={<ProtectedRoute roles={["devotee"]} />}>
        <Route path="/book/:darshanId" element={<Booking />} />
        <Route path="/book/temple/:templeId" element={<Booking />} />
        <Route path="/booking-success" element={<BookingSuccess />} />
        <Route path="/my-bookings" element={<MyBookings />} />
      </Route>
      <Route element={<ProtectedRoute roles={["organizer"]} />}>
        <Route path="/organizer" element={<Organizer />} />
      </Route>
      <Route element={<ProtectedRoute roles={["admin"]} />}>
        <Route path="/admin" element={<Admin />} />
      </Route>
      <Route path="*" element={<div className="container py-5"><h1>Page not found</h1></div>} />
    </Routes>
    {!isAuthPage && <Footer />}
  </>;
}

export default function App() {
  return <BrowserRouter><AuthProvider><AppLayout /></AuthProvider></BrowserRouter>;
}
