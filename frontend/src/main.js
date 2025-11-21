import { createApp } from 'vue';
import App from './App.vue';
import router from './router';
import axios from 'axios';
import { createPinia } from 'pinia';

axios.defaults.baseURL = import.meta.env.VITE_API_URL || 'http://localhost:3000';


const app = createApp(App);
const pinia = createPinia();
app.use(pinia);

import { useAuthStore } from './stores/useAuthStore';
const auth = useAuthStore();
auth.initialize(); // lit le token depuis localStorage

app.use(router);
app.mount('#app');

