import React, { useState, useContext } from 'react';
import { Container, Form, Button, Alert } from 'react-bootstrap';
import { useNavigate, Link, useLocation } from 'react-router-dom';
import authService from '../services/authService';
import { AuthContext } from '../context/AuthContext';
import { toast } from 'react-toastify';

const Login = () => {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const navigate = useNavigate();
    const location = useLocation();
    const { login } = useContext(AuthContext);

    const handleSubmit = async (e) => {
        e.preventDefault();
        try {
            const response = await authService.login({ email, password });
            login(response.data.token);

            // Redirect based on role
            // We can decode here or just let AuthContext update. 
            // AuthContext update is async, so manual decode is safer for immediate redirect.
            try {
                const base64Url = response.data.token.split('.')[1];
                const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
                const jsonPayload = decodeURIComponent(window.atob(base64).split('').map(function (c) {
                    return '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2);
                }).join(''));
                const decoded = JSON.parse(jsonPayload);

                const isFirstTime = location.state?.firstLogin;
                toast.success(isFirstTime ? `Welcome!` : `Welcome back!`);
                if (decoded.role === 'ROLE_ADMIN') {
                    navigate('/admin-dashboard');
                } else {
                    navigate('/dashboard');
                }
            } catch (e) {
                navigate('/dashboard');
            }
        } catch (err) {
            // Check for specific backend error message
            const errMsg = err.response?.data || 'Invalid credentials';
            if (errMsg === 'Blocked Account' || (typeof errMsg === 'string' && errMsg.includes('blocked'))) {
                setError('Blocked Account');
            } else {
                setError('Invalid credentials');
            }
            toast.error(typeof errMsg === 'string' ? errMsg : 'Login Failed');
            setTimeout(() => setError(''), 3000);
        }
    };

    return (
        <Container className="mt-5 pt-5">
            <div className="row justify-content-center">
                <div className="col-md-6 col-lg-5">
                    <div className="glass-card p-5">
                        <h2 className="text-center mb-4">Login</h2>
                        {error && <Alert variant="danger">{error}</Alert>}
                        <Form onSubmit={handleSubmit}>
                            <Form.Group className="mb-3">
                                <Form.Label>Email</Form.Label>
                                <Form.Control
                                    type="email"
                                    value={email}
                                    onChange={(e) => {
                                        setEmail(e.target.value);
                                        e.target.setCustomValidity("");
                                    }}
                                    required
                                    pattern="^(admin@tripmate\.com|[a-zA-Z]+[0-9]*@gmail\.com)$"
                                    onInvalid={e => e.target.setCustomValidity("Please enter a valid Gmail address (e.g. user@gmail.com) or Admin ID.")}
                                />
                            </Form.Group>
                            <Form.Group className="mb-4">
                                <Form.Label>Password</Form.Label>
                                <Form.Control type="password" value={password} onChange={e => setPassword(e.target.value)} required />
                            </Form.Group>
                            <Button variant="primary" type="submit" className="w-100 mb-3">Login</Button>
                        </Form>
                        <div className="text-center">
                            <Link to="/register" className="text-white">New User? Register here</Link>
                        </div>
                    </div>
                </div>
            </div>
        </Container>
    );
};

export default Login;
