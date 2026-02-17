import React from 'react';
import { Container } from 'react-bootstrap';

const AboutUs = () => {
    return (
        <div className="about-page">
            <Container className="mt-5 pt-5">
                <div className="glass-card p-0 overflow-hidden mb-5">
                    <div className="row g-0">
                        <div className="col-md-6 order-md-2" style={{
                            background: `url(${require('../assets/about-network.png')}) center center/cover`,
                            minHeight: '400px'
                        }}></div>
                        <div className="col-md-6 p-5 d-flex flex-column justify-content-center order-md-1">
                            <h1 className="mb-4 display-4 fw-bold">About Trip Mate</h1>
                            <p className="lead mb-4 text-white-50">
                                We believe that travel is better when shared. Our mission is to connect explorers, adventurers, and dreamers to create unforgettable journeys.
                            </p>
                            <p>
                                Founded in 2026, Trip Mate was born from the idea that the hardest part of travel shouldn't be the planning. We've built a platform that handles the logistics so you can focus on the experience.
                            </p>
                        </div>
                    </div>
                </div>

                <div className="row mt-5">
                    <div className="col-md-6 mb-4">
                        <div className="glass-card p-4 h-100">
                            <h3><i className="bi bi-flag me-2 text-primary"></i> Our Mission</h3>
                            <p className="mt-3 text-white-50">
                                To provide a seamless platform where travelers can organize, join, and manage trips with ease. We aim to reduce the hassle of planning so you can focus on the experience.
                            </p>
                        </div>
                    </div>
                    <div className="col-md-6 mb-4">
                        <div className="glass-card p-4 h-100">
                            <h3><i className="bi bi-star me-2 text-warning"></i> Why Choose Us?</h3>
                            <ul className="mt-3 text-white-50 list-unstyled">
                                <li className="mb-2"><i className="bi bi-check-circle me-2 text-success"></i> Easy Trip Planning & Organization</li>
                                <li className="mb-2"><i className="bi bi-check-circle me-2 text-success"></i> Secure Group Joining System</li>
                                <li className="mb-2"><i className="bi bi-check-circle me-2 text-success"></i> Integrated Booking Management</li>
                                <li className="mb-2"><i className="bi bi-check-circle me-2 text-success"></i> Transparent Budgeting Tools</li>
                            </ul>
                        </div>
                    </div>
                </div>
            </Container>
        </div>
    );
};

export default AboutUs;
