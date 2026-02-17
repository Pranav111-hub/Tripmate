import React, { useState, useEffect } from 'react';
import { Container, Table, Button, Alert } from 'react-bootstrap';
import { Link, useNavigate } from 'react-router-dom';
import axios from '../utils/axiosConfig';

const AdminTrips = () => {
    const navigate = useNavigate();
    const [trips, setTrips] = useState([]);
    const [msg, setMsg] = useState('');
    const [alertVariant, setAlertVariant] = useState('info');

    useEffect(() => {
        fetchTrips();
        const interval = setInterval(fetchTrips, 5000); // Auto-refresh every 5s
        return () => clearInterval(interval);
    }, []);

    const fetchTrips = async () => {
        try {
            const res = await axios.get('/admin/trips');
            setTrips(res.data);
        } catch (err) {
            console.error("Error fetching trips");
        }
    };

    const deleteTrip = async (tripId) => {
        if (!window.confirm("Are you sure you want to delete this trip?")) return;
        try {
            await axios.delete(`/admin/trips/${tripId}`);
            setMsg('Trip deleted successfully');
            setAlertVariant('danger');
            fetchTrips();
            setTimeout(() => setMsg(''), 3000);
        } catch (err) {

            let msg = 'Unable to delete trip.';
            const raw = err.response?.data?.message || err.response?.data;
            if (raw && (raw.includes("bookings") || raw.includes("completed") || raw.includes("Constraint"))) {
                msg = "Cannot delete: Trip has active bookings or history.";
            }
            setMsg(msg);
            setAlertVariant('danger');
        }
    };

    const cancelTrip = async (tripId) => {
        if (!window.confirm("Are you sure you want to cancel this trip?")) return;
        try {
            await axios.put(`/admin/trips/${tripId}/cancel`);
            setMsg('Trip cancelled successfully');
            setAlertVariant('warning');
            fetchTrips();
            setTimeout(() => setMsg(''), 3000);
        } catch (err) {

            let msg = 'Unable to cancel trip.';
            const raw = err.response?.data?.message || err.response?.data;
            if (raw && raw.includes("completed")) {
                msg = "Cannot cancel a completed trip.";
            }
            setMsg(msg);
            setAlertVariant('danger');
        }
    };

    return (
        <Container className="mt-5 pt-5">
            <div className="glass-card p-3 p-md-5">
                <div className="d-flex justify-content-between align-items-center mb-4">
                    <h3 className="mb-0">Manage Trips</h3>
                    <Button variant="secondary" onClick={() => navigate(-1)}>Back</Button>
                </div>
                {msg && <Alert variant={alertVariant}>{msg}</Alert>}
                <Table variant="dark" hover responsive>
                    <thead>
                        <tr>
                            <th>ID</th>
                            <th>Location</th>
                            <th>Organizer</th>
                            <th>Dates</th>
                            <th>Status</th>
                            <th>Action</th>
                        </tr>
                    </thead>
                    <tbody>
                        {trips.map(trip => (
                            <tr key={trip.id}>
                                <td>{trip.id}</td>
                                <td>{trip.location?.name}</td>
                                <td>{trip.organizer?.name}</td>
                                <td>{trip.startDate} - {trip.endDate}</td>
                                <td>{trip.status.replace(/_/g, ' ')}</td>
                                <td>
                                    <Button variant="info" size="sm" as={Link} to={`/trip/${trip.id}`} className="me-2" title="View">
                                        <i className="bi bi-eye"></i>
                                    </Button>
                                    {trip.status !== 'CANCELLED' && trip.status !== 'COMPLETED' && (
                                        <Button variant="warning" size="sm" className="me-2" onClick={() => cancelTrip(trip.id)} title="Cancel">
                                            <i className="bi bi-x-circle"></i>
                                        </Button>
                                    )}
                                    <Button variant="danger" size="sm" onClick={() => deleteTrip(trip.id)} title="Delete">
                                        <i className="bi bi-trash"></i>
                                    </Button>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </Table>
            </div>
        </Container>
    );
};

export default AdminTrips;
