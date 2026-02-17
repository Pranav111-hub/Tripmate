import React, { createContext, useState, useEffect } from 'react';
import { jwtDecode } from 'jwt-decode'; // Fix import as per new version

export const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const checkToken = () => {
            const token = localStorage.getItem('token');
            if (token) {
                try {
                    const decoded = jwtDecode(token);
                    if (decoded.exp * 1000 < Date.now()) {
                        localStorage.removeItem('token');
                        setUser(null);
                    } else {
                        // Only set user if not already set or different (avoid loops)
                        // Actually, we just need to ensure we don't crash.
                        // But for initialization:
                        if (!user) setUser(decoded);
                    }
                } catch (e) {
                    localStorage.removeItem('token');
                    setUser(null);
                }
            } else {
                // If checking continuously and token is gone but user exists -> Logout
                // This handles the "Deleted manually" case
                setUser(prevUser => {
                    if (prevUser) return null; // Log out
                    return null;
                });
            }
        };

        // Initial check
        checkToken();
        setLoading(false);

        // Polling interval for "DevTools delete" detection
        const interval = setInterval(() => {
            const token = localStorage.getItem('token');
            if (!token) {
                setUser(prev => {
                    if (prev) return null; // trigger logout update
                    return null;
                });
            }
        }, 1000); // Check every second

        return () => clearInterval(interval);
    }, []);

    const login = (token) => {
        localStorage.setItem('token', token);
        const decoded = jwtDecode(token);
        setUser(decoded);
    };

    const logout = () => {
        localStorage.removeItem('token');
        // Do NOT clear seenNotifications so that one-time alerts persist
        // localStorage.removeItem('seenNotifications'); // Keep this comment to be explicit
        setUser(null);
    };

    return (
        <AuthContext.Provider value={{ user, login, logout, loading }}>
            {!loading && children}
        </AuthContext.Provider>
    );
};
