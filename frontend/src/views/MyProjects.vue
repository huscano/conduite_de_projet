
<template>
	<div class="my-projects">
		<div class="header">
			<h1>Mes projets</h1>
			<router-link class="btn" to="/projects/new">Créer un projet</router-link>
		</div>

		<div v-if="loading">Chargement...</div>

		<div v-if="!loading && projects.length === 0" class="empty">Vous n'avez pas encore de projet.</div>

		<ul v-if="!loading && projects.length" class="projects-list">
			<li v-for="p in projects" :key="p._id" class="project-item">
				<h3><router-link :to="`/projects/${p._id}`">{{ p.nom }}</router-link></h3>
				<p class="desc">{{ p.description }}</p>
				<small>Admin: {{ p.adminId?.nom || p.adminId?.email }}</small>
			</li>
		</ul>
	</div>
</template>

<script setup>
import { ref, onMounted } from 'vue';
import axios from 'axios';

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
.my-projects { max-width: 900px; margin: 24px auto; padding: 12px }
.header { display:flex; justify-content:space-between; align-items:center }
.btn { background:#2b6cb0; color:#fff; padding:8px 12px; border-radius:6px; text-decoration:none }
.projects-list { list-style:none; padding:0 }
.project-item { padding:12px; border:1px solid #eee; margin:8px 0; border-radius:6px }
.desc { color:#444 }
.empty { color:#666; margin-top:12px }
</style>

