import React, { useState, useEffect, useContext } from 'react';
import { Container, Row, Col, Card, Button, Form, Alert, Modal } from 'react-bootstrap';
import { useParams, Link, useNavigate } from 'react-router-dom';
import axios from '../utils/axiosConfig';
import { AuthContext } from '../context/AuthContext';
import tripService from '../services/tripService';

const BookingPage = () => {
    const { tripId } = useParams();
    const { user } = useContext(AuthContext);
    const [trip, setTrip] = useState(null);
    const [hotels, setHotels] = useState([]);
    const [sightseeing, setSightseeing] = useState([]);
    const [participants, setParticipants] = useState([]);
    const [userBookings, setUserBookings] = useState([]);
    const [existingInvoice, setExistingInvoice] = useState(null);
    const navigate = useNavigate();
    const [type, setType] = useState('HOTEL'); // HOTEL or SIGHTSEEING
    const [selectedItemId, setSelectedItemId] = useState('');
    const [dateFrom, setDateFrom] = useState('');
    const [dateTo, setDateTo] = useState('');
    const [cost, setCost] = useState('');
    const [msg, setMsg] = useState('');
    const [hasParticipants, setHasParticipants] = useState(false);
    const [loadingParams, setLoadingParams] = useState(true);
    const [showGallery, setShowGallery] = useState(false);

    const [alertVariant, setAlertVariant] = useState('info');

    useEffect(() => {
        if (msg) {
            const timer = setTimeout(() => {
                setMsg('');
            }, 5000);
            return () => clearTimeout(timer);
        }
    }, [msg]);

    useEffect(() => {
        const fetchData = async () => {
            try {
                const tripRes = await axios.get(`/trips/${tripId}`);
                setTrip(tripRes.data);

                const locId = tripRes.data.locationId || tripRes.data.location?.id;

                const hotelsRes = await axios.get(`/trips/locations/${locId}/hotels`);
                setHotels(hotelsRes.data);

                const ssRes = await axios.get(`/trips/locations/${locId}/sightseeing`);
                setSightseeing(ssRes.data);

                // Fetch bookings for validation
                const bookRes = await axios.get(`/bookings/${tripId}`);
                setUserBookings(bookRes.data);

                // Check for existing invoice
                try {
                    const invRes = await axios.get(`/invoices/trip/${tripId}`);
                    if (invRes.data) {
                        setExistingInvoice(invRes.data);
                    }
                } catch (e) {
                    // No invoice found or error, ignore
                }

                // Check for participants
                try {
                    const reqRes = await tripService.getTripRequests(tripId);
                    const accepted = reqRes.data.filter(r => r.status === 'ACCEPTED');
                    setParticipants(accepted);
                    setHasParticipants(accepted.length > 0);
                } catch (e) {

                }
            } catch (err) {
                console.error("Error fetching data", err);
            } finally {
                setLoadingParams(false);
            }
        };
        fetchData();
    }, [tripId]);

    const displayCost = () => {
        if (!selectedItemId) return;
        if (type === 'HOTEL') {
            const h = hotels.find(h => h.id.toString() === selectedItemId);
            if (h && dateFrom && dateTo) {
                const diffTime = Math.abs(new Date(dateTo) - new Date(dateFrom));
                const diffDays = Math.max(1, Math.ceil(diffTime / (1000 * 60 * 60 * 24)));
                setCost(h.pricePerDay * diffDays);
            }
        } else {
            const s = sightseeing.find(s => s.id.toString() === selectedItemId);
            if (s) setCost(s.price);
        }
    };

    const refreshTripData = async () => {
        try {
            const tripRes = await axios.get(`/trips/${tripId}`);
            setTrip(tripRes.data);
            const bookRes = await axios.get(`/bookings/${tripId}`);
            setUserBookings(bookRes.data);
            // Also refresh invoice state if needed (to see status updates)
            try {
                const invRes = await axios.get(`/invoices/trip/${tripId}`);
                if (invRes.data) setExistingInvoice(invRes.data);
            } catch (e) { }
        } catch (e) { }
    };

    const handleAddBooking = async (e) => {
        e.preventDefault();

        // Date Logic Validation
        if (type === 'HOTEL') {
            if (new Date(dateTo) <= new Date(dateFrom)) {
                alert("Check-out date must be after Check-in date");
                return;
            }
        }

        displayCost();

        let finalCost = 0;
        if (type === 'HOTEL') {
            const h = hotels.find(h => h.id.toString() === selectedItemId);
            const diffTime = Math.abs(new Date(dateTo) - new Date(dateFrom));
            const diffDays = Math.max(1, Math.ceil(diffTime / (1000 * 60 * 60 * 24)));
            finalCost = h.pricePerDay * diffDays;
        } else {
            const s = sightseeing.find(s => s.id.toString() === selectedItemId);
            finalCost = s.price;
        }

        const payload = {
            type,
            name: selectedItemId,
            dateFrom: dateFrom || null,
            dateTo: (type === 'HOTEL' && dateTo) ? dateTo : null,
            cost: finalCost
        };

        // Budget Constraint Logic
        // Calculate estimated share per person for this item
        // Total People = Organizer (1) + Accepted Participants
        const totalPeople = 1 + (participants ? participants.length : 0);
        const sharePerPerson = finalCost / totalPeople;

        if (trip.budget && sharePerPerson > trip.budget) {
            setMsg(`Budget Exceeded! This item costs ₹${finalCost}. Split among ${totalPeople} person(s), the share is ₹${sharePerPerson.toFixed(2)} per person. Your defined budget is ₹${trip.budget}. Please choose a cheaper option.`);
            setAlertVariant('danger');
            window.scrollTo(0, 0); // Scroll to top to see message
            return;
        }

        try {
            await axios.post(`/bookings/${tripId}`, payload);
            setMsg('Booking added successfully');
            setAlertVariant('success');
            setTimeout(() => setMsg(''), 3000);

            setSelectedItemId('');
            // Keep dates for convenience? No, clear them
            setDateFrom('');
            setDateTo('');
            setCost('');

            refreshTripData();
        } catch (err) {
            let errorMsg = "Unable to add booking at this time.";
            if (err.response?.data?.message) {
                errorMsg = err.response.data.message;
            } else if (typeof err.response?.data === 'string') {
                errorMsg = err.response.data;
            }
            setMsg(errorMsg);
            setAlertVariant('danger');
            setTimeout(() => setMsg(''), 5000); // Auto-dismiss after 5s
        }
    };

    // ... handleGenerateInvoice ...

    // ... handle Delete ...
    const handleDeleteBooking = async (id, type) => {
        if (existingInvoice && existingInvoice.splits?.some(s => s.status === 'PAID')) {
            if (!window.confirm("WARNING: Some participants have already paid. Adding/Removing bookings might require re-payment of differences. Are you sure you want to proceed?")) return;
        } else {
            if (!window.confirm("Are you sure you want to delete this booking?")) return;
        }
        try {
            await axios.delete(`/bookings/${id}?type=${type}`);
            setMsg('Booking deleted successfully');
            setAlertVariant('danger');
            refreshTripData();
        } catch (err) {
            setMsg('Error deleting booking');
            setAlertVariant('danger');
        }
    };

    const handleGenerateInvoice = async (e) => {
        if (userBookings.length === 0) {
            e.preventDefault();
            alert("Invoice Empty: choose hotels and sightseeing services");
            return;
        }

        // If button says "Generate Invoice", we must call the API to actually generate/update it before navigating
        if (invoiceButtonText === "Generate Invoice") {
            e.preventDefault(); // Prevent standard Link navigation first
            setLoadingParams(true);
            try {
                // Call Generate API (Safe Merge)
                await axios.post(`/invoices/${tripId}/generate`);
                setMsg('Invoice Updated Successfully');
                setAlertVariant('success');

                // Refresh Data to see new status
                const tripRes = await axios.get(`/trips/${tripId}`);
                setTrip(tripRes.data);

                const invRes = await axios.get(`/invoices/trip/${tripId}`);
                setExistingInvoice(invRes.data);

                // Now Navigate manually if needed, or just let the button change to "View Invoice"
                // The user can click again to view, or we can redirect automatically.
                // Better UX: Redirect immediately? Or let state update?
                // Valid button is Link, so preventDefault stopped it.
                // Let's navigate now.
                navigate(`/trip/${tripId}/invoice`);
            } catch (err) {
                console.error(err);
                setMsg('Error generating invoice');
                setAlertVariant('danger');
            } finally {
                setLoadingParams(false);
            }
        }
    };

    let totalBookingCost = 0;
    userBookings.forEach(b => totalBookingCost += b.cost);

    let invoiceButtonText = loadingParams ? "Loading..." : "Generate Invoice";

    if (loadingParams) {
        invoiceButtonText = "Loading...";
    } else if (existingInvoice) {
        // User Requirement: If new addition done (Status reverts to BOOKING_STARTED), show Generate Invoice
        if (trip.status === 'BOOKING_STARTED') {
            invoiceButtonText = "Generate Invoice";
        } else {
            // Status IS NOT BOOKING_STARTED (i.e., INVOICE_GENERATED/MAILED/COMPLETED)
            invoiceButtonText = "View Invoice";
        }
    }

    // Helper to estimate split
    // (Removed unused calculation)

    if (!trip) return <p className="mt-5 pt-5 text-center">Loading...</p>;
    const TIME_LIMIT = 2 * 60 * 1000;
    const createdTime = trip.createdAt ? new Date(trip.createdAt).getTime() : Date.now();
    const timePassed = (Date.now() - createdTime) > TIME_LIMIT;
    const canBook = hasParticipants || timePassed;



    return (
        <Container className="mt-5 pt-5">
            <div className="d-flex justify-content-between align-items-center mb-3">
                <h2 className="text-white">Manage Bookings for {trip.location?.name || trip.locationName}</h2>
                <Button variant="secondary" onClick={() => navigate(-1)}>Back</Button>
            </div>
            {msg && <Alert variant={alertVariant} dismissible onClose={() => setMsg('')}>{msg}</Alert>}

            <Row>
                <Col md={12}>
                    {/* Actions Row */}
                    <div className="d-flex justify-content-between align-items-center flex-wrap mb-4 gap-2">
                        <Button variant="secondary" as={Link} to={`/dashboard`}>Back to Dashboard</Button>
                        <div className="d-flex gap-2">
                            <Button
                                variant="warning"
                                size="lg"
                                as={Link}
                                to={(hasParticipants || existingInvoice) ? `/trip/${tripId}/invoice` : '#'}
                                onClick={handleGenerateInvoice}
                                disabled={loadingParams || (!hasParticipants && !existingInvoice)}
                            >
                                {invoiceButtonText}
                            </Button>
                            {/* Finalize Trip Button for Organizer */}
                            {user && user.id === trip.organizer?.id && !trip.bookingsFinalizedAt && (
                                <Button
                                    variant="danger"
                                    size="lg"
                                    onClick={async () => {
                                        const confirmMsg = hasParticipants
                                            ? "Are you sure? This action will finalize the trip and enable reviews.\n\nNOTE: You can only do this after ALL participants have paid their invoices."
                                            : "Are you sure? This action will finalize the trip setup.";

                                        if (window.confirm(confirmMsg)) {
                                            setLoadingParams(true);
                                            try {
                                                await axios.post(`/trips/${tripId}/finalize?organizerId=${user.id}`);
                                                const successMsg = hasParticipants
                                                    ? "Trip Finalized. Reviews are now enabled for participants."
                                                    : "Trip Finalized successfully.";
                                                alert(successMsg);
                                                refreshTripData();
                                            } catch (e) {
                                                const rawMsg = e.response?.data?.message || "";
                                                if (rawMsg.includes("finalize")) {
                                                    alert(rawMsg); // Likely "Cannot finalize..."
                                                } else {
                                                    alert("Could not finalize trip. Please ensure all invoices are paid.");
                                                }
                                            } finally {
                                                setLoadingParams(false);
                                            }
                                        }
                                    }}
                                >
                                    No More Bookings
                                </Button>
                            )}
                        </div>
                    </div>

                    {/* Add Booking Form */}
                    <div className="glass-card p-4 mb-4">
                        <h4>Add New Booking</h4>
                        {trip.bookingsFinalizedAt && <Alert variant="info">Bookings for this trip have been finalized by the organizer.</Alert>}
                        {!canBook && !loadingParams && !trip.bookingsFinalizedAt && (
                            <Alert variant="warning">You cannot add bookings until at least one user has joined the trip.</Alert>
                        )}
                        <Form onSubmit={handleAddBooking}>
                            <fieldset disabled={!canBook || !!trip.bookingsFinalizedAt}>
                                <Row className="gy-3">
                                    <Col xs={12} md={3}>
                                        <Form.Group>
                                            <Form.Label>Booking Type</Form.Label>
                                            <Form.Select value={type} onChange={e => { setType(e.target.value); setSelectedItemId(''); }}>
                                                <option value="HOTEL">Hotel</option>
                                                <option value="SIGHTSEEING">Sightseeing</option>
                                            </Form.Select>
                                        </Form.Group>
                                    </Col>
                                    <Col xs={12} md={5}>
                                        <Form.Group>
                                            <Form.Label>Select Item</Form.Label>
                                            <div className="d-flex gap-2">
                                                <Form.Select value={selectedItemId} onChange={e => { setSelectedItemId(e.target.value); }} required>
                                                    <option value="">Select...</option>
                                                    {type === 'HOTEL'
                                                        ? hotels.map(h => <option key={h.id} value={h.id}>{h.name} (₹{h.pricePerDay}/day)</option>)
                                                        : sightseeing.map(s => <option key={s.id} value={s.id}>{s.name} (₹{s.price})</option>)
                                                    }
                                                </Form.Select>
                                                <Button variant="info" onClick={() => setShowGallery(true)} style={{ whiteSpace: 'nowrap' }}>
                                                    View Gallery
                                                </Button>
                                            </div>
                                        </Form.Group>
                                    </Col>
                                    <Col xs={6} md={2}>
                                        <Form.Group>
                                            <Form.Label>{type === 'HOTEL' ? 'Check-in' : 'Date'}</Form.Label>
                                            <Form.Control
                                                type="date"
                                                value={dateFrom}
                                                onChange={e => setDateFrom(e.target.value)}
                                                min={trip.startDate}
                                                max={trip.endDate}
                                                required
                                                onInvalid={e => e.target.setCustomValidity('Dates must be within trip scheduled dates')}
                                                onInput={e => e.target.setCustomValidity('')}
                                            />
                                        </Form.Group>
                                    </Col>
                                    {type === 'HOTEL' && (
                                        <Col xs={6} md={2}>
                                            <Form.Group>
                                                <Form.Label>Check-out</Form.Label>
                                                <Form.Control
                                                    type="date"
                                                    value={dateTo}
                                                    onChange={e => setDateTo(e.target.value)}
                                                    min={dateFrom || trip.startDate}
                                                    max={trip.endDate}
                                                    required
                                                    onInvalid={e => e.target.setCustomValidity('Dates must be within trip scheduled dates')}
                                                    onInput={e => e.target.setCustomValidity('')}
                                                />
                                            </Form.Group>
                                        </Col>
                                    )}
                                </Row>

                                {/* Selected Item Preview - Moved to new Row to fix UI distortion */}
                                {selectedItemId && (
                                    <Row className="mb-3 mt-3">
                                        <Col xs={12}>
                                            <div className="p-2 border border-secondary rounded bg-dark d-flex align-items-center">
                                                {(type === 'HOTEL' ? hotels : sightseeing).find(i => i.id.toString() === selectedItemId)?.imageUrl ? (
                                                    <img
                                                        src={`http://localhost:8080${encodeURI((type === 'HOTEL' ? hotels : sightseeing).find(i => i.id.toString() === selectedItemId).imageUrl)}`}
                                                        alt="Preview"
                                                        style={{ width: '80px', height: '60px', objectFit: 'cover', borderRadius: '5px' }}
                                                        className="me-3"
                                                    />
                                                ) : <div className="me-3 text-muted" style={{ width: '80px', height: '60px', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#333', borderRadius: '5px' }}>No Image</div>}
                                                <div>
                                                    <strong>{(type === 'HOTEL' ? hotels : sightseeing).find(i => i.id.toString() === selectedItemId)?.name}</strong><br />
                                                    <small className="text-warning">
                                                        {type === 'HOTEL' ? `₹${(type === 'HOTEL' ? hotels : sightseeing).find(i => i.id.toString() === selectedItemId)?.pricePerDay}/day` : `₹${(type === 'HOTEL' ? hotels : sightseeing).find(i => i.id.toString() === selectedItemId)?.price}`}
                                                    </small>
                                                </div>
                                            </div>
                                        </Col>
                                    </Row>
                                )}

                                <div className="text-end mt-3">
                                    <Button variant="primary" type="submit" disabled={!canBook}>Add Booking</Button>
                                    <small className="ms-3 d-block d-md-inline mt-2 mt-md-0">
                                        Estimated Cost: ₹{
                                            (type === 'HOTEL' && hotels.find(h => h.id.toString() === selectedItemId))
                                                ? (hotels.find(h => h.id.toString() === selectedItemId).pricePerDay * (dateFrom && dateTo ? Math.max(1, Math.ceil(Math.abs(new Date(dateTo) - new Date(dateFrom)) / (1000 * 60 * 60 * 24))) : 0))
                                                : (type === 'SIGHTSEEING' && sightseeing.find(s => s.id.toString() === selectedItemId)?.price) || 0
                                        }
                                    </small>
                                </div>
                            </fieldset>
                        </Form>
                    </div>

                    {/* Booking List */}
                    <div className="glass-card p-4 mb-4">
                        <h4>Current Bookings</h4>
                        {userBookings.length === 0 ? (
                            <p>No bookings yet.</p>
                        ) : (
                            <div className="table-responsive">
                                <table className="table table-dark table-hover mb-0">
                                    <thead>
                                        <tr>
                                            <th>Type</th>
                                            <th>Name</th>
                                            <th>Date</th>
                                            <th>Cost</th>
                                            <th>Status</th>
                                            <th>Action</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {userBookings.map((b, idx) => {
                                            // Determine Status based on Invoice Splits
                                            let badgeClass = 'bg-secondary';
                                            let statusText = 'Pending'; // Default

                                            if (existingInvoice) {
                                                // If the *Invoice* is marked PAID, then all locked items are PAID.
                                                // New items (canDelete) will handle themselves below.
                                                if (existingInvoice.status === 'PAID') {
                                                    badgeClass = 'bg-success';
                                                    statusText = 'Paid';
                                                } else if (existingInvoice.splits && existingInvoice.splits.length > 0) {
                                                    const allPaid = existingInvoice.splits.every(s => s.status === 'PAID');
                                                    const somePaid = existingInvoice.splits.some(s => s.status === 'PAID' || (s.paidAmount && s.paidAmount > 0));

                                                    if (allPaid) {
                                                        badgeClass = 'bg-success';
                                                        statusText = 'Paid';
                                                    } else if (somePaid) {
                                                        badgeClass = 'bg-info text-dark';
                                                        statusText = 'Partially Paid';
                                                    } else {
                                                        badgeClass = 'bg-warning text-dark';
                                                        statusText = 'Pending';
                                                    }
                                                }
                                            } else {
                                                statusText = b.canDelete ? 'Pending' : 'Locked';
                                            }

                                            return (
                                                <tr key={idx}>
                                                    <td><span className={`badge ${b.type === 'HOTEL' ? 'bg-primary' : 'bg-info text-white'}`}>{b.type}</span></td>
                                                    <td>{b.name}</td>
                                                    <td>{b.dateFrom} {b.dateTo ? ` to ${b.dateTo}` : ''}</td>
                                                    <td>₹{b.cost}</td>
                                                    <td>
                                                        {b.canDelete ? (
                                                            <span className="badge bg-warning text-dark">Pending</span>
                                                        ) : (
                                                            <span className={`badge ${badgeClass}`}>{statusText}</span>
                                                        )}
                                                    </td>
                                                    <td>
                                                        {b.canDelete ? (
                                                            <Button variant="danger" size="sm" onClick={() => handleDeleteBooking(b.id, b.type)}>
                                                                <i className="bi bi-trash"></i> Delete
                                                            </Button>
                                                        ) : (
                                                            <span className="text-muted"><small>Locked</small></span>
                                                        )}
                                                    </td>
                                                </tr>
                                            )
                                        })}
                                        <tr className="fw-bold border-top">
                                            <td colSpan="3" className="text-end">Total Estimated Cost:</td>
                                            <td colSpan="2" className="text-success">₹{totalBookingCost}</td>
                                        </tr>
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </div>
                </Col>
            </Row>

            {/* Gallery Modal */}
            <Modal show={showGallery} onHide={() => setShowGallery(false)} size="xl" centered >
                <Modal.Header closeButton style={{ background: '#2c3e50', color: 'white', borderBottom: '1px solid #444' }}>
                    <Modal.Title>Select {type === 'HOTEL' ? 'Hotel' : 'Sightseeing Spot'}</Modal.Title>
                </Modal.Header>
                <Modal.Body style={{ background: '#2c3e50', color: 'white' }}>
                    <Row>
                        {(type === 'HOTEL' ? hotels : sightseeing).length === 0 ? (
                            <p className="text-center">No options available for this location.</p>
                        ) : (
                            (type === 'HOTEL' ? hotels : sightseeing).map(item => (
                                <Col md={4} key={item.id} className="mb-4">
                                    <Card className={`h-100 glass-card p-0 ${selectedItemId === item.id.toString() ? 'border-primary' : ''}`}
                                        style={{ cursor: 'pointer', overflow: 'hidden' }}
                                        onClick={() => {
                                            if (selectedItemId === item.id.toString()) {
                                                setSelectedItemId(''); // Unselect if already selected
                                                setShowGallery(false);
                                            } else {
                                                setSelectedItemId(item.id.toString());
                                                setShowGallery(false);
                                            }
                                        }}>
                                        <div style={{ height: '200px', overflow: 'hidden' }}>
                                            {item.imageUrl ? (
                                                <Card.Img variant="top" src={`http://localhost:8080${encodeURI(item.imageUrl)}`}
                                                    style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                                            ) : (
                                                <div className="d-flex align-items-center justify-content-center h-100 bg-secondary text-white">
                                                    No Image
                                                </div>
                                            )}
                                        </div>
                                        <Card.Body>
                                            <Card.Title>{item.name}</Card.Title>
                                            <Card.Text>
                                                <strong className="text-warning">
                                                    {type === 'HOTEL' ? `₹${item.pricePerDay} / day` : `₹${item.price}`}
                                                </strong>
                                                <br />
                                                {type === 'HOTEL' && <small>{item.address}</small>}
                                            </Card.Text>
                                            <Button
                                                variant={selectedItemId === item.id.toString() ? "danger" : "outline-primary"}
                                                className="w-100"
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    if (selectedItemId === item.id.toString()) {
                                                        setSelectedItemId('');
                                                        setShowGallery(false);
                                                    } else {
                                                        setSelectedItemId(item.id.toString());
                                                        setShowGallery(false);
                                                    }
                                                }}
                                            >
                                                {selectedItemId === item.id.toString() ? "Unselect" : "Select"}
                                            </Button>
                                        </Card.Body>
                                    </Card>
                                </Col>
                            ))
                        )}
                    </Row>
                </Modal.Body>
            </Modal>
        </Container>
    );
};

export default BookingPage;
