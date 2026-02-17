import React, { useState, useEffect } from 'react';
import { Container, Table, Button, Alert, Modal } from 'react-bootstrap';
import { Link, useNavigate } from 'react-router-dom';
import axios from '../utils/axiosConfig';

const AdminUsers = () => {
    const navigate = useNavigate();
    const [users, setUsers] = useState([]);
    const [msg, setMsg] = useState('');
    const [alertVariant, setAlertVariant] = useState('info');

    useEffect(() => {
        fetchUsers();
    }, []);

    const fetchUsers = async () => {
        try {
            const res = await axios.get('/admin/users');
            setUsers(res.data);
        } catch (err) {
            console.error("Error fetching users");
        }
    };

    const toggleBlock = async (userId) => {
        try {
            await axios.put(`/admin/users/${userId}/block`);
            setMsg('User status updated');
            setAlertVariant('success');
            fetchUsers();
            setTimeout(() => setMsg(''), 3000);
        } catch (err) {
            setMsg('Error updating user');
            setAlertVariant('danger');
        }
    };

    const [showStats, setShowStats] = useState(false);
    const [selectedUserStats, setSelectedUserStats] = useState(null);

    const handleViewStats = async (userId) => {
        try {
            const res = await axios.get(`/users/${userId}/stats`);
            setSelectedUserStats(res.data);
            setShowStats(true);
        } catch (err) {
            alert("Error fetching stats.");
        }
    };

    return (
        <Container className="mt-5 pt-5">
            <div className="glass-card p-3 p-md-5">
                <div className="d-flex justify-content-between align-items-center mb-4">
                    <h3 className="mb-0">Manage Users</h3>
                    <Button variant="secondary" onClick={() => navigate(-1)}>Back</Button>
                </div>
                {msg && <Alert variant={alertVariant}>{msg}</Alert>}
                <Table variant="dark" hover responsive>
                    <thead>
                        <tr>
                            <th>ID</th>
                            <th>Name</th>
                            <th>Email</th>
                            <th>Role</th>
                            <th>Status</th>
                            <th>Action</th>
                        </tr>
                    </thead>
                    <tbody>
                        {users.map(user => (
                            <tr key={user.id}>
                                <td>{user.id}</td>
                                <td>{user.name}</td>
                                <td>{user.email}</td>
                                <td>{user.roles && user.roles.some(r => r.name === 'ROLE_ADMIN') ? 'ADMIN' : 'USER'}</td>
                                <td>{user.blocked ? <span className="text-danger">Blocked</span> : <span className="text-success">Active</span>}</td>
                                <td>
                                    {user.roles && !user.roles.some(r => r.name === 'ROLE_ADMIN') && (
                                        <>
                                            <Button variant="info" size="sm" className="me-2" onClick={() => handleViewStats(user.id)} title="Reviews">
                                                <i className="bi bi-star-fill"></i>
                                            </Button>
                                            <Button
                                                variant={user.blocked ? "success" : "danger"}
                                                size="sm"
                                                onClick={() => toggleBlock(user.id)}
                                                className="me-2"
                                                title={user.blocked ? "Unblock" : "Block"}
                                            >
                                                <i className={`bi ${user.blocked ? 'bi-unlock-fill' : 'bi-lock-fill'}`}></i>
                                            </Button>
                                            <Button
                                                variant="danger"
                                                size="sm"
                                                onClick={() => {
                                                    if (window.confirm("Are you sure you want to hard delete this user?")) {
                                                        axios.delete(`/admin/users/${user.id}`)
                                                            .then(() => {
                                                                setMsg("User deleted successfully");
                                                                setAlertVariant("success");
                                                                fetchUsers();
                                                                setTimeout(() => setMsg(''), 3000);
                                                            })
                                                            .catch(err => {
                                                                const errMsg = err.response?.data || "";
                                                                if (errMsg.includes("trip history") || errMsg.includes("Constraint") || typeof errMsg === 'object') {
                                                                    alert("Cannot delete user: They have active trips or past history.");
                                                                } else {
                                                                    alert("Unable to delete user.");
                                                                }
                                                            });
                                                    }
                                                }}
                                                title="Delete"
                                            >
                                                <i className="bi bi-trash"></i>
                                            </Button>
                                        </>
                                    )}
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </Table>

                {/* Organizer Stats Modal */}
                <Modal show={showStats} onHide={() => setShowStats(false)} size="lg" centered contentClassName="text-dark">
                    <Modal.Header closeButton>
                        <Modal.Title>Organizer Profile: {selectedUserStats?.organizerName}</Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        {selectedUserStats ? (
                            <>
                                <div className="d-flex justify-content-around mb-4">
                                    <div className="text-center">
                                        <h3>{selectedUserStats.totalTrips}</h3>
                                        <p>Trips Organized</p>
                                    </div>
                                    <div className="text-center">
                                        <h3>{selectedUserStats.avgRating} <span className="text-warning">★</span></h3>
                                        <p>Average Rating</p>
                                    </div>
                                </div>

                                <h5 className="mb-3">Reviews from Travelers</h5>
                                {selectedUserStats.reviews && selectedUserStats.reviews.length > 0 ? (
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
                                                {selectedUserStats.reviews.map((rev, idx) => (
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
                        ) : (
                            <p className="text-center">Loading...</p>
                        )}
                    </Modal.Body>
                    <Modal.Footer>
                        <Button variant="secondary" onClick={() => setShowStats(false)}>Close</Button>
                    </Modal.Footer>
                </Modal>
            </div>
        </Container>
    );
};

export default AdminUsers;
