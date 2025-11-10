// src/stores/useAuthStore.js
import { defineStore } from 'pinia';
import axios from 'axios';

export const useAuthStore = defineStore('auth', {
  state: () => ({
    token: localStorage.getItem('token') || null,
    user: JSON.parse(localStorage.getItem('user') || 'null'),
  }),

  getters: {
    isAuthenticated: (state) => !!state.token,
  },

  actions: {
    // Login : récupère token et user, stocke et configure axios
    async login(email, password) {
      try {
        const res = await axios.post('http://localhost:3000/api/auth/login', { email, password });
        this.token = res.data.token;
        this.user = res.data.user;

        localStorage.setItem('token', this.token);
        localStorage.setItem('user', JSON.stringify(this.user));

        // configure axios pour envoyer le token sur toutes les requêtes
        axios.defaults.headers.common['Authorization'] = `Bearer ${this.token}`;
      } catch (err) {
        console.error('Login error:', err);
        throw err; // remonte l'erreur pour le composant
      }
    },

    // Logout : supprime token, user et header axios
    logout() {
      this.token = null;
      this.user = null;

      localStorage.removeItem('token');
      localStorage.removeItem('user');

      delete axios.defaults.headers.common['Authorization'];
    },

    // Vérifie si un token existe au démarrage et configure axios
    initialize() {
      if (this.token) {
        axios.defaults.headers.common['Authorization'] = `Bearer ${this.token}`;
      }
    }
  }
});
