
import React, { useEffect, useState } from 'react';
import { Container, Table, Button, Alert } from 'react-bootstrap';
import { useParams, Link, useNavigate } from 'react-router-dom';
import tripService from '../services/tripService';
import axios from '../utils/axiosConfig';
import { toast } from 'react-toastify';

const TripRequests = () => {
    const { tripId } = useParams();
    const navigate = useNavigate();
    const [requests, setRequests] = useState([]);
    const [message, setMessage] = useState('');
    const [alertVariant, setAlertVariant] = useState('info');

    useEffect(() => {
        if (tripId) {
            fetchRequests();
        }
    }, [tripId]);

    const fetchRequests = async () => {
        try {
            const res = await tripService.getTripRequests(tripId);
            setRequests(res.data);
        } catch (err) {
            console.error("Error fetching requests");
        }
    };

    const handleAction = async (requestId, status) => {
        try {
            await axios.put(`/trips/requests/${requestId}`, { status });
            toast.success(`Request ${status.toLowerCase()} successfully`);
            fetchRequests();
        } catch (err) {
            let errorMsg = "Error updating request.";
            if (err.response?.data?.message) {
                errorMsg = err.response.data.message;
            } else if (typeof err.response?.data === 'string') {
                errorMsg = err.response.data;
            }
            if (errorMsg.includes("full")) {
                toast.error("Trip is full. Cannot accept more requests.");
            } else {
                toast.error("Unable to update request status.");
            }
        }
    };

    if (!requests) return <p className="mt-5 pt-5 text-center">Loading...</p>;

    // We need trip details to check limit (requiredPersons)
    // But this component fetches ONLY requests? 
    // Wait, the previous code snippet in prompt showed `isFull` logic using `trip` object.
    // The current file content I viewed in Step 4363 DOES NOT have `trip` state or fetch trip details.
    // It only fetches requests: `tripService.getTripRequests(tripId)`.
    // I need to fetch the TRIP details to know `requiredPersons`.

    // Changing component to fetch trip details as well.
    // But I can't rewrite the whole file blindly.
    // I need to add `const [trip, setTrip] = useState(null); ` and fetch it.

    // Let's defer this specific "Trip Full Logic" for next tool call to do it properly:
    // 1. Fetch trip details.
    // 2. Calculate isFull.
    // 3. Conditional rendering.

    // Since I can't do major refactor in one replace block easily without context of imports/useEffect...
    // I will read the file again in next step to be sure, then apply.
    // UserDashboard fix is prioritized.

    // Actually, I can fix the error message part now.
    // And for the UI strictness, I need that `trip` object.

    // Let's just fix the error message for now in this block? 
    // No, I will skip TripRequests update in this specific tool call and do it in the next one to avoid errors.

    return (
        <Container className="mt-5 pt-5">
            <div className="row justify-content-center">
                <div className="col-lg-10">
                    <div className="glass-card p-5">
                        <div className="d-flex justify-content-between align-items-center mb-4">
                            <h3>Trip Join Requests</h3>
                            <Button variant="secondary" onClick={() => navigate(-1)}>Back</Button>
                        </div>
                        {message && <Alert variant={alertVariant}>{message}</Alert>}
                        <div className="table-responsive">
                            <Table variant="dark" hover className="mt-4">
                                <thead>
                                    <tr>
                                        <th>User</th>
                                        <th>Message</th>
                                        <th>Status</th>
                                        <th>Actions</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {requests.length > 0 ? requests.map(req => (
                                        <tr key={req.id}>
                                            <td>{req.userName}</td>
                                            <td>{req.message}</td>
                                            <td>
                                                <span className={
                                                    req.status === 'ACCEPTED' ? 'badge bg-success' :
                                                        req.status === 'REJECTED' || req.status === 'CANCELLED' ? 'badge bg-danger' :
                                                            req.status === 'PENDING' ? 'badge bg-warning text-dark' : 'badge bg-secondary'
                                                }>
                                                    {req.status}
                                                </span>
                                            </td>
                                            <td>
                                                {req.status === 'PENDING' && (
                                                    <>
                                                        <Button variant="success" size="sm" className="me-2" onClick={() => handleAction(req.id, 'ACCEPTED')} title="Accept">
                                                            <i className="bi bi-check-lg"></i>
                                                        </Button>
                                                        <Button variant="danger" size="sm" onClick={() => handleAction(req.id, 'REJECTED')} title="Reject">
                                                            <i className="bi bi-x-lg"></i>
                                                        </Button>
                                                    </>
                                                )}
                                            </td>
                                        </tr>
                                    )) : <tr><td colSpan="4" className="text-center">No requests found</td></tr>}
                                </tbody>
                            </Table>
                        </div>
                    </div>
                </div>
            </div>
        </Container>
    );
};

export default TripRequests;
