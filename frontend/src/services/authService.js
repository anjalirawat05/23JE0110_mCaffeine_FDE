import { request, jsonBody } from './http.js';

export const authService = {
  async login(username, password) {
    const data = await request('/auth/login', {
      method: 'POST',
      ...jsonBody({ username, password }),
    });
    return data.user;
  },

  async getCurrentUser() {
    const data = await request('/auth/me');
    return data.user;
  },

  logout() {
    return request('/auth/logout', { method: 'POST' });
  },
};
