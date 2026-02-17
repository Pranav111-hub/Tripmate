import React, { useState } from 'react';
import { Container, Form, Button, Alert } from 'react-bootstrap';
import { useNavigate } from 'react-router-dom';
import authService from '../services/authService';
import { toast } from 'react-toastify';

const Register = () => {
    const [formData, setFormData] = useState({
        name: '', email: '', phone: '', password: '', confirmPassword: ''
    });
    const [error, setError] = useState('');
    const [fieldErrors, setFieldErrors] = useState({});
    const navigate = useNavigate();

    const handleChange = (e) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
        // Clear specific field error on change
        if (fieldErrors[e.target.name]) {
            setFieldErrors({ ...fieldErrors, [e.target.name]: null });
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setFieldErrors({});
        setError('');

        if (formData.password !== formData.confirmPassword) {
            setError("Passwords do not match");
            return;
        }
        try {
            await authService.register(formData);
            toast.success('Registration successful! Credentials have been mailed to your email.');
            navigate('/login', { state: { firstLogin: true } });
        } catch (err) {
            const data = err.response?.data;
            if (data && typeof data === 'object' && !data.message) {
                // Field-specific validation errors
                setFieldErrors(data);
                toast.warning("Please verify the entered details.");
            } else {
                // General error
                const msg = data?.message || "Unable to register. Please check your details or try again later.";

                let friendlyMsg = msg;
                if (msg.includes("User Already Exists") || msg.includes("Duplicate")) {
                    friendlyMsg = "Already User Exists";
                } else if (msg.includes("Constraint") || msg.includes("SQL")) {
                    friendlyMsg = "This email or phone is already registered.";
                }

                setError(friendlyMsg);
                toast.error(friendlyMsg);
                setTimeout(() => setError(''), 3000);
            }
        }
    };

    return (
        <Container className="mt-5 pt-5">
            <div className="row justify-content-center">
                <div className="col-md-6 col-lg-5">
                    <div className="glass-card p-5">
                        <h2 className="text-center mb-4">Register</h2>
                        {error && <Alert variant="danger">{error}</Alert>}
                        <Form onSubmit={handleSubmit}>
                            <Form.Group className="mb-3">
                                <Form.Label>Name</Form.Label>
                                <Form.Control
                                    name="name"
                                    onChange={(e) => {
                                        handleChange(e);
                                        e.target.setCustomValidity("");
                                    }}
                                    required
                                    pattern="^[A-Za-z ]{3,50}$"
                                    onInvalid={e => e.target.setCustomValidity("Please enter a valid name (3-50 letters, no numbers).")}
                                    isInvalid={!!fieldErrors.name}
                                />
                                <Form.Control.Feedback type="invalid">
                                    {fieldErrors.name || "Enter Firstname [Middle] Lastname (Letters only)."}
                                </Form.Control.Feedback>
                            </Form.Group>
                            <Form.Group className="mb-3">
                                <Form.Label>Email</Form.Label>
                                <Form.Control
                                    name="email"
                                    type="email"
                                    pattern="^[a-zA-Z]+[0-9]*@gmail\.com$"
                                    onChange={(e) => {
                                        handleChange(e);
                                        e.target.setCustomValidity("");
                                    }}
                                    onInvalid={e => e.target.setCustomValidity("Please enter a valid Gmail address (e.g. user@gmail.com).")}
                                    required
                                    isInvalid={!!fieldErrors.email}
                                />
                                <Form.Control.Feedback type="invalid">
                                    {fieldErrors.email}
                                </Form.Control.Feedback>
                            </Form.Group>
                            <Form.Group className="mb-3">
                                <Form.Label>Phone</Form.Label>
                                <Form.Control
                                    name="phone"
                                    onChange={(e) => {
                                        handleChange(e);
                                        e.target.setCustomValidity("");
                                    }}
                                    required
                                    pattern="^[6-9][0-9]{9}$"
                                    maxLength="10"
                                    title="Phone number must be 10 digits"
                                    onInvalid={e => e.target.setCustomValidity("Please enter a valid 10-digit Indian mobile number starting with 6-9.")}
                                    isInvalid={!!fieldErrors.phone}
                                />
                                <Form.Control.Feedback type="invalid">
                                    {fieldErrors.phone || "Invalid Phone: Must be a 10-digit Indian mobile number starting with 6, 7, 8, or 9."}
                                </Form.Control.Feedback>
                            </Form.Group>
                            <Form.Group className="mb-3">
                                <Form.Label>Password</Form.Label>
                                <Form.Control
                                    name="password"
                                    type="password"
                                    onChange={(e) => {
                                        handleChange(e);
                                        e.target.setCustomValidity("");
                                    }}
                                    required
                                    pattern="^(?=.*[A-Z])(?=.*[a-z])(?=.*\d)(?=.*[@$!%*?&]).{8,}$"
                                    onInvalid={e => e.target.setCustomValidity("Password must be 8+ chars with uppercase, lowercase, number, and special char.")}
                                    isInvalid={!!fieldErrors.password}
                                />
                                <Form.Control.Feedback type="invalid">
                                    {fieldErrors.password || "Password must satisfy complexity requirements."}
                                </Form.Control.Feedback>
                            </Form.Group>
                            <Form.Group className="mb-4">
                                <Form.Label>Confirm Password</Form.Label>
                                <Form.Control
                                    name="confirmPassword"
                                    type="password"
                                    onChange={handleChange}
                                    required
                                />
                            </Form.Group>
                            <Button variant="primary" type="submit" className="w-100">Register</Button>
                        </Form>
                    </div>
                </div>
            </div>
        </Container>
    );
};

export default Register;
