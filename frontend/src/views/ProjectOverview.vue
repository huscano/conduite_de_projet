<template>
  		<Navbar />

  <div class="project-overview">
  <div v-if="loading">Chargement du projet...</div>
  <div v-else-if="error" class="error">{{ error }}</div>
  <div v-else-if="project">
      <h1>{{ project.name }}</h1>
      <p class="desc">{{ project.description }}</p>

      <section class="meta">
        <p><strong>Admin:</strong> {{ project.adminId?.name || project.adminId?.email }}</p>
        <p><strong>Date de création:</strong> {{ formattedDate }}</p>
      </section>

      <section class="members">
        <h2>Participants</h2>
        <ul>
          <li v-for="m in project.membres" :key="m._id">
            <strong>{{ m.user.nom }}</strong> — <small>{{ m.user.email }}</small>
          </li>
        </ul>
      </section>
  </div>
  <div v-else class="empty">Aucun projet à afficher.</div>
  <router-link class="btn" to="/projects/">Mes projets</router-link>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue';
import axios from 'axios';
import { useRoute } from 'vue-router';

import Navbar from '../components/Navbar.vue';


const route = useRoute();
const project = ref(null);
const loading = ref(true);
const error = ref('');

const load = async () => {
  loading.value = true;
  error.value = '';
  try {
    const token = localStorage.getItem('token');
    if (token) axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;

    const res = await axios.get(`/api/projects/${route.params.id}`);
    project.value = res.data;
  } catch (err) {
    console.error('Error loading project', err);
    if (err.response && err.response.data && err.response.data.error) error.value = err.response.data.error;
    else error.value = 'Impossible de charger le projet.';
  } finally {
    loading.value = false;
  }
};

onMounted(load);

const formattedDate = computed(() => {
  if (!project.value) return '';
  return new Date(project.value.createdAt).toLocaleString();
});
</script>

<style scoped>
.project-overview { max-width: 900px; margin: 24px auto; padding: 12px }
.desc { color:#444 }
.members ul { list-style:none; padding:0 }
.members li { padding:8px 0; border-bottom:1px solid #eee }
.error { color:#b00020 }
</style>


