
<template>
	<Navbar />
	<div class="my-projects">
		<div class="header">
			<h1>Mes projets</h1>
			<router-link class="btn" to="/projects/new">Créer un projet</router-link>
		</div>

		<div v-if="loading">Chargement...</div>

		<div v-if="!loading && projects.length === 0" class="empty">Vous n'avez pas encore de projet.</div>

		<ul v-if="!loading && projects.length" class="projects-list">
			<li v-for="p in projects" :key="p._id" class="project-item">
				<router-link :to="`/projects/${p._id}`" class="project-link">
				<h3>{{ p.nom }}</h3>
				<p class="desc">{{ p.description }}</p>
				<small>Admin: {{ p.adminId?.nom || p.adminId?.email }}</small>
				</router-link>
			</li>
		</ul>
	</div>
</template>

<script setup>
import { ref, onMounted } from 'vue';
import axios from 'axios';
import Navbar from '../components/Navbar.vue';


const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

const projects = ref([]);
const loading = ref(false);

const getAuthHeaders = () => {
	const token = localStorage.getItem('token');
	return token ? { Authorization: `Bearer ${token}` } : {};
};

const load = async () => {
	loading.value = true;
	try {
		const res = await axios.get(`${API_URL}/api/projects`, {
			headers: getAuthHeaders()
		});
		projects.value = res.data;
	} catch (err) {
		console.error('Erreur fetch projects', err);
	} finally {
		loading.value = false;
	}
};

onMounted(load);
</script>


<style scoped>
.my-projects {
  max-width: 900px;
  margin: 5% auto;
  padding: 20px;
  font-family: 'Inter', sans-serif;
}

/* Header */
.header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 20px;
}

.header h1 {
  font-size: 1.8rem;
  color: #fff;
}

.btn {
  background: linear-gradient(90deg, #3182ce, #63b3ed);
  color: #fff;
  padding: 10px 16px;
  border-radius: 10px;
  text-decoration: none;
  font-weight: 600;
  transition: all 0.3s ease;
}

.btn:hover {
  transform: translateY(-1px);
  box-shadow: 0 8px 20px rgba(49,130,206,0.3);
}

/* Liste des projets */
.projects-list {
  list-style: none;
  padding: 0;
}

.project-link{
	  text-decoration: none;
}

.project-item {
  padding: 16px 20px;
  border-radius: 12px;
  border: 1px solid #e2e8f0;
  margin-bottom: 12px;
  background: #ffffff;
  box-shadow: 0 4px 12px rgba(0,0,0,0.05);
  transition: all 0.3s ease;
}

.project-item:hover {
  transform: translateY(-2px);
  box-shadow: 0 8px 20px rgba(0,0,0,0.1);
}

.project-item h3 {
  margin: 0 0 6px 0;
  font-size: 1.2rem;
  color: #2d3748;
}

.project-item h3 a {
  text-decoration: none;
  color: inherit;
  transition: color 0.3s ease;
}

.project-item h3 a:hover {
  color: #3182ce;
}

.desc {
  color: #4a5568;
  margin-bottom: 6px;
}

.project-item small {
  color: #718096;
}

/* Message vide */
.empty {
  color: #e0e2e6;
  margin-top: 20px;
  text-align: center;
}

/* Loading */
[ v-cloak ] { display:none; }
</style>


