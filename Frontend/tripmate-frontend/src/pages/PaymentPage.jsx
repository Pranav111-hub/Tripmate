import React, { useEffect, useState, useContext } from 'react';
import { Container, Table, Spinner, Alert, Badge, Button } from 'react-bootstrap';
import { useNavigate } from 'react-router-dom';
import axios from '../utils/axiosConfig';
import { AuthContext } from '../context/AuthContext';

const PaymentPage = () => {
    const { user } = useContext(AuthContext);
    const [payments, setPayments] = useState([]);
    const [loading, setLoading] = useState(true);
    const navigate = useNavigate();

    useEffect(() => {
        const fetchPayments = async () => {
            try {
                const res = await axios.get('/payments/my');
                setPayments(res.data);
            } catch (err) {

                console.error("Error fetching payments");
                // Silent fail or show empty
            } finally {
                setLoading(false);
            }
        };
        fetchPayments();
    }, []);

    if (loading) return <div className="text-center mt-5 pt-5"><Spinner animation="border" variant="light" /></div>;

    return (
        <Container className="mt-5 pt-5">
            <div className="d-flex justify-content-end mb-3">
                <Button variant="secondary" onClick={() => navigate(-1)}>Back</Button>
            </div>
            <div className="row justify-content-center">
                <div className="col-lg-10">
                    <div className="glass-card p-4 p-md-5">
                        <h2 className="mb-4 text-white">Payment History</h2>
                        {payments.length === 0 ? (
                            <Alert variant="info">No payment history found.</Alert>
                        ) : (
                            <Table hover responsive className="text-white">
                                <thead>
                                    <tr>
                                        <th>Date</th>
                                        <th>Trip</th>
                                        <th>Amount</th>
                                        <th>Status</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {payments.map(p => (
                                        <tr key={p.id}>
                                            <td>{new Date(p.paymentDate).toLocaleDateString()} {new Date(p.paymentDate).toLocaleTimeString()}</td>
                                            <td>{p.trip?.location?.name || "Unknown Trip"}</td>
                                            <td className="fw-bold">₹{p.amount}</td>
                                            <td>
                                                <Badge bg={p.status === 'SUCCESS' ? 'success' : 'danger'}>
                                                    {p.status}
                                                </Badge>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </Table>
                        )}
                    </div>
                </div>
            </div>
        </Container>
    );
};

export default PaymentPage;
