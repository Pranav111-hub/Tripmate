import React, { useContext } from 'react';
import { Container, Button } from 'react-bootstrap';
import { Link } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';

const Home = () => {
    const { user } = useContext(AuthContext);

    return (
        <div className="home-page">
            {/* Hero Section */}
            <div className="hero-section text-center text-white d-flex flex-column align-items-center justify-content-center"
                style={{
                    minHeight: '85vh',
                    background: `linear-gradient(rgba(15, 12, 41, 0.7), rgba(15, 12, 41, 0.9)), url(${require('../assets/hero-bg.png')}) no-repeat center center/cover`,
                    position: 'relative'
                }}>
                <Container className="position-relative" style={{ zIndex: 2 }}>
                    <h1 className="display-2 fw-bold mb-4 animate__animated animate__fadeInDown" style={{ textShadow: '0 4px 15px rgba(0,198,255,0.5)', fontFamily: "'Clash Display', sans-serif" }}>
                        Explore the <span className="text-gradient">World</span> Together
                    </h1>
                    <p className="lead mb-5 fs-4 text-light-50 animate__animated animate__fadeInUp animate__delay-1s" style={{ maxWidth: '800px', margin: '0 auto' }}>
                        Trip Mate connects you with fellow explorers to plan trips, split costs, and create memories that last a lifetime.
                    </p>
                    <div className="animate__animated animate__fadeInUp animate__delay-1s">
                        {user ? (
                            <Button as={Link} to={user?.role === 'ROLE_ADMIN' ? "/admin-dashboard" : "/dashboard"} variant="primary" size="lg" className="px-5 py-3 fw-bold shadow-lg rounded-pill btn-glow">
                                <i className="bi bi-speedometer2 me-2"></i> Go to Dashboard
                            </Button>
                        ) : (
                            <div className="d-flex gap-3 justify-content-center">
                                <Button as={Link} to="/register" variant="primary" size="lg" className="px-5 py-3 fw-bold shadow-lg rounded-pill btn-glow">Start Your Journey</Button>
                                <Button as={Link} to="/login" variant="outline-light" size="lg" className="px-5 py-3 fw-bold rounded-pill glass-button">Login</Button>
                            </div>
                        )}
                    </div>
                </Container>
            </div>

            {/* Features Section */}
            <Container className="py-5 my-5">
                <div className="text-center mb-5">
                    <h2 className="display-5 fw-bold mb-3">Why Trip Mate?</h2>
                    <p className="text-light fs-5">Everything you need to organize the perfect group trip.</p>
                </div>
                <div className="row g-4">
                    <div className="col-md-4">
                        <div className="glass-card p-4 h-100 text-center hover-card">
                            <div className="icon-box mb-4 mx-auto text-primary">
                                <i className="bi bi-map fs-1"></i>
                            </div>
                            <h3 className="mb-3">Collaborative Planning</h3>
                            <p className="text-white-50">Create shared itineraries, vote on destinations, and build the perfect schedule together in real-time.</p>
                        </div>
                    </div>
                    <div className="col-md-4">
                        <div className="glass-card p-4 h-100 text-center hover-card">
                            <div className="icon-box mb-4 mx-auto text-info">
                                <i className="bi bi-people fs-1"></i>
                            </div>
                            <h3 className="mb-3">Find Travel Buddies</h3>
                            <p className="text-white-50">Discover open trips that match your interests and request to join organized groups of like-minded travelers.</p>
                        </div>
                    </div>
                    <div className="col-md-4">
                        <div className="glass-card p-4 h-100 text-center hover-card">
                            <div className="icon-box mb-4 mx-auto text-success">
                                <i className="bi bi-wallet2 fs-1"></i>
                            </div>
                            <h3 className="mb-3">Smart Expense Splitting</h3>
                            <p className="text-white-50">Track shared expenses, manage bookings, and automatically calculate who owes what without the math headache.</p>
                        </div>
                    </div>
                </div>
            </Container>

            {/* Call to Action */}
            <div className="py-5 mb-5 box-shadow" style={{ background: 'rgba(255,255,255,0.02)' }}>
                <Container className="text-center">
                    <h2 className="mb-4">Ready to start your next adventure?</h2>
                    <Button as={Link} to="/create-trip" variant="light" size="lg" className="rounded-pill px-5">Plan a Trip Now</Button>
                </Container>
            </div>
        </div>
    );
};

export default Home;
