import axios from '../utils/axiosConfig';

const register = (userData) => {
    return axios.post('/auth/register', userData);
};

const login = (userData) => {
    return axios.post('/auth/login', userData);
};

const logout = () => {
    localStorage.removeItem('token');
};

const getCurrentUser = () => {
    return localStorage.getItem('token');
};

export default {
    register,
    login,
    logout,
    getCurrentUser
};
