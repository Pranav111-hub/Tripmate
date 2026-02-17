import React, { useState, useEffect } from 'react';
import { Container, Button, Row, Col, Card } from 'react-bootstrap';
import { Link } from 'react-router-dom';
import axios from '../utils/axiosConfig';

const AdminDashboard = () => {
    const [stats, setStats] = useState({ totalUsers: 0, totalTrips: 0, totalRevenue: 0 });

    useEffect(() => {
        axios.get('/admin/stats').then(res => setStats(res.data)).catch(console.error);
    }, []);

    return (
        <Container className="mt-5 pt-5">
            <h2 className="mb-4">Admin Dashboard</h2>

            {/* Stats Widgets */}
            <Row className="mb-4">
                <Col md={4}>
                    <Card className="glass-card p-3 text-center mb-3 text-white bg-primary bg-gradient">
                        <h3>{stats.totalUsers}</h3>
                        <p>Total Users</p>
                    </Card>
                </Col>
                <Col md={4}>
                    <Card className="glass-card p-3 text-center mb-3 text-white bg-success bg-gradient">
                        <h3>{stats.totalTrips}</h3>
                        <p>Total Trips</p>
                    </Card>
                </Col>
                <Col md={4}>
                    <Card className="glass-card p-3 text-center mb-3 text-white bg-warning bg-gradient">
                        <h3>₹{stats.totalRevenue}</h3>
                        <p>Total Revenue</p>
                    </Card>
                </Col>
            </Row>

            {/* Quick Actions */}
            <h3 className="mb-3">Quick Actions</h3>
            <Row>
                <Col md={3}>
                    <Card className="glass-card p-3 mb-3 text-center">
                        <Card.Title>Users</Card.Title>
                        <Button as={Link} to="/admin/users" variant="primary" className="w-100">Manage Users</Button>
                    </Card>
                </Col>
                <Col md={3}>
                    <Card className="glass-card p-3 mb-3 text-center">
                        <Card.Title>Trips</Card.Title>
                        <Button as={Link} to="/admin/trips" variant="primary" className="w-100">Manage Trips</Button>
                    </Card>
                </Col>
                <Col md={3}>
                    <Card className="glass-card p-3 mb-3 text-center">
                        <Card.Title>Locations</Card.Title>
                        <Button as={Link} to="/admin/locations" variant="primary" className="w-100">Add Location</Button>
                    </Card>
                </Col>
                <Col md={3}>
                    <Card className="glass-card p-3 mb-3 text-center">
                        <Card.Title>Resources</Card.Title>
                        <Button as={Link} to="/admin/resources" variant="primary" className="w-100">Hotels & Services</Button>
                    </Card>
                </Col>
            </Row>
        </Container>
    );
};

export default AdminDashboard;
