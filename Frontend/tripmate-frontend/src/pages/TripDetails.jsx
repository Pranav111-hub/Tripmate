import React, { useEffect, useState, useContext } from 'react';
import { Container, Button, Card, Form, Alert, Modal } from 'react-bootstrap';
import { useParams, Link, useNavigate } from 'react-router-dom';


import axios from '../utils/axiosConfig';
import { toast } from 'react-toastify';
import tripService from '../services/tripService';
import { AuthContext } from '../context/AuthContext';


const TripDetails = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const { user } = useContext(AuthContext);

    const [trip, setTrip] = useState(null);
    const [userRequest, setUserRequest] = useState(null);
    const [joinMessage, setJoinMessage] = useState('');
    const [msg, setMsg] = useState('');
    const [requests, setRequests] = useState([]);
    const [showStats, setShowStats] = useState(false);
    const [organizerStats, setOrganizerStats] = useState(null);
    // Time Limit in milliseconds
    const TIME_LIMIT = 2 * 60 * 1000;

    const [invoice, setInvoice] = useState(null);
    const [timerTick, setTimerTick] = useState(0);

    // Default to strict: If createdAt is missing, treat as NEW trip (Date.now()) to enforce wait time.
    // This ensures that if the field is null, we don't accidentally show the button.
    // Safe access for trip (it might be null initially)
    const createdTime = trip?.createdAt ? new Date(trip.createdAt).getTime() : Date.now();
    // Helper boolean
    const timePassed = (Date.now() - createdTime) > TIME_LIMIT;

    useEffect(() => {
        // Only run timer logic if we actually have a trip loaded and time hasn't passed
        if (trip && !timePassed) {
            const remaining = TIME_LIMIT - (Date.now() - createdTime);
            if (remaining > 0) {
                const timer = setTimeout(() => {
                    setTimerTick(prev => prev + 1); // Force re-render
                }, remaining + 1000); // Add 1s buffer
                return () => clearTimeout(timer);
            }
        }
    }, [trip, createdTime, timePassed, TIME_LIMIT]);

    useEffect(() => {
        axios.get(`/trips/${id}`).then(res => setTrip(res.data));

        // Fetch Invoice for Admin View
        axios.get(`/invoices/trip/${id}`)
            .then(res => setInvoice(res.data))
            .catch(err => { });

        if (user) {
            tripService.getTripRequestStatus(id, user.id || user.userId)
                .then(res => setUserRequest(res.data))
                .catch(err => { });
        }
    }, [id, user]);

    useEffect(() => {
        if (trip && user && (trip.organizer?.id === user.id || trip.organizerId === user.id || user.role === 'ROLE_ADMIN')) {
            tripService.getTripRequests(id).then(res => setRequests(res.data)).catch(e => { });
        }
    }, [trip, user, id]);

    const organizerSplit = invoice?.splits?.find(s => s.userId === (trip?.organizer?.id || trip?.organizerId));

    const handleViewOrganizerStats = async () => {
        if (trip) {
            try {
                const orgId = trip.organizer?.id || trip.organizerId;
                const res = await axios.get(`/users/${orgId}/stats`);
                setOrganizerStats(res.data);
                setShowStats(true);
            } catch (err) {
                console.error("Error fetching stats");
            }
        }
    };


    const [alertVariant, setAlertVariant] = useState('info');

    const handleJoin = async (e) => {
        e.preventDefault();
        try {
            await tripService.joinTrip(id, user.id || user.userId, joinMessage);
            toast.success('Join request sent successfully!');
            // Refresh status
            tripService.getTripRequestStatus(id, user.id || user.userId)
                .then(res => setUserRequest(res.data));
        } catch (err) {
            let errorMsg = "Unable to send request. Please try again.";
            if (err.response?.data?.message) {
                errorMsg = err.response.data.message;
            } else if (typeof err.response?.data === 'string') {
                errorMsg = err.response.data;
            }

            // Jargon filter
            if (errorMsg.includes('Constraint') || errorMsg.includes('Duplicate')) {
                errorMsg = "You have already requested to join this trip.";
            }

            toast.error(errorMsg);
        }
    };

    const handleCancelTrip = async () => {
        if (window.confirm("Are you sure you want to cancel this entire trip? This action cannot be undone.")) {
            try {
                await axios.post(`/trips/${id}/cancel?organizerId=${user.id || user.userId}`);
                toast.success('Trip cancelled successfully.');
                setTimeout(() => window.location.reload(), 2000);
            } catch (err) {
                let errorMsg = "Unable to cancel trip.";
                if (err.response?.data?.message) {
                    errorMsg = err.response.data.message;
                } else if (typeof err.response?.data === 'string') {
                    errorMsg = err.response.data;
                }

                if (errorMsg.includes("Payments have already been made") || errorMsg.includes("refund")) {
                    toast.error("Cannot cancel trip: Payments have already been collected.");
                } else {
                    toast.error("Unable to cancel the trip at this time.");
                }
            }
        }
    };

    const handleLeaveTrip = async () => {
        const confirmMsg = userRequest.status === 'PENDING' ? "Cancel your join request?" : "Leave this trip?";
        if (window.confirm(confirmMsg)) {
            try {
                await axios.post(`/trips/${id}/leave?userId=${user.id || user.userId}`);
                toast.success("You have left the trip.");
                setTimeout(() => window.location.reload(), 2000);
            } catch (err) {
                toast.error("Could not leave the trip. You may be unable to leave at this stage.");
            }
        }
    };

    if (!trip) return <p className="mt-5 pt-5 text-center">Loading...</p>;

    const isOrganizer = user && (trip.organizer?.id === user.id || trip.organizerId === user.id);
    const isAdminViewer = user && user.role === 'ROLE_ADMIN';

    // Logic for Manage Bookings Visibility
    const acceptedRequests = requests.filter(r => r.status === 'ACCEPTED');
    const hasParticipants = acceptedRequests.length > 0;



    const isFull = trip.requiredPersons > 0 && acceptedRequests.length >= trip.requiredPersons;

    const showManageBookings = hasParticipants || (timePassed && requests.length === 0);
    // Logic refinement: 
    // "if request is not accepted then organizer can go for solo trip" -> Implies 0 accepted requests.
    // "visible... if request is not accepted" - Wait.
    // User: "if request is not accepted then organizer can go for solo trip but till then there must not be a manage bookings button visible"
    // So:
    // If (At least 1 Accepted) -> Visible (Normal Trip)
    // If (0 Accepted) AND (Time Passed) -> Visible (Solo Trip)
    // If (0 Accepted) AND (Time NOT Passed) -> Hidden

    // Also handling case where requests exist but are PENDING.
    // If pending requests exist, maybe we shouldn't allow Solo mode yet? 
    // "if request is not accepted" -> maybe he rejected all? or just ignored?
    // Let's stick to simple: If no *accepted* participants, wait for time limit.

    const canManageBookings = hasParticipants || timePassed;

    return (
        <Container className="mt-5 pt-5">
            <div className="mb-3">
                <Button variant="secondary" onClick={() => navigate(-1)}>Back</Button>
            </div>
            <div className="row justify-content-center">
                <div className="col-lg-8">
                    <Card className={`glass-card p-4 ${trip.location?.imageUrl ? 'bg-image-clean' : ''}`}
                        style={{
                            backgroundImage: trip.location?.imageUrl ? `linear-gradient(to bottom, rgba(0,0,0,0.3), rgba(0,0,0,0.8)), url("http://localhost:8080${encodeURI(trip.location.imageUrl)}")` : 'none',
                            backgroundSize: 'cover',
                            backgroundPosition: 'center',
                            color: 'white'
                        }}>
                        <Card.Body div style={{ textShadow: '2px 2px 4px rgba(0,0,0,0.9)' }}>
                            <Card.Title className="display-6 fw-bold">{trip.location?.name || trip.locationName}</Card.Title>
                            <Card.Subtitle className="mb-3 text-warning">
                                Organized by {trip.organizer?.name || trip.organizerName}
                                {!isOrganizer && !isAdminViewer && (
                                    <Button variant="link" size="sm" onClick={handleViewOrganizerStats} className="ms-2 text-white">
                                        (View Details)
                                    </Button>
                                )}
                            </Card.Subtitle>
                            <Card.Text className="fs-5">
                                <strong>Dates:</strong> {trip.startDate} to {trip.endDate} <br />
                                <strong>Budget:</strong> ₹{trip.budget} <br />
                                <strong>Required Persons:</strong> {trip.requiredPersons} <br />
                                <strong>Status:</strong> {trip.status.replace(/_/g, ' ')}
                            </Card.Text>

                            {trip.status === 'CANCELLED' && (
                                <Alert variant="danger" className="mb-4">
                                    <h4>Trip Cancelled</h4>
                                    <p>This trip has been cancelled by {trip.cancelledBy === 'ADMIN' ? 'the Administrator' : 'the Organizer'}. No further actions can be taken.</p>
                                </Alert>
                            )}

                            {isOrganizer && (
                                trip.status !== 'CANCELLED' && (
                                    <>
                                        <div className="d-flex flex-wrap gap-2 mb-2">
                                            <Button variant="warning" as={Link} to={`/trip/${id}/requests`}>
                                                <i className="bi bi-people-fill me-1"></i> Requests
                                            </Button>

                                            {trip.status !== 'COMPLETED' && canManageBookings ? (
                                                <Button variant="info" as={Link} to={`/trip/${id}/bookings`}>
                                                    <i className="bi bi-calendar-check me-1"></i> Bookings
                                                </Button>
                                            ) : (
                                                !canManageBookings && trip.status !== 'COMPLETED' && (
                                                    <Alert variant="warning" className="d-inline-block py-2 m-0">
                                                        Waiting for participants... (Solo mode available in 2 mins)
                                                    </Alert>
                                                )
                                            )}

                                            {['INVOICE_GENERATED', 'INVOICE_MAILED', 'COMPLETED'].includes(trip.status) && (
                                                <Button variant="primary" as={Link} to={`/trip/${id}/invoice`}>
                                                    <i className="bi bi-file-earmark-text me-1"></i> Invoice
                                                </Button>
                                            )}

                                            {trip.status !== 'COMPLETED' && (
                                                <Button variant="danger" onClick={handleCancelTrip}>
                                                    <i className="bi bi-x-circle me-1"></i> Cancel Trip
                                                </Button>
                                            )}
                                        </div>
                                    </>
                                )
                            )}

                            {!isOrganizer && !isAdminViewer && trip.status !== 'CANCELLED' && (
                                <>
                                    {userRequest ? (
                                        <Alert variant={
                                            trip.status === 'CANCELLED' ? 'danger' :
                                                userRequest.status === 'ACCEPTED' ? 'success' :
                                                    userRequest.status === 'REJECTED' ? 'danger' :
                                                        userRequest.status === 'CANCELLED' ? 'warning' : 'info'
                                        }>
                                            <h5 className="alert-heading">Request Status: {userRequest.status}</h5>
                                            <p className="mb-0">
                                                {userRequest.status === 'ACCEPTED' ? "Your request has been accepted! The organizer will contact you." :
                                                    userRequest.status === 'REJECTED' ? "Your request was rejected by the organizer." :
                                                        userRequest.status === 'CANCELLED' ? "You cancelled this request." :
                                                            "Your request is pending approval from the organizer."}
                                            </p>
                                            {userRequest.status !== 'CANCELLED' && userRequest.status !== 'REJECTED' && (
                                                <div className="mt-2">
                                                    {/* Show Payment/Invoice buttons ONLY if Invoice Mailed (or later) */}
                                                    {/* Also allow if local userRequest has bookings finalized or similar? Use trip.status */}
                                                    {['INVOICE_MAILED', 'TRIP_ORGANIZED', 'COMPLETED'].includes(trip.status) ? (
                                                        <div className="d-grid gap-2">
                                                            {(userRequest.paidAmount || 0) > 0 && <span className="badge bg-success mb-2 p-2">Partial/Full Payment Made</span>}
                                                            <Button variant="primary" as={Link} to={`/trip/${id}/invoice`}>
                                                                View Invoice {(userRequest.paidAmount || 0) > 0 ? "& Pay Difference" : ""}
                                                            </Button>
                                                        </div>
                                                    ) : (
                                                        // Only show Leave Trip if NOT reached final stages AND No Payment Made
                                                        !['BOOKING_STARTED', 'INVOICE_MAILED', 'TRIP_ORGANIZED', 'COMPLETED'].includes(trip.status) && (userRequest.paidAmount || 0) === 0 && (
                                                            <Button variant="outline-danger" size="sm" onClick={handleLeaveTrip}>
                                                                {userRequest.status === 'PENDING' ? "Cancel Request" : "Leave Trip"}
                                                            </Button>
                                                        )
                                                    )}
                                                </div>
                                            )}

                                            {/* View Invoice Button moved inside status alert */}
                                        </Alert>
                                    ) : (
                                        <>
                                            {msg && <Alert variant={alertVariant}>{msg}</Alert>}
                                            {isFull ? (
                                                <Alert variant="warning" className="mt-3">
                                                    <h4>Trip Full</h4>
                                                    <p>This trip has reached its maximum number of participants.</p>
                                                </Alert>
                                            ) : (
                                                trip.status !== 'CANCELLED' && (
                                                    <Form onSubmit={handleJoin} className="mt-3">
                                                        <Form.Group className="mb-2">
                                                            <Form.Control
                                                                type="text"
                                                                placeholder="Message to organizer..."
                                                                value={joinMessage}
                                                                onChange={e => setJoinMessage(e.target.value)}
                                                                required
                                                            />
                                                        </Form.Group>
                                                        <Button variant="primary" type="submit">Request to Join</Button>
                                                    </Form>
                                                )
                                            )}
                                        </>
                                    )}
                                </>
                            )}

                            {isAdminViewer && (
                                <>
                                    <hr className="my-4" />
                                    <h5>Trip Participants & Payment Status</h5>
                                    <div className="table-responsive mt-3">
                                        <table className="table table-dark table-hover">
                                            <thead>
                                                <tr>
                                                    <th>Participant</th>
                                                    <th>Email</th>
                                                    <th>Status</th>
                                                    <th>Payment Status</th>
                                                    <th>Paid Amount</th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {/* Organizer Row */}
                                                <tr>
                                                    <td>{trip.organizerName} (Organizer)</td>
                                                    <td>{trip.organizer?.email || "N/A"}</td>
                                                    <td><span className="badge bg-success">ORGANIZER</span></td>
                                                    <td>
                                                        <span className={`badge bg-${organizerSplit?.status === 'PAID' ? 'success' : organizerSplit?.status === 'REFUNDED' ? 'info' : 'warning'}`}>
                                                            {organizerSplit?.status || '-'}
                                                        </span>
                                                    </td>
                                                    <td>₹{organizerSplit?.paidAmount ? organizerSplit.paidAmount.toFixed(2) : '0.00'}</td>
                                                </tr>
                                                {requests.length > 0 ? requests.map(req => (
                                                    <tr key={req.id}>
                                                        <td>{req.userName}</td>
                                                        <td>{req.userEmail}</td>
                                                        <td>
                                                            <span className={`badge bg-${req.status === 'ACCEPTED' ? 'success' : req.status === 'REJECTED' ? 'danger' : 'warning'}`}>
                                                                {req.status}
                                                            </span>
                                                        </td>
                                                        <td>
                                                            <span className={`badge bg-${req.paymentStatus === 'PAID' ? 'success' : req.paymentStatus === 'REFUNDED' ? 'info' : 'warning'}`}>
                                                                {req.paymentStatus || 'N/A'}
                                                            </span>
                                                        </td>
                                                        <td>₹{(req.paidAmount || 0).toFixed(2)}</td>
                                                    </tr>
                                                )) : (
                                                    <tr>
                                                        <td colSpan="5" className="text-center">No participants found.</td>
                                                    </tr>
                                                )}
                                            </tbody>
                                        </table>
                                    </div>
                                </>
                            )}

                        </Card.Body>
                    </Card>

                    {/* Organizer Stats Modal */}
                    <Modal show={showStats} onHide={() => setShowStats(false)} size="lg" centered>
                        <Modal.Header closeButton className="border-0">
                            <Modal.Title>Organizer Profile</Modal.Title>
                        </Modal.Header>
                        <Modal.Body>
                            {organizerStats ? (
                                <>
                                    {organizerStats.totalTrips === 0 ? (
                                        <Alert variant="info" className="text-center">
                                            <h5>New Organizer!</h5>
                                            <p>This is a new organizer trying to organize a trip for the first time.</p>
                                        </Alert>
                                    ) : (
                                        <>
                                            <div className="d-flex justify-content-around mb-4">
                                                <div className="text-center">
                                                    <h3>{organizerStats.totalTrips}</h3>
                                                    <p>Trips Organized</p>
                                                </div>
                                                <div className="text-center">
                                                    <h3>{organizerStats.avgRating} <span className="text-warning">★</span></h3>
                                                    <p>Average Rating</p>
                                                </div>
                                            </div>

                                            <h5 className="mb-3">Reviews from Travelers</h5>
                                            {organizerStats.reviews && organizerStats.reviews.length > 0 ? (
                                                <div className="table-responsive">
                                                    <table className="table table-hover">
                                                        <thead>
                                                            <tr>
                                                                <th>User</th>
                                                                <th>Rating</th>
                                                                <th>Comment</th>
                                                                <th>Date</th>
                                                            </tr>
                                                        </thead>
                                                        <tbody>
                                                            {organizerStats.reviews.map((rev, idx) => (
                                                                <tr key={idx}>
                                                                    <td>{rev.reviewerName}</td>
                                                                    <td>{rev.rating} <span className="text-warning">★</span></td>
                                                                    <td>{rev.comment}</td>
                                                                    <td>{new Date(rev.date).toLocaleDateString()}</td>
                                                                </tr>
                                                            ))}
                                                        </tbody>
                                                    </table>
                                                </div>
                                            ) : (
                                                <p className="text-center">No reviews yet.</p>
                                            )}
                                        </>
                                    )}
                                </>
                            ) : (
                                <p className="text-center">Loading stats...</p>
                            )}
                        </Modal.Body>
                    </Modal>
                </div>
            </div>
        </Container >
    );
};

export default TripDetails;
