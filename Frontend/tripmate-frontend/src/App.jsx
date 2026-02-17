import React from 'react';
import { Routes, Route } from 'react-router-dom';
import { ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import AppNavbar from './components/Navbar';
import Footer from './components/Footer';
import Home from './pages/Home';
import AboutUs from './pages/AboutUs';
import ContactUs from './pages/ContactUs';
import Login from './pages/Login';
import Register from './pages/Register';
import UserDashboard from './pages/UserDashboard';
import AdminDashboard from './pages/AdminDashboard';
import AdminUsers from './pages/AdminUsers';
import AdminTrips from './pages/AdminTrips';
import AdminResources from './pages/AdminResources';
import CreateTrip from './pages/CreateTrip';
import TripDetails from './pages/TripDetails';
import TripRequests from './pages/TripRequests';
import AdminLocations from './pages/AdminLocations';
import BookingPage from './pages/BookingPage';
import InvoicePage from './pages/InvoicePage';
import PaymentPage from './pages/PaymentPage';
import ProtectedRoute from './components/ProtectedRoute';
import './App.css';
import './toast.css';
import 'bootstrap/dist/css/bootstrap.min.css';

function App() {
  return (
    <div className="d-flex flex-column min-vh-100">
      <AppNavbar />
      <div className="flex-grow-1">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/about" element={<AboutUs />} />
          <Route path="/contact" element={<ContactUs />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/dashboard" element={<ProtectedRoute role="ROLE_USER"><UserDashboard /></ProtectedRoute>} />
          <Route path="/admin-dashboard" element={<ProtectedRoute role="ROLE_ADMIN"><AdminDashboard /></ProtectedRoute>} />
          <Route path="/create-trip" element={<ProtectedRoute role="ROLE_USER"><CreateTrip /></ProtectedRoute>} />
          <Route path="/trip/:id" element={<ProtectedRoute><TripDetails /></ProtectedRoute>} />
          <Route path="/trip/:tripId/requests" element={<ProtectedRoute role={['ROLE_USER', 'ROLE_ADMIN']}><TripRequests /></ProtectedRoute>} />
          <Route path="/admin/locations" element={<ProtectedRoute role="ROLE_ADMIN"><AdminLocations /></ProtectedRoute>} />
          <Route path="/admin/users" element={<ProtectedRoute role="ROLE_ADMIN"><AdminUsers /></ProtectedRoute>} />
          <Route path="/admin/trips" element={<ProtectedRoute role="ROLE_ADMIN"><AdminTrips /></ProtectedRoute>} />
          <Route path="/admin/resources" element={<ProtectedRoute role="ROLE_ADMIN"><AdminResources /></ProtectedRoute>} />
          {/* Booking and Invoice Routes placeholder */}
          <Route path="/trip/:tripId/bookings" element={<ProtectedRoute role={['ROLE_USER', 'ROLE_ADMIN']}><BookingPage /></ProtectedRoute>} />
          <Route path="/trip/:tripId/invoice" element={<ProtectedRoute role={['ROLE_USER', 'ROLE_ADMIN']}><InvoicePage /></ProtectedRoute>} />
          <Route path="/payments" element={<ProtectedRoute role="ROLE_USER"><PaymentPage /></ProtectedRoute>} />
          <Route path="/not-authorized" element={<h2 className="text-center mt-5 text-white">Not Authorized</h2>} />
        </Routes>
      </div>
      <Footer />
      <ToastContainer position="top-right" autoClose={3000} theme="dark" />
    </div>
  );
}

export default App;
