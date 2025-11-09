
import { createApp } from 'vue';
import App from './App.vue';
import router from './router';
import axios from 'axios';

// Configure axios base URL for development. Vite exposes env vars as import.meta.env.VITE_*.
axios.defaults.baseURL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

const app = createApp(App);
app.use(router);
app.mount('#app');
