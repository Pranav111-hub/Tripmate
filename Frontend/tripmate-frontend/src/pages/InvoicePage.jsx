import React, { useState, useEffect, useContext } from 'react';
import { Container, Button, Card, Row, Col, Alert, Spinner, Modal, Form } from 'react-bootstrap';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import axios from '../utils/axiosConfig';
import { createOrder, verifyPayment } from '../services/razorpayService';
import { toast } from 'react-toastify';

const InvoicePage = () => {
    const { tripId } = useParams();
    const navigate = useNavigate();
    const { user } = useContext(AuthContext);
    const [invoice, setInvoice] = useState(null);
    const [trip, setTrip] = useState(null);
    const [bookings, setBookings] = useState([]);
    const [msg, setMsg] = useState('');
    const [alertVariant, setAlertVariant] = useState('info');
    const [loading, setLoading] = useState(true);

    // Razorpay Payment State
    const [paymentProcessing, setPaymentProcessing] = useState(false);
    const [paymentSuccess, setPaymentSuccess] = useState(false);
    const [showSuccessModal, setShowSuccessModal] = useState(false);

    useEffect(() => {
        const fetchData = async () => {
            try {
                // Try to get existing invoice first
                const res = await axios.get(`/invoices/trip/${tripId}`);
                if (res.data) {
                    setInvoice(res.data);
                }

                // Fetch Trip Details (to know organizer)
                const tripRes = await axios.get(`/trips/${tripId}`);
                setTrip(tripRes.data);

                // Fetch bookings
                const bookRes = await axios.get(`/bookings/${tripId}`);
                if (Array.isArray(bookRes.data)) {
                    setBookings(bookRes.data);
                } else {
                    setBookings([]);
                }

            } catch (err) {
                // Not found is fine, we wait for generate
            } finally {
                setLoading(false);
            }
        };
        fetchData();
    }, [tripId]);

    const refreshData = async () => {
        try {
            const res = await axios.get(`/invoices/trip/${tripId}`);
            setInvoice(res.data);
            const tripRes = await axios.get(`/trips/${tripId}`);
            setTrip(tripRes.data);
        } catch (e) { }
    };

    const handleGenerate = async () => {
        try {
            setLoading(true);
            const res = await axios.post(`/invoices/${tripId}/generate`);
            setInvoice(res.data);
            setMsg('Invoice Generated Successfully');
            setAlertVariant('success');

            // Refresh bookings and trip status
            const bookRes = await axios.get(`/bookings/${tripId}`);
            setBookings(bookRes.data);
            refreshData();
        } catch (err) {
            const raw = err.response?.data?.message || err.response?.data;
            if (raw && raw.includes("not finalized")) {
                setMsg('Cannot generate invoice: Bookings are not finalized by organizer yet.');
            } else {
                setMsg('Unable to generate invoice at this time.');
            }
            setAlertVariant('danger');
        } finally {
            setLoading(false);
        }
    };

    const handleMailAll = async () => {
        if (!invoice) return;
        try {
            await axios.post(`/invoices/${invoice.id}/mail`);
            setMsg('Invoice Mailed to all participants');
            setAlertVariant('success');
            refreshData();
        } catch (err) {
            setMsg('Error mailing invoice: ' + (err.response?.data?.message || err.message));
            setAlertVariant('danger');
        }
    };

    const handleMailOne = async (userId) => {
        if (!invoice) return;
        try {
            await axios.post(`/invoices/${invoice.id}/mail/${userId}`);
            setMsg('Invoice Mailed to user');
            setAlertVariant('success');
            refreshData();
        } catch (err) {
            setMsg('Error mailing invoice: ' + (err.response?.data?.message || err.message));
            setAlertVariant('danger');
        }
    };

    const handleDownloadPdf = async () => {
        if (!invoice) return;
        try {
            const res = await axios.get(`/invoices/trip/${tripId}/pdf`, {
                responseType: 'blob'
            });
            const url = window.URL.createObjectURL(new Blob([res.data]));
            const link = document.createElement('a');
            link.href = url;
            link.setAttribute('download', `invoice_${tripId}.pdf`);
            document.body.appendChild(link);
            link.click();
            link.parentNode.removeChild(link);
        } catch (err) {
            toast.error("Error downloading PDF");
        }
    };

    useEffect(() => {
        if (msg && alertVariant === 'success') {
            const timer = setTimeout(() => {
                setMsg('');
            }, 3000); // Auto-dismiss success messages after 3 seconds
            return () => clearTimeout(timer);
        }
    }, [msg, alertVariant]);

    // ========== RAZORPAY PAYMENT ==========

    const initiatePayment = async (splitId) => {
        const split = invoice?.splits?.find(s => s.id === splitId);
        if (!split) return;

        const amountToPay = split.amount - (split.paidAmount || 0);
        if (amountToPay <= 0) {
            toast.info("Already fully paid");
            return;
        }

        setPaymentProcessing(true);

        try {
            // Step 1: Create Razorpay Order via backend
            const res = await createOrder(splitId, amountToPay);
            const { orderId, amount, currency, keyId } = res.data;

            // Step 2: Open Razorpay Checkout
            const options = {
                key: keyId,
                amount: amount,
                currency: currency,
                name: 'TripMate',
                description: `Payment for Trip - ${invoice.tripLocationName || 'Adventure Trip'}`,
                order_id: orderId,
                handler: async function (response) {
                    // Step 3: Verify payment on backend
                    try {
                        await verifyPayment({
                            razorpayOrderId: response.razorpay_order_id,
                            razorpayPaymentId: response.razorpay_payment_id,
                            razorpaySignature: response.razorpay_signature,
                            splitId: splitId
                        });

                        // Step 4: Show success
                        setPaymentProcessing(false);
                        setPaymentSuccess(true);
                        setShowSuccessModal(true);

                        // Update local state immediately
                        setInvoice(prev => ({
                            ...prev,
                            splits: prev.splits.map(s =>
                                s.id === splitId ? { ...s, status: 'PAID' } : s
                            )
                        }));

                        toast.success('Payment Successful!');

                        // Auto-close and refresh after 2 seconds
                        setTimeout(() => {
                            setShowSuccessModal(false);
                            setPaymentSuccess(false);
                            refreshData();
                        }, 2500);

                    } catch (verifyErr) {
                        setPaymentProcessing(false);
                        toast.error('Payment verification failed. Contact support.');
                    }
                },
                modal: {
                    ondismiss: function () {
                        setPaymentProcessing(false);
                        toast.info('Payment cancelled');
                    }
                },
                prefill: {
                    name: user?.name || user?.sub || '',
                    email: user?.email || ''
                },
                theme: {
                    color: '#0d6efd'
                },
                notes: {
                    splitId: splitId.toString(),
                    tripId: tripId
                }
            };

            const rzp = new window.Razorpay(options);

            rzp.on('payment.failed', function (response) {
                setPaymentProcessing(false);
                toast.error('Payment Failed: ' + (response.error?.description || 'Unknown error'));
            });

            rzp.open();

        } catch (err) {
            setPaymentProcessing(false);
            toast.error('Error initiating payment: ' + (err.response?.data?.message || err.message));
        }
    };

    const isOrganizer = user && (
        (invoice && (user.id === invoice.organizerId || user.userId === invoice.organizerId)) ||
        (trip && (user.id === (trip.organizer?.id || trip.organizerId) || user.userId === (trip.organizer?.id || trip.organizerId)))
    );

    return (
        <Container className="mt-5 pt-5">
            <div className="row justify-content-center">
                <div className="col-xxl-10">
                    <div className="glass-card p-4 p-md-5">
                        <div className="d-flex flex-column flex-md-row justify-content-between align-items-center mb-4">
                            <h2>Trip Invoice</h2>
                            <div>
                                {invoice && (
                                    <Button variant="info" onClick={handleDownloadPdf} className="me-2 text-white">
                                        <i className="bi bi-file-earmark-pdf-fill me-2"></i>Download PDF
                                    </Button>
                                )}
                                {isOrganizer && (
                                    <Button variant="secondary" as={Link} to={`/trip/${tripId}/bookings`} className="me-2">Back to Bookings</Button>
                                )}
                                <Button variant="secondary" as={Link} to={user && user.role === 'ROLE_ADMIN' ? "/admin-dashboard" : "/dashboard"}>Back to Dashboard</Button>
                            </div>
                        </div>

                        {msg && <Alert variant={alertVariant} onClose={() => setMsg('')} dismissible>{msg}</Alert>}

                        {!invoice ? (
                            <div className="text-center py-5">
                                <p className="lead">No invoice generated yet.</p>
                                {isOrganizer && (
                                    <Button variant="primary" size="lg" onClick={handleGenerate}>Generate Invoice</Button>
                                )}
                            </div>
                        ) : (
                            <div className="invoice-container">
                                <div className="text-center mb-5 border-bottom pb-4">
                                    <h1 className="display-4 fw-bold text-primary">INVOICE</h1>
                                    <p className="fs-5">Trip: <strong>{invoice.tripLocationName || "Adventure Trip"}</strong></p>

                                    {/* Trip Summary Added Here */}
                                    <div className="row justify-content-center mt-3">
                                        <div className="col-auto">
                                            <div className="border rounded p-3 text-white">
                                                <strong>Total Participants:</strong> {invoice.splits?.length || 0}
                                            </div>
                                        </div>
                                        <div className="col-auto">
                                            <div className="border rounded p-3 text-white">
                                                <strong>Est. Share/Person:</strong>
                                                <span className="text-success fw-bold ms-2">
                                                    ₹{invoice.splits?.length > 0 ? (invoice.totalAmount / invoice.splits.length).toFixed(2) : 0}
                                                </span>
                                            </div>
                                        </div>
                                    </div>

                                    <h3 className="mt-4">Total Amount: <span className="text-success">₹{invoice.totalAmount}</span></h3>
                                    {invoice.status === 'PAID' && <h2 className="text-success mt-2">PAID IN FULL</h2>}
                                    {invoice.status === 'PARTIAL_PAID' && <h2 className="text-warning mt-2">PARTIALLY PAID</h2>}
                                </div>

                                {/* Travellers List from Invoice Splits */}
                                <div className="mb-5">
                                    <h4 className="mb-3 text-center">Travellers</h4>
                                    <Row className="justify-content-center">
                                        <Col md={8}>
                                            <ul className="list-group">
                                                {invoice.splits?.length === 0 ? (
                                                    <p className="text-center">No travellers found in invoice. Try regenerating.</p>
                                                ) : (
                                                    invoice.splits?.map(split => (
                                                        <li key={split.id} className="list-group-item d-flex justify-content-between align-items-center">
                                                            <div>
                                                                <span className="fw-bold">{split.user?.name || split.userName}</span>
                                                                <small className="d-block">{split.user?.email || split.userEmail || "No Email"}</small>
                                                            </div>
                                                            <span className={`badge ${split.userId === (invoice.organizerId || -1) ? 'bg-success' : 'bg-primary'}`}>
                                                                {split.userId === (invoice.organizerId || -1) ? 'Organizer' : 'Traveller'}
                                                            </span>
                                                        </li>
                                                    ))
                                                )}
                                            </ul>
                                        </Col>
                                    </Row>
                                </div>

                                {/* Booked Items List */}
                                <div className="mb-5">
                                    <h4 className="mb-3 text-center">Booked Services</h4>
                                    {bookings && bookings.length === 0 ? (
                                        <p className="text-center">No bookings found for this trip.</p>
                                    ) : (
                                        <Row className="justify-content-center">
                                            <Col md={10}>
                                                <div className="table-responsive">
                                                    <table className="table table-bordered text-white">
                                                        <thead>
                                                            <tr>
                                                                <th>Type</th>
                                                                <th>Service Name</th>
                                                                <th>Date</th>
                                                                <th className="text-end">Cost</th>
                                                            </tr>
                                                        </thead>
                                                        <tbody>
                                                            {Array.isArray(bookings) && bookings.map((b, idx) => (
                                                                <tr key={idx}>
                                                                    <td><span className={`badge ${b.type === 'HOTEL' ? 'bg-primary' : 'bg-secondary'}`}>{b.type}</span></td>
                                                                    <td>{b.name}</td>
                                                                    <td>{b.dateFrom} {b.dateTo ? ` to ${b.dateTo}` : ''}</td>
                                                                    <td className="text-end">₹{b.cost}</td>
                                                                </tr>
                                                            ))}
                                                            <tr className="table-active fw-bold">
                                                                <td colSpan="3" className="text-end">Total</td>
                                                                <td className="text-end text-success">₹{invoice.totalAmount}</td>
                                                            </tr>
                                                        </tbody>
                                                    </table>
                                                </div>
                                            </Col>
                                        </Row>
                                    )}
                                </div>

                                <h4 className="mb-4 text-center">Split Details & Payment</h4>
                                <Row className="g-4 justify-content-center">
                                    {invoice.splits?.map(split => (
                                        <Col md={6} lg={4} key={split.id}>
                                            <div className="p-4 rounded-3 shadow-sm text-white h-100 d-flex flex-column glass-panel">
                                                <div className="mb-3 text-center border-bottom pb-3">
                                                    <h5 className="fw-bold mb-1">{split.user?.name || split.userName}</h5>
                                                    <small>{split.user?.email || split.userEmail || "No Email"}</small>
                                                </div>
                                                <div className="text-center mb-4 flex-grow-1">
                                                    <h6 className="text-uppercase text-secondary mb-1">Total Share</h6>
                                                    <h2 className="fw-bold text-white mb-2">₹{split.amount?.toFixed(2)}</h2>

                                                    {(split.paidAmount || 0) > 0 && (
                                                        <div className="mb-2">
                                                            <div className="d-flex justify-content-between px-4 text-white-50 small">
                                                                <span>Paid:</span>
                                                                <span className="text-success">₹{split.paidAmount.toFixed(2)}</span>
                                                            </div>
                                                            <div className="d-flex justify-content-between px-4 text-white small fw-bold">
                                                                <span>Due:</span>
                                                                <span className="text-warning">₹{(split.amount - (split.paidAmount || 0)).toFixed(2)}</span>
                                                            </div>
                                                        </div>
                                                    )}

                                                    <span className={`badge ${split.status === 'PAID' ? 'bg-success' : 'bg-warning text-dark'} mt-2`}>
                                                        {split.status === 'PENDING' && (split.paidAmount || 0) > 0 ? 'PARTIAL' : split.status}
                                                    </span>
                                                </div>
                                                {/* Action Buttons */}
                                                <div className="mt-auto d-grid gap-2">
                                                    {split.status !== 'PAID' && (split.userId === user?.id || split.userId === user?.userId) && (split.amount - (split.paidAmount || 0) > 0.01) && (
                                                        <Button
                                                            variant="success"
                                                            size="sm"
                                                            onClick={() => initiatePayment(split.id)}
                                                            disabled={paymentProcessing}
                                                        >
                                                            {paymentProcessing ? (
                                                                <><Spinner size="sm" className="me-2" />Processing...</>
                                                            ) : (
                                                                <><i className="bi bi-credit-card-fill me-2"></i> {(split.paidAmount || 0) > 0 ? "Pay Difference" : "Pay Now"}</>
                                                            )}
                                                        </Button>
                                                    )}
                                                    {isOrganizer && (
                                                        <Button
                                                            variant="outline-primary"
                                                            size="sm"
                                                            onClick={() => handleMailOne(split.user?.id || split.userId)}
                                                        >
                                                            <i className="bi bi-envelope-fill me-2"></i> Mail Invoice
                                                        </Button>
                                                    )}
                                                </div>
                                            </div>
                                        </Col>
                                    ))}
                                </Row>

                                {isOrganizer && (
                                    <div className="d-grid gap-2 d-md-flex justify-content-md-center mt-5 pt-4 border-top">
                                        <Button variant="success" size="lg" className="px-5" onClick={handleMailAll}>
                                            <i className="bi bi-envelope-at-fill me-2"></i> Mail to All
                                        </Button>
                                    </div>
                                )}
                            </div>
                        )}
                    </div>
                </div>
            </div>

            {/* Payment Success Modal */}
            <Modal show={showSuccessModal} centered backdrop="static" keyboard={false}>
                <Modal.Body className="p-5 text-center">
                    <div className="check-animation mb-3">
                        <svg className="check-animation__circle" viewBox="0 0 52 52">
                            <circle cx="26" cy="26" r="25" fill="none" />
                        </svg>
                        <svg className="check-animation__check" viewBox="0 0 52 52">
                            <path fill="none" d="M14.1 27.2l7.1 7.2 16.7-16.8" />
                        </svg>
                    </div>
                    <h3 className="text-success mt-3">Payment Successful!</h3>
                    <p className="text-white">Your payment has been verified securely via Razorpay.</p>
                </Modal.Body>
            </Modal>
        </Container>
    );
};

export default InvoicePage;
