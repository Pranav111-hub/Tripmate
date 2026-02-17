import axios from '../utils/axiosConfig';

const createTrip = (tripData) => {
    return axios.post('/trips', tripData);
};

const getAllTrips = () => {
    return axios.get('/trips');
};

const joinTrip = (tripId, userId, message) => {
    return axios.post(`/trips/${tripId}/join`, { userId, message });
};

const getTripRequests = (tripId) => {
    return axios.get(`/trips/${tripId}/requests`);
};

const getTripRequestStatus = (tripId, userId) => {
    return axios.get(`/trips/${tripId}/request/status?userId=${userId}`);
};

const getUserRequests = (userId) => {
    return axios.get(`/trips/user/${userId}/requests`);
};

const getOrganizerAlerts = (organizerId) => {
    return axios.get(`/trips/organizer/${organizerId}/alerts`);
};

const dismissAlert = (requestId) => {
    return axios.post(`/trips/organizer/alerts/${requestId}/dismiss`);
};

export default {
    createTrip,
    getAllTrips,
    joinTrip,
    getTripRequests,
    getTripRequestStatus,
    getUserRequests,
    getOrganizerAlerts,
    dismissAlert
};
