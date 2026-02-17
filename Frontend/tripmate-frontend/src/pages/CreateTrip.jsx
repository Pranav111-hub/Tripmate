
import React, { useState, useContext, useEffect } from 'react';
import { Container, Form, Button, Row, Col, Alert } from 'react-bootstrap';
import { useNavigate } from 'react-router-dom';
import tripService from '../services/tripService';
import axios from '../utils/axiosConfig';
import { AuthContext } from '../context/AuthContext';

const CreateTrip = () => {
    const navigate = useNavigate();
    const { user } = useContext(AuthContext);
    const [locations, setLocations] = useState([]); // Fetch from admin locations
    const [formData, setFormData] = useState({
        locationId: '',
        startDate: '',
        endDate: '',
        budget: '',
        requiredPersons: ''
    });
    const [error, setError] = useState('');

    const maxDate = `${new Date().getFullYear()}-12-31`;

    useEffect(() => {
        // Mock fetch locations or actual API call if admin controller has endpoint public/user accessible
        // For now, hardcoding or assuming endpoint exists
        axios.get('/trips/locations').then(res => setLocations(res.data)).catch(err => { });
    }, []);

    const handleChange = (e) => setFormData({ ...formData, [e.target.name]: e.target.value });

    const handleSubmit = async (e) => {
        e.preventDefault();
        try {
            await tripService.createTrip({
                ...formData,
                organizerId: user.id // In real app, backend extracts from token, but passing for now as per DTO
            });
            navigate('/dashboard');
        } catch (err) {
            let errorMsg = "Failed to create trip. Please try again.";

            if (err.response?.data?.message) {
                errorMsg = err.response.data.message;
            } else if (typeof err.response?.data === 'string') {
                errorMsg = err.response.data;
            }

            // Sanitize technical errors
            if (errorMsg.includes("JSON parse") || errorMsg.includes("deserialize")) {
                errorMsg = "Invalid Date Input. Please check your dates.";
            } else if (errorMsg.includes("Constraint") || errorMsg.includes("already")) {
                errorMsg = "You already have a trip scheduled for these dates.";
            }

            setError(errorMsg);
            setTimeout(() => setError(''), 4000);
        }
    };

    return (
        <Container className="mt-5 pt-5">
            <div className="d-flex justify-content-between align-items-center mb-4">
                <h2 className="mb-0 text-white">Organize a Trip</h2>
                <Button variant="secondary" onClick={() => navigate(-1)}>Back</Button>
            </div>
            <Row className="justify-content-center">
                <Col md={8} lg={6}>
                    <div className="glass-card p-5">
                        <h2 className="text-center mb-4">Plan a New Trip</h2>
                        {error && <Alert variant="danger">{error}</Alert>}
                        <Form onSubmit={handleSubmit}>
                            <Form.Group className="mb-3">
                                <Form.Label>Destination</Form.Label>
                                <Form.Select name="locationId" onChange={handleChange} required>
                                    <option value="">Select Location</option>
                                    {locations.map(loc => (
                                        <option key={loc.id} value={loc.id}>{loc.name}</option>
                                    ))}
                                </Form.Select>
                            </Form.Group>
                            <Form.Group className="mb-3">
                                <Form.Label>Start Date</Form.Label>
                                <Form.Control type="date" name="startDate" onChange={handleChange} required min={new Date().toISOString().split('T')[0]} max={maxDate} />
                            </Form.Group>
                            <Form.Group className="mb-3">
                                <Form.Label>End Date</Form.Label>
                                <Form.Control type="date" name="endDate" onChange={handleChange} required min={formData.startDate} max={maxDate} />
                            </Form.Group>
                            <Form.Group className="mb-3">
                                <Form.Label>Budget (Per Person) - Minimum ₹1000</Form.Label>
                                <Form.Control type="number" name="budget" onChange={handleChange} required min="1000" />
                                <Form.Text className="text-muted">Minimum budget required is ₹1000</Form.Text>
                            </Form.Group>
                            <Form.Group className="mb-4">
                                <Form.Label>Required Persons (Minimum 1)</Form.Label>
                                <Form.Control type="number" name="requiredPersons" onChange={handleChange} required min="1" />
                                <Form.Text className="text-muted">At least 1 person required</Form.Text>
                            </Form.Group>
                            <Button variant="success" type="submit" className="w-100">Create Trip</Button>
                        </Form>
                    </div>
                </Col>
            </Row>
        </Container>
    );
};

export default CreateTrip;
