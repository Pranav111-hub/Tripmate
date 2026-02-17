import React, { useState } from 'react';
import { Container, Button, Form, Table, Alert, Card, Row, Col } from 'react-bootstrap';
import { useNavigate } from 'react-router-dom';
import axios from '../utils/axiosConfig';

const AdminLocations = () => {
    const navigate = useNavigate();
    const [locations, setLocations] = useState([]);
    const [location, setLocation] = useState({ name: '', description: '', imageUrl: '' });

    // Separate states for separate sections
    const [addMsg, setAddMsg] = useState({ text: '', variant: 'info' });
    const [delMsg, setDelMsg] = useState({ text: '', variant: 'info' });
    const [fileKey, setFileKey] = useState(Date.now());

    const fetchLocations = async () => {
        try {
            const res = await axios.get('/admin/locations');
            setLocations(res.data);
        } catch (err) {
            console.error(err);
        }
    };

    React.useEffect(() => {
        fetchLocations();
    }, []);

    const handleSubmit = async (e) => {
        e.preventDefault();

        // Manual Validation
        if (!location.name || !location.description || !location.image) {
            setAddMsg({ text: 'All fields (Name, Description, Image) are required.', variant: 'danger' });
            setTimeout(() => setAddMsg({ text: '', variant: 'info' }), 3000);
            return;
        }

        try {
            const formData = new FormData();
            formData.append('name', location.name);
            formData.append('description', location.description);
            if (location.image) {
                formData.append('image', location.image);
            }

            await axios.post('/admin/locations', formData, {
                headers: { 'Content-Type': 'multipart/form-data' }
            });
            setAddMsg({ text: 'Location added successfully', variant: 'success' });
            setLocation({ name: '', description: '', imageUrl: '', image: null });
            setFileKey(Date.now());
            fetchLocations();
            setTimeout(() => setAddMsg({ text: '', variant: 'info' }), 3000);
        } catch (err) {
            setAddMsg({ text: 'Error adding location', variant: 'danger' });
            setTimeout(() => setAddMsg({ text: '', variant: 'info' }), 3000);
        }
    };

    const handleDelete = async (id) => {
        if (!window.confirm("Are you sure you want to delete this location?")) return;
        try {
            await axios.delete(`/admin/locations/${id}`);
            setDelMsg({ text: 'Location deleted successfully', variant: 'success' });
            fetchLocations();
            setTimeout(() => setDelMsg({ text: '', variant: 'info' }), 3000);
        } catch (err) {
            let errorText = "Unable to delete location.";
            const raw = err.response?.data;
            if (raw && typeof raw === 'string') {
                if (raw.includes("registered hotels") || raw.includes("sightseeing spots") || raw.includes("active trips") || raw.includes("Trip is on going")) {
                    errorText = raw; // Keep custom backend messages as they are readable
                } else if (raw.includes("Constraint")) {
                    errorText = "Cannot delete: This location is being used by existing trips or resources.";
                }
            }
            setDelMsg({ text: errorText, variant: 'danger' });
            setTimeout(() => setDelMsg({ text: '', variant: 'info' }), 3000);
        }
    };

    return (
        <Container className="mt-5 pt-5">
            <div className="d-flex justify-content-between align-items-center mb-4">
                <h3 className="mb-0">Manage Locations</h3>
                <Button variant="secondary" onClick={() => navigate(-1)}>Back</Button>
            </div>
            <Row>
                <Col md={6}>
                    <div className="glass-card p-3 p-md-5">
                        <h3>Add New Location</h3>
                        {addMsg.text && <Alert variant={addMsg.variant}>{addMsg.text}</Alert>}
                        <Form onSubmit={handleSubmit}>
                            <Form.Group className="mb-3">
                                <Form.Label>Location Name</Form.Label>
                                <Form.Control type="text" value={location.name} onChange={e => setLocation({ ...location, name: e.target.value })} required />
                            </Form.Group>
                            <Form.Group className="mb-3">
                                <Form.Label>Description</Form.Label>
                                <Form.Control as="textarea" value={location.description} onChange={e => setLocation({ ...location, description: e.target.value })} required />
                            </Form.Group>
                            <Form.Group className="mb-3">
                                <Form.Control type="file" key={fileKey} onChange={e => setLocation({ ...location, image: e.target.files[0] })} required />
                            </Form.Group>
                            <Button variant="primary" type="submit">Add Location</Button>
                        </Form>
                    </div>
                </Col>
                <Col md={6}>
                    <div className="glass-card p-3 p-md-5">
                        <h3>Existing Locations</h3>
                        {delMsg.text && <Alert variant={delMsg.variant}>{delMsg.text}</Alert>}
                        <div style={{ maxHeight: '500px', overflowY: 'auto' }}>
                            {locations.length === 0 ? <p>No locations found.</p> : (
                                <ul className="list-group">
                                    {locations.map(loc => (
                                        <li key={loc.id} className={`list-group-item d-flex justify-content-between align-items-center mb-2 ${loc.imageUrl ? 'bg-image-clean' : 'bg-transparent text-white border-white'}`}
                                            style={{
                                                backgroundImage: loc.imageUrl ? `url("http://localhost:8080${encodeURI(loc.imageUrl)}")` : 'none',
                                                backgroundSize: 'cover',
                                                backgroundPosition: 'center',
                                                borderRadius: '10px'
                                            }}>
                                            <span>
                                                <strong>{loc.name}</strong>
                                                <br />
                                                <small className="text-white-50">{loc.description}</small>
                                            </span>
                                            <Button variant="danger" size="sm" onClick={() => handleDelete(loc.id)} title="Delete">
                                                <i className="bi bi-trash"></i>
                                            </Button>
                                        </li>
                                    ))}
                                </ul>
                            )}
                        </div>
                    </div>
                </Col>
            </Row>
        </Container>
    );
};

export default AdminLocations;
