import React, { useState } from 'react';
import { Container, Form, Button, Alert } from 'react-bootstrap';
import axios from '../utils/axiosConfig';

const ContactUs = () => {
    const [formData, setFormData] = useState({ name: '', email: '', subject: '', message: '' });
    const [success, setSuccess] = useState('');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        setSuccess('');
        setError('');
        try {
            await axios.post('/contact', formData);
            setSuccess('Query submitted successfully! We will get back to you soon.');
            setFormData({ name: '', email: '', subject: '', message: '' });
        } catch (err) {
            console.error(err);
            setError(err.response?.data?.message || 'Failed to submit query. Please try again.');
        } finally {
            setLoading(false);
            setTimeout(() => {
                setSuccess('');
                setError('');
            }, 3000);
        }
    };

    return (
        <Container className="mt-5 pt-5">
            <div className="row justify-content-center align-items-center">
                <div className="col-md-5 mb-5 mb-md-0 text-center text-md-start">
                    <img src={require('../assets/contact-support.png')} alt="Contact Support" className="img-fluid mb-4 rounded-circle shadow-lg" style={{ maxWidth: '80%' }} />
                    <h2 className="display-5 fw-bold mb-3">Get in Touch</h2>
                    <p className="lead text-white-50 mb-4">
                        Have questions about a trip? Need help with your account? Our support team is here to assist you 24/7.
                    </p>
                    <div className="d-flex align-items-center mb-3">
                        <i className="bi bi-envelope-fill fs-4 me-3 text-primary"></i>
                        <span>support@tripmate.com</span>
                    </div>
                    <div className="d-flex align-items-center">
                        <i className="bi bi-telephone-fill fs-4 me-3 text-primary"></i>
                        <span>+91 98765 43210</span>
                    </div>
                </div>
                <div className="col-md-6 offset-md-1">
                    <div className="glass-card p-5">
                        <h3 className="mb-4">Send us a Message</h3>
                        {success && <Alert variant="success">{success}</Alert>}
                        {error && <Alert variant="danger">{error}</Alert>}
                        <Form onSubmit={handleSubmit}>
                            <Form.Group className="mb-3">
                                <Form.Label>Name</Form.Label>
                                <Form.Control type="text" value={formData.name} onChange={e => setFormData({ ...formData, name: e.target.value })} required placeholder="Your Name" />
                            </Form.Group>
                            <Form.Group className="mb-3">
                                <Form.Label>Email</Form.Label>
                                <Form.Control type="email" value={formData.email} onChange={e => setFormData({ ...formData, email: e.target.value })} required placeholder="name@example.com" />
                            </Form.Group>
                            <Form.Group className="mb-3">
                                <Form.Label>Subject</Form.Label>
                                <Form.Control type="text" value={formData.subject} onChange={e => setFormData({ ...formData, subject: e.target.value })} required placeholder="How can we help?" />
                            </Form.Group>
                            <Form.Group className="mb-4">
                                <Form.Label>Message</Form.Label>
                                <Form.Control as="textarea" rows={4} value={formData.message} onChange={e => setFormData({ ...formData, message: e.target.value })} required placeholder="Write your message here..." />
                            </Form.Group>
                            <Button variant="primary" type="submit" disabled={loading} className="w-100 py-3">
                                {loading ? 'Sending...' : 'Send Message'}
                            </Button>
                        </Form>
                    </div>
                </div>
            </div>
        </Container>
    );
};

export default ContactUs;
