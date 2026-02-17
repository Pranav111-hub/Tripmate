import React, { useState, useEffect } from 'react';
import { Container, Row, Col, Form, Button, Alert, Tab, Tabs } from 'react-bootstrap';
import { useNavigate } from 'react-router-dom';
import axios from '../utils/axiosConfig';

const AdminResources = () => {
    const navigate = useNavigate();
    const [locations, setLocations] = useState([]);
    const [msg, setMsg] = useState('');
    const [alertVariant, setAlertVariant] = useState('info');

    // Hotel Form State
    const [hotel, setHotel] = useState({ name: '', address: '', pricePerDay: '', locationId: '', image: null });
    const [hotelsList, setHotelsList] = useState([]);
    const [hotelFileKey, setHotelFileKey] = useState(Date.now());

    // Sightseeing Form State
    const [sightseeing, setSightseeing] = useState({ name: '', price: '', locationId: '', image: null });
    const [sightseeingList, setSightseeingList] = useState([]);
    const [sightseeingFileKey, setSightseeingFileKey] = useState(Date.now());

    const fetchResources = () => {
        axios.get('/admin/locations').then(res => setLocations(res.data)).catch(console.error);
        axios.get('/admin/hotels').then(res => setHotelsList(res.data)).catch(console.error);
        axios.get('/admin/sightseeing').then(res => setSightseeingList(res.data)).catch(console.error);
    };

    useEffect(() => {
        fetchResources();
    }, []);

    const handleAddHotel = async (e) => {
        e.preventDefault();
        if (hotel.pricePerDay < 2000) {
            setMsg('Price must be at least 2000');
            setAlertVariant('danger');
            setTimeout(() => setMsg(''), 3000);
            return;
        }
        if (!hotel.image) {
            setMsg('Please select an image for the hotel');
            setAlertVariant('danger');
            setTimeout(() => setMsg(''), 3000);
            return;
        }

        const formData = new FormData();
        formData.append('name', hotel.name);
        formData.append('address', hotel.address);
        formData.append('pricePerDay', hotel.pricePerDay);
        formData.append('locationId', hotel.locationId);
        formData.append('image', hotel.image);

        try {
            await axios.post('/admin/hotels', formData, {
                headers: { 'Content-Type': 'multipart/form-data' }
            });
            setMsg('Hotel added successfully');
            setAlertVariant('success');
            setHotel({ name: '', address: '', pricePerDay: '', locationId: '', image: null });
            setHotelFileKey(Date.now()); // Reset File Input
            fetchResources();
            setTimeout(() => setMsg(''), 3000);
        } catch (err) {
            setMsg('Unable to add hotel. Please check details.');
            setAlertVariant('danger');
            setTimeout(() => setMsg(''), 3000);
        }
    };

    const handleAddSightseeing = async (e) => {
        e.preventDefault();
        if (sightseeing.price < 150) {
            setMsg('Cost must be at least 150');
            setAlertVariant('danger');
            setTimeout(() => setMsg(''), 3000);
            return;
        }
        if (!sightseeing.image) {
            setMsg('Please select an image for the sightseeing spot');
            setAlertVariant('danger');
            setTimeout(() => setMsg(''), 3000);
            return;
        }

        const formData = new FormData();
        formData.append('name', sightseeing.name);
        formData.append('price', sightseeing.price);
        formData.append('locationId', sightseeing.locationId);
        formData.append('image', sightseeing.image);

        try {
            await axios.post('/admin/sightseeing', formData, {
                headers: { 'Content-Type': 'multipart/form-data' }
            });
            setMsg('Sightseeing added successfully');
            setAlertVariant('success');
            setSightseeing({ name: '', price: '', locationId: '', image: null });
            setSightseeingFileKey(Date.now()); // Reset File Input
            fetchResources();
            setTimeout(() => setMsg(''), 3000);
        } catch (err) {

            setMsg('Unable to add sightseeing option. Check details.');
            setAlertVariant('danger');
            setTimeout(() => setMsg(''), 3000);
        }
    };

    const handleDeleteHotel = async (id) => {
        if (!window.confirm("Are you sure? This will permanently delete the hotel.")) return;
        try {
            await axios.delete(`/admin/hotels/${id}`);
            setMsg('Hotel deleted successfully');
            setAlertVariant('success');
            fetchResources();
            setTimeout(() => setMsg(''), 3000);
        } catch (err) {
            let msg = 'Unable to delete hotel.';
            const raw = err.response?.data;
            if (raw && (raw.includes("Constraint") || raw.includes("bookings"))) {
                msg = "Cannot delete: Hotel is linked to existing bookings.";
            }
            setMsg(msg);
            setAlertVariant('danger');
            setTimeout(() => setMsg(''), 3000);
        }
    };

    const handleDeleteSightseeing = async (id) => {
        if (!window.confirm("Are you sure? This will permanently delete the sightseeing option.")) return;
        try {
            await axios.delete(`/admin/sightseeing/${id}`);
            setMsg('Sightseeing deleted successfully');
            setAlertVariant('success');
            fetchResources();
            setTimeout(() => setMsg(''), 3000);
        } catch (err) {

            let msg = 'Unable to delete sightseeing option.';
            const raw = err.response?.data;
            if (raw && (raw.includes("Constraint") || raw.includes("bookings"))) {
                msg = "Cannot delete: Service is linked to existing bookings.";
            }
            setMsg(msg);
            setAlertVariant('danger');
            setTimeout(() => setMsg(''), 3000);
        }
    };

    const handleTabSelect = (k) => {
        setMsg(''); // Clear messages on tab switch
    };

    return (
        <Container className="mt-5 pt-5">
            <div className="glass-card p-3 p-md-5">
                <div className="d-flex justify-content-between align-items-center mb-4">
                    <h3 className="mb-0">Manage Resources</h3>
                    <Button variant="secondary" onClick={() => navigate(-1)}>Back</Button>
                </div>
                {msg && <Alert variant={alertVariant}>{msg}</Alert>}

                <Tabs defaultActiveKey="hotel" id="resource-tabs" className="mb-3 custom-tabs" onSelect={handleTabSelect}>
                    <Tab eventKey="hotel" title="Add Hotel">
                        <Form onSubmit={handleAddHotel}>
                            <Row>
                                <Col md={6}>
                                    <Form.Group className="mb-3">
                                        <Form.Label>Location</Form.Label>
                                        <Form.Select value={hotel.locationId} onChange={e => setHotel({ ...hotel, locationId: e.target.value })} required>
                                            <option value="">Select Location</option>
                                            {locations.map(l => <option key={l.id} value={l.id}>{l.name}</option>)}
                                        </Form.Select>
                                    </Form.Group>
                                </Col>
                                <Col md={6}>
                                    <Form.Group className="mb-3">
                                        <Form.Label>Hotel Name</Form.Label>
                                        <Form.Control value={hotel.name} onChange={e => setHotel({ ...hotel, name: e.target.value })} required />
                                    </Form.Group>
                                </Col>
                            </Row>
                            <Row>
                                <Col md={6}>
                                    <Form.Group className="mb-3">
                                        <Form.Label>Address</Form.Label>
                                        <Form.Control value={hotel.address} onChange={e => setHotel({ ...hotel, address: e.target.value })} required />
                                    </Form.Group>
                                </Col>
                                <Col md={6}>
                                    <Form.Group className="mb-3">
                                        <Form.Label>Hotel Image</Form.Label>
                                        <Form.Control type="file" key={hotelFileKey} onChange={e => setHotel({ ...hotel, image: e.target.files[0] })} required />
                                    </Form.Group>
                                </Col>
                            </Row>
                            <Form.Group className="mb-3">
                                <Form.Label>Price Per Day (₹) - Min 2000</Form.Label>
                                <Form.Control type="number" min="2000" value={hotel.pricePerDay} onChange={e => setHotel({ ...hotel, pricePerDay: e.target.value })} required />
                            </Form.Group>
                            <Button variant="primary" type="submit">Add Hotel</Button>
                        </Form>

                        <hr className="my-4" />
                        <h4 className="text-white">Existing Hotels</h4>
                        <div className="table-responsive">
                            <table className="table table-dark table-hover align-middle">
                                <thead>
                                    <tr>
                                        <th>Image</th>
                                        <th>Name</th>
                                        <th>Location</th>
                                        <th>Price</th>
                                        <th>Address</th>
                                        <th>Action</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {hotelsList.map(h => (
                                        <tr key={h.id}>
                                            <td>
                                                {h.imageUrl ? (
                                                    <img src={`http://localhost:8080${encodeURI(h.imageUrl)}`} alt={h.name} style={{ width: '60px', height: '60px', objectFit: 'cover', borderRadius: '8px' }} />
                                                ) : <span className="text-muted">No Image</span>}
                                            </td>
                                            <td>{h.name}</td>
                                            <td>{h.location?.name}</td>
                                            <td>₹{h.pricePerDay}</td>
                                            <td>{h.address}</td>
                                            <td>
                                                <Button variant="danger" size="sm" onClick={() => handleDeleteHotel(h.id)} title="Delete">
                                                    <i className="bi bi-trash"></i>
                                                </Button>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </Tab>

                    <Tab eventKey="sightseeing" title="Add Sightseeing">
                        <Form onSubmit={handleAddSightseeing}>
                            <Row>
                                <Col md={6}>
                                    <Form.Group className="mb-3">
                                        <Form.Label>Location</Form.Label>
                                        <Form.Select value={sightseeing.locationId} onChange={e => setSightseeing({ ...sightseeing, locationId: e.target.value })} required>
                                            <option value="">Select Location</option>
                                            {locations.map(l => <option key={l.id} value={l.id}>{l.name}</option>)}
                                        </Form.Select>
                                    </Form.Group>
                                </Col>
                                <Col md={6}>
                                    <Form.Group className="mb-3">
                                        <Form.Label>Service Name</Form.Label>
                                        <Form.Control value={sightseeing.name} onChange={e => setSightseeing({ ...sightseeing, name: e.target.value })} required />
                                    </Form.Group>
                                </Col>
                            </Row>
                            <Row>
                                <Col md={6}>
                                    <Form.Group className="mb-3">
                                        <Form.Label>Cost (₹) - Min 150</Form.Label>
                                        <Form.Control type="number" min="150" value={sightseeing.price} onChange={e => setSightseeing({ ...sightseeing, price: e.target.value })} required />
                                    </Form.Group>
                                </Col>
                                <Col md={6}>
                                    <Form.Group className="mb-3">
                                        <Form.Label>Service Image</Form.Label>
                                        <Form.Control type="file" key={sightseeingFileKey} onChange={e => setSightseeing({ ...sightseeing, image: e.target.files[0] })} required />
                                    </Form.Group>
                                </Col>
                            </Row>

                            <Button variant="primary" type="submit">Add Service</Button>
                        </Form>

                        <hr className="my-4" />
                        <h4 className="text-white">Existing Sightseeing</h4>
                        <div className="table-responsive">
                            <table className="table table-dark table-hover align-middle">
                                <thead>
                                    <tr>
                                        <th>Image</th>
                                        <th>Name</th>
                                        <th>Location</th>
                                        <th>Price</th>
                                        <th>Action</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {sightseeingList.map(s => (
                                        <tr key={s.id}>
                                            <td>
                                                {s.imageUrl ? (
                                                    <img src={`http://localhost:8080${encodeURI(s.imageUrl)}`} alt={s.name} style={{ width: '60px', height: '60px', objectFit: 'cover', borderRadius: '8px' }} />
                                                ) : <span className="text-muted">No Image</span>}
                                            </td>
                                            <td>{s.name}</td>
                                            <td>{s.location?.name}</td>
                                            <td>₹{s.price}</td>
                                            <td>
                                                <Button variant="danger" size="sm" onClick={() => handleDeleteSightseeing(s.id)} title="Delete">
                                                    <i className="bi bi-trash"></i>
                                                </Button>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </Tab>
                </Tabs>
            </div>
        </Container>
    );
};

export default AdminResources;
