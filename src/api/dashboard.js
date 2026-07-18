import { get, post } from './client';

/**
 * Login with username (email or full name).
 * Backend sets session cookies (user_id, insurance_id, application_id, vehicle_id).
 * @param {string} username - user email or full name
 */
export const loginUser = (username) =>
  post('/dashboard/login', { username });

/**
 * Clear all session cookies on the backend.
 */
export const logoutUser = () => get('/dashboard/logout');

/**
 * Fetch full dashboard data for the logged-in user.
 * Requires the session cookies set by loginUser().
 * Returns: { user, application, insurance }
 */
export const getDashboard = () => get('/dashboard/');
