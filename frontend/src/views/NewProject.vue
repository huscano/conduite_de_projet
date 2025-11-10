<template>
			<Navbar />

	<div class="new-project">
		<h1>Nouveau projet</h1>

		<form @submit.prevent="onSubmit" class="form">
			<div class="form-group">
				<label for="name">Nom du projet</label>
				<input id="name" v-model="form.name" type="text" required />
			</div>

			<div class="form-group">
				<label for="description">Description</label>
				<textarea id="description" v-model="form.description" rows="6"></textarea>
			</div>

			<div v-if="errors.length" class="errors">
				<ul>
					<li v-for="(err,i) in errors" :key="i">{{ err }}</li>
				</ul>
			</div>

			<button :disabled="loading" type="submit" class="btn">{{ loading ? 'Création...' : 'Créer le projet' }}</button>
		</form>
	</div>
</template>

<script setup>
import { reactive, ref } from 'vue';
import axios from 'axios';
import { useRouter } from 'vue-router';

import Navbar from '../components/Navbar.vue';


const router = useRouter();
const form = reactive({ name: '', description: '' });
const errors = ref([]);
const loading = ref(false);

const validate = () => {
	errors.value = [];
	if (!form.name || !form.name.trim()) errors.value.push('Le nom est requis.');
	return errors.value.length === 0;
};

const onSubmit = async () => {
	if (!validate()) return;
	loading.value = true;
	try {
		// ensure token header is set
		const token = localStorage.getItem('token');
		if (token) axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;

		const res = await axios.post('/api/projects', { name: form.name, description: form.description });
		const project = res.data;
		// redirect to project overview
		router.push(`/projects/${project._id}`);
	} catch (err) {
		console.error('Create project error', err);
		if (err.response && err.response.data && err.response.data.error) {
			errors.value = [err.response.data.error];
		} else {
			errors.value = ['Erreur réseau ou serveur'];
		}
	} finally {
		loading.value = false;
	}
};
</script>

<style scoped>
.new-project { max-width: 720px; margin: 40px auto; padding: 20px; border:1px solid #eee; border-radius:8px; background:#fff }
.form-group { margin-bottom: 12px }
label { display:block; margin-bottom:6px; font-weight:600 }
input, textarea { width:100%; padding:8px 10px; border:1px solid #ccc; border-radius:4px }
.btn { display:inline-block; padding:10px 16px; background:#2b6cb0; color:#fff; border:none; border-radius:6px; cursor:pointer }
.btn:disabled { opacity:0.6; cursor:not-allowed }
.errors { margin: 12px 0; color:#b00020 }
</style>

