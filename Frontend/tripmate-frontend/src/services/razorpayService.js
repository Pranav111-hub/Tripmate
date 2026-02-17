import axios from '../utils/axiosConfig';

/**
 * Create a Razorpay order via the backend
 * @param {number} splitId - The invoice split ID
 * @param {number} amount - Amount in INR (e.g., 500.00)
 * @returns {Promise} - { orderId, amount (paise), currency, keyId }
 */
export const createOrder = (splitId, amount) => {
    return axios.post('/payments/create-order', { splitId, amount });
};

/**
 * Verify Razorpay payment signature via the backend
 * @param {object} data - { razorpayOrderId, razorpayPaymentId, razorpaySignature, splitId }
 * @returns {Promise} - { message, paymentId }
 */
export const verifyPayment = (data) => {
    return axios.post('/payments/verify', data);
};
