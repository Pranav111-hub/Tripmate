import React, { useContext } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Navbar, Nav, Container, Button } from 'react-bootstrap';
import { AuthContext } from '../context/AuthContext';

const AppNavbar = () => {
    const { user, logout } = useContext(AuthContext);
    const navigate = useNavigate();

    const handleLogout = () => {
        logout();
        navigate('/login');
    };

    return (
        <Navbar expand="lg" fixed="top" className="glass-navbar navbar-dark">
            <Container>
                <Navbar.Brand as={Link} to="/" className="fw-bold d-flex align-items-center">
                    <i className="bi bi-airplane-engines me-2 fs-4 text-info"></i>
                    <span className="text-gradient">TripMate</span>
                </Navbar.Brand>
                <Navbar.Toggle aria-controls="basic-navbar-nav" />
                <Navbar.Collapse id="basic-navbar-nav">
                    <Nav className="ms-auto">
                        <Nav.Link as={Link} to="/">Home</Nav.Link>
                        <Nav.Link as={Link} to="/about">About Us</Nav.Link>
                        <Nav.Link as={Link} to="/contact">Contact Us</Nav.Link>

                        {user ? (
                            <>
                                <Nav.Link as={Link} to={user.role === 'ROLE_ADMIN' ? '/admin-dashboard' : '/dashboard'}>
                                    Hi, {user.name ? user.name.split(' ')[0] : (user.sub || 'Dashboard')}
                                </Nav.Link>
                                <Button variant="outline-light" onClick={handleLogout} className="ms-2">Logout</Button>
                            </>
                        ) : (
                            <Nav.Link as={Link} to="/login">Login</Nav.Link>
                        )}
                    </Nav>
                </Navbar.Collapse>
            </Container>
        </Navbar>
    );
};

export default AppNavbar;
