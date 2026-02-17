import React, { useContext, useEffect, useState } from 'react';
import { Container, Button, Card, Row, Col, Table, Alert } from 'react-bootstrap';
import { AuthContext } from '../context/AuthContext';
import { Link } from 'react-router-dom';
import tripService from '../services/tripService';
import axios from '../utils/axiosConfig';
import AddReviewModal from '../components/AddReviewModal';

const UserDashboard = () => {
    const { user } = useContext(AuthContext);
    const [myTrips, setMyTrips] = useState([]);
    const [joinedTrips, setJoinedTrips] = useState([]);
    const [allTrips, setAllTrips] = useState([]);
    const [stats, setStats] = useState({ completedTrips: 0, upcomingTrips: 0, travelledWithValues: 0 });
    const [loading, setLoading] = useState(true);
    const [showReviewModal, setShowReviewModal] = useState(false);
    const [selectedTripForReview, setSelectedTripForReview] = useState(null);

    useEffect(() => {
        const fetchData = async () => {
            // Fetch all trips
            try {
                const res = await tripService.getAllTrips();
                setAllTrips(res.data);
                if (user) {
                    setMyTrips(res.data.filter(t => t.organizer?.id === user.id || t.organizerId === user.id));
                }
            } catch (err) {
                console.error("Error fetching trips", err);
            }

            // Fetch joined trips components
            if (user && user.id) {
                try {
                    const res = await tripService.getUserRequests(user.id);
                    setJoinedTrips(res.data);
                } catch (err) {
                    console.error("Error fetching joined trips", err);
                }

                // Fetch Dashboard Stats
                try {
                    const statsRes = await axios.get(`/users/${user.id}/dashboard-stats`);
                    setStats(statsRes.data);
                } catch (err) {
                    console.error("Error fetching dashboard stats", err);
                }
            }
            setLoading(false);
        };

        fetchData();
        const interval = setInterval(fetchData, 15000); // Auto-refresh status updates
        return () => clearInterval(interval);
    }, [user]);

    const handleLeaveTrip = async (tripId) => {
        if (window.confirm("Are you sure you want to leave this trip?")) {
            try {
                await axios.post(`/trips/${tripId}/leave?userId=${user.id}`);
                alert("Left trip successfully");
                // Refresh list
                const res = await tripService.getUserRequests(user.id);
                setJoinedTrips(res.data);
            } catch (err) {
                // Friendly error
                alert("Could not leave the trip. You may have already paid or the trip status does not allow it.");
            }
        }
    };

    const handleOpenReviewModal = (trip) => {
        // Time check logic moved to Backend status update. Button only visible when COMPLETED.

        // Find organizer ID from filtered myTrips or we need to find it from 'allTrips' to keep it robust
        // joinedTrips 'req' has 'organizerName' but not ID explicitly in top level sometimes? 
        // TripRequestDTO has tripId. We might need to fetch trip details or trust the ID is known.
        // Actually AddReviewModal needs tripId and organizerId.
        // TripRequestDTO doesn't have organizerId explicitly mapped in previous step?
        // Let's check DTO. It has tripId. We can pass tripId and let backend find organizer, 
        // OR we pass organizer ID. Backend service: addReview(tripId, userId...) -> `trip.getOrganizer()` used. 
        // So organizerId param in Modal might be redundant if backend uses tripId. 
        // ReviewService.addReview(tripId...) uses tripRepo.findById.
        // So we only need tripId.

        setSelectedTripForReview(trip);
        setShowReviewModal(true);
    };

    const [notification, setNotification] = useState(null);

    useEffect(() => {
        // Consolidated Notification Logic
        if (myTrips.length > 0 || joinedTrips.length > 0) {
            const seenIds = JSON.parse(localStorage.getItem('seenNotifications') || '[]');
            let newMsg = null;

            // 1. Check Cancellations (Organizer view)
            const adminCancelled = myTrips.filter(t => t.status === 'CANCELLED' && t.cancelledBy === 'ADMIN');
            const newCancellations = adminCancelled.filter(t => !seenIds.includes(`CANCEL_${t.id}`));

            if (newCancellations.length > 0) {
                const names = newCancellations.map(t => t.location?.name || t.locationName).join(', ');
                // Check if any of these trips had refunds initiated (transient field from backend)
                // Note: Java boolean isRefundInitiated -> JSON usually 'refundInitiated'
                const hasRefunds = newCancellations.some(t => t.refundInitiated);

                if (hasRefunds) {
                    newMsg = `Refund Initiated: Your organized trip to ${names} has been cancelled by the administrator.`;
                } else {
                    newMsg = `Notice: Your organized trip to ${names} has been cancelled by the administrator.`;
                }
                newCancellations.forEach(t => seenIds.push(`CANCEL_${t.id}`));
            }

            // 2. Check Refunds/Cancellations (Participant view)
            // Logic: If I joined a trip, and it is CANCELLED by ADMIN.
            // Check if I paid? (paymentStatus === REFUNDED or PAID or amount > 0) -> Show Refund Msg
            // If No payment -> Show Cancel Msg
            const relevantJoined = joinedTrips.filter(t => t.tripStatus === 'CANCELLED' && t.cancelledBy === 'ADMIN');

            // Filter those not seen
            const newRelevant = relevantJoined.filter(t => !seenIds.includes(`JOIN_CANCEL_${t.tripId}`));

            if (newRelevant.length > 0) {
                const refundNames = [];
                const cancelNames = [];

                newRelevant.forEach(t => {
                    // Robust check for payment:
                    // Check paidAmount > 0 OR paymentStatus (PAID/REFUNDED)
                    // This ensures that if the backend marked it REFUNDED, we show the message even if paidAmount sum has a quirk.
                    const hasPaidAmount = (t.paidAmount || 0) > 0;
                    const hasPaidStatus = ['PAID', 'PARTIAL_PAID', 'REFUNDED', 'PARTIAL'].includes(t.paymentStatus);

                    if (hasPaidAmount || hasPaidStatus) {
                        refundNames.push(t.destinationName);
                    } else {
                        cancelNames.push(t.destinationName);
                    }
                    seenIds.push(`JOIN_CANCEL_${t.tripId}`);
                });

                if (refundNames.length > 0) {
                    const msg = `Refund Initiated: Your payment for ${refundNames.join(', ')} has been refunded as the trip was cancelled by Administrator.`;
                    newMsg = newMsg ? newMsg + " | " + msg : msg;
                }
                if (cancelNames.length > 0) {
                    const msg = `Notice: The trip to ${cancelNames.join(', ')} has been cancelled by the administrator.`;
                    newMsg = newMsg ? newMsg + " | " + msg : msg;
                }
            }

            if (newMsg) {
                setNotification(newMsg);
                localStorage.setItem('seenNotifications', JSON.stringify(seenIds));
                setTimeout(() => setNotification(null), 8000);
            }
        }
    }, [myTrips, joinedTrips]);

    const [organizerAlerts, setOrganizerAlerts] = useState([]);

    useEffect(() => {
        if (user && user.id) {
            fetchOrganizerAlerts();
        }
    }, [user]);

    // Auto-dismiss organizer alerts after 5 seconds
    useEffect(() => {
        let timer;
        if (organizerAlerts.length > 0) {
            timer = setTimeout(() => {
                organizerAlerts.forEach(alert => {
                    tripService.dismissAlert(alert.id).catch(err => console.error(err));
                });
                setOrganizerAlerts([]);
            }, 5000);
        }
        return () => {
            if (timer) clearTimeout(timer);
        };
    }, [organizerAlerts]);

    const fetchOrganizerAlerts = async () => {
        try {
            const res = await tripService.getOrganizerAlerts(user.id);
            setOrganizerAlerts(res.data);
        } catch (err) {
            console.error(err);
        }
    };

    const handleDismissAlert = async (requestId) => {
        try {
            await tripService.dismissAlert(requestId);
            setOrganizerAlerts(prev => prev.filter(a => a.id !== requestId));
        } catch (err) {
            console.error("Error dismissing alert", err);
        }
    };

    return (
        <Container className="mt-5 pt-5">
            <Row className="mb-4 align-items-center">
                <Col xs={12} md={8}>
                    <h2>Welcome, {user?.name || user?.sub}</h2>
                </Col>
                <Col xs={12} md={4} className="text-md-end mt-2 mt-md-0">
                    <Button as={Link} to="/create-trip" variant="success">Organize New Trip</Button>
                </Col>
            </Row>

            {/* Stats Overview */}
            <Row className="mb-5 g-3">
                <Col md={4}>
                    <div className="glass-card p-4 d-flex align-items-center justify-content-between h-100">
                        <div>
                            <h3 className="fw-bold mb-0 text-success">{stats.completedTrips}</h3>
                            <p className="mb-0 text-white-50">Trips Completed</p>
                        </div>
                        <div className="rounded-circle bg-success bg-opacity-25 p-3">
                            <i className="bi bi-check-circle-fill fs-3 text-success"></i>
                        </div>
                    </div>
                </Col>
                <Col md={4}>
                    <div className="glass-card p-4 d-flex align-items-center justify-content-between h-100">
                        <div>
                            <h3 className="fw-bold mb-0 text-info">{stats.travelledWithValues}</h3>
                            <p className="mb-0 text-white-50">Travelled With (People)</p>
                        </div>
                        <div className="rounded-circle bg-info bg-opacity-25 p-3">
                            <i className="bi bi-people-fill fs-3 text-info"></i>
                        </div>
                    </div>
                </Col>
                <Col md={4}>
                    <div className="glass-card p-4 d-flex align-items-center justify-content-between h-100">
                        <div>
                            <h3 className="fw-bold mb-0 text-warning">{stats.upcomingTrips}</h3>
                            <p className="mb-0 text-white-50">Upcoming / Active Trips</p>
                        </div>
                        <div className="rounded-circle bg-warning bg-opacity-25 p-3">
                            <i className="bi bi-calendar-event-fill fs-3 text-warning"></i>
                        </div>
                    </div>
                </Col>
            </Row>

            {/* Organizer Alerts (Auto-dismiss) */}
            {organizerAlerts.length > 0 && (
                <div className="mb-4">
                    {organizerAlerts.map(alert => (
                        <Alert key={alert.id} variant="danger" onClose={() => handleDismissAlert(alert.id)} dismissible>
                            <strong>User Left Trip:</strong> {alert.userName} has left your trip to <strong>{alert.destinationName}</strong>. A spot has opened up.
                        </Alert>
                    ))}
                </div>
            )}

            {/* System Notifications (Auto-dismiss) */}
            {notification && (
                <div className="alert alert-danger mb-4" role="alert">
                    <strong>{notification}</strong>
                </div>
            )}

            <h3>My Organized Trips</h3>
            {loading ? <p>Loading...</p> : (
                <>
                    {/* Alert removed from here, moved to top */}

                    {myTrips.length > 0 ? (
                        <div className="glass-card p-4 mb-5">
                            <Table hover responsive className="mb-0 text-white">
                                <thead>
                                    <tr>
                                        <th>Location</th>
                                        <th>Dates</th>
                                        <th>Status</th>
                                        <th>Action</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {myTrips.map(trip => (
                                        <tr key={trip.id} className={trip.status === 'CANCELLED' ? 'table-danger' : (trip.status === 'COMPLETED' ? 'table-success' : '')}>
                                            <td className="align-middle">{trip.location?.name || trip.locationName}</td>
                                            <td className="align-middle">{trip.startDate} to {trip.endDate}</td>
                                            <td className="align-middle">
                                                <span className={`fw-bold ${trip.status === 'CANCELLED' ? 'text-danger' : 'text-success'}`}>
                                                    {trip.status.replace(/_/g, ' ')}
                                                </span>
                                            </td>
                                            <td className="align-middle">
                                                {trip.status === 'CANCELLED' || trip.status === 'COMPLETED' ? (
                                                    <Button variant="secondary" size="sm" as={Link} to={`/trip/${trip.id}`}>View</Button>
                                                ) : (
                                                    <Button variant="info" size="sm" as={Link} to={`/trip/${trip.id}`}>Manage</Button>
                                                )}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </Table>
                        </div>
                    ) : (
                        <p>No trips organized yet.</p>
                    )}
                </>
            )}
            {/* Joined Trips Section */}
            <h3 className="mt-5">Trips I've Joined</h3>
            {joinedTrips.filter(req => req.status !== 'CANCELLED').length > 0 ? (
                <div className="glass-card p-4 mb-5">
                    <Table hover responsive className="mb-0 text-white">
                        <thead>
                            <tr>
                                <th>Location</th>
                                <th>Organizer</th>
                                <th>Dates</th>
                                <th>Budget</th>
                                <th>Status</th>
                                <th>Action</th>
                            </tr>
                        </thead>
                        <tbody>
                            {joinedTrips.filter(req => req.status !== 'CANCELLED').map(req => (
                                <tr key={req.id}>
                                    <td className="align-middle">{req.destinationName}</td>
                                    <td className="align-middle">{req.organizerName}</td>
                                    <td className="align-middle">{req.startDate} to {req.endDate}</td>
                                    <td className="align-middle">₹{req.budget}</td>
                                    <td className="align-middle">
                                        <span className={`fw-bold ${req.status === 'ACCEPTED' ? (req.tripStatus === 'CANCELLED' ? 'text-danger' : 'text-success') :
                                            req.status === 'REJECTED' ? 'text-danger' :
                                                req.status === 'PENDING' ? 'text-warning' : 'text-white'
                                            }`}>
                                            {/* Status Logic: 
                                                1. If Accepted:
                                                    - If Trip Cancelled -> Cancelled
                                                    - If Trip Bookings Started/Created -> 'Booking Started'
                                                    - If Invoice Mailed -> 'Invoice Mailed' or 'Partial Paid'/'Paid'
                                            */}
                                            {req.status === 'ACCEPTED' ? (
                                                req.tripStatus === 'CANCELLED' ? 'CANCELLED' :
                                                    req.tripStatus === 'TRIP_ORGANIZED' ? 'TRIP ORGANIZED' :
                                                        req.tripStatus === 'COMPLETED' ? 'COMPLETED' :
                                                            ['CREATED', 'BOOKING_STARTED', 'INVOICE_GENERATED'].includes(req.tripStatus) ? req.tripStatus.replace(/_/g, ' ') :
                                                                (req.tripStatus === 'INVOICE_MAILED') ? (
                                                                    req.paymentStatus === 'PAID' ? 'PAID' : ((req.paidAmount || 0) > 0 ? 'PARTIAL PAID' : 'INVOICE MAILED')
                                                                ) : req.tripStatus.replace(/_/g, ' ')
                                            ) : req.status}
                                        </span>
                                    </td>
                                    <td className="align-middle">
                                        <Button variant="info" size="sm" as={Link} to={`/trip/${req.tripId}`} className="me-2">View</Button>

                                        {req.hasReviewed ? (
                                            <span className="text-white-50 ms-2">Trip Completed</span>
                                        ) : (
                                            req.tripStatus === 'COMPLETED' && req.status === 'ACCEPTED' && !req.hasReviewed ? (
                                                <Button variant="warning" size="sm" onClick={() => handleOpenReviewModal(req)}>
                                                    <i className="bi bi-star-fill me-1"></i> Review
                                                </Button>
                                            ) : (
                                                req.status !== 'CANCELLED' && req.status !== 'REJECTED' && (
                                                    // HIDE Leave Trip if:
                                                    // 1. Any payment made (paidAmount > 0)
                                                    // 2. Trip is in advanced stage (Invoice Mailed, Organized, Completed)
                                                    // 3. ANY USER has made a payment (Organiser or Participant) - strict lock
                                                    (req.paidAmount || 0) === 0 && !req.hasAnyPayment && (
                                                        (!['BOOKING_STARTED', 'INVOICE_GENERATED', 'INVOICE_MAILED', 'TRIP_ORGANIZED', 'COMPLETED', 'CANCELLED'].includes(req.tripStatus)) && (
                                                            <Button variant="outline-danger" size="sm" onClick={() => handleLeaveTrip(req.tripId)} title="Leave Trip">
                                                                <i className="bi bi-x-circle"></i> {req.status === 'ACCEPTED' ? 'Leave' : 'Cancel'}
                                                            </Button>
                                                        )
                                                    )
                                                )
                                            )
                                        )}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </Table>
                </div>
            ) : (
                <p>You haven't joined any trips yet.</p>
            )}

            <h3 className="mt-5">Find a Trip to Join</h3>
            <Row>
                {allTrips.filter(t => t.organizer?.id !== user.id && t.status === 'CREATED' && (t.participantCount || 0) < t.requiredPersons && !joinedTrips.some(req => req.tripId === t.id)).map(trip => (
                    <Col xs={12} md={4} key={trip.id} className="mb-4">
                        <Card className={`glass-card ${trip.location?.imageUrl ? 'bg-image-clean' : ''}`} style={{
                            backgroundImage: trip.location?.imageUrl ? `linear-gradient(to bottom, rgba(0,0,0,0.2), rgba(0,0,0,0.8)), url("http://localhost:8080${encodeURI(trip.location.imageUrl)}")` : 'none',
                            backgroundSize: 'cover',
                            backgroundPosition: 'center',
                            minHeight: '200px',
                            color: 'white' // Ensure text is white
                        }}>
                            <Card.Body className="d-flex flex-column justify-content-end" style={{ textShadow: '2px 2px 4px rgba(0,0,0,0.9)' }}>
                                <Card.Title className="fw-bold fs-4">{trip.location?.name || trip.locationName}</Card.Title>
                                <Card.Text className="mb-2">
                                    <small>Organizer: {trip.organizer?.name || trip.organizerName}</small><br />
                                    <strong className="text-warning fs-5">₹{trip.budget}</strong>
                                </Card.Text>
                                <div className="mt-2">
                                    <Button variant="primary" as={Link} to={`/trip/${trip.id}`} className="w-100 fw-bold shadow-sm">View Details</Button>
                                </div>
                            </Card.Body>
                        </Card>
                    </Col>
                ))}
            </Row>

            {selectedTripForReview && (
                <AddReviewModal
                    show={showReviewModal}
                    onHide={() => setShowReviewModal(false)}
                    tripId={selectedTripForReview.tripId}
                    organizerId={null} // Backend handles it via tripId
                    onSuccess={async () => {
                        alert("Review submitted successfully!");
                        // Refresh data to show "Trip Completed" text
                        if (user && user.id) {
                            try {
                                const res = await tripService.getUserRequests(user.id);
                                setJoinedTrips(res.data);
                            } catch (err) { }
                        }
                    }}
                />
            )}
        </Container>
    );
};

export default UserDashboard;
