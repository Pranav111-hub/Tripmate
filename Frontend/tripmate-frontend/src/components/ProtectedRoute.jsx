import React, { useContext } from 'react';
import { Navigate } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';

const ProtectedRoute = ({ children, role }) => {
    const { user, loading } = useContext(AuthContext);

    if (loading) return <div>Loading...</div>;

    const token = localStorage.getItem('token');

    if (!user || !token) {
        return <Navigate to="/login" />;
    }

    if (role) {
        if (Array.isArray(role)) {
            if (!role.includes(user.role)) return <Navigate to="/not-authorized" />;
        } else {
            if (user.role !== role) return <Navigate to="/not-authorized" />;
        }
    }

    return children;
};

export default ProtectedRoute;
