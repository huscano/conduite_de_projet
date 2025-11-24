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
const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

const form = reactive({ name: '', description: '' });
const errors = ref([]);
const loading = ref(false);

const validate = () => {
	errors.value = [];
	if (!form.name || !form.name.trim()) errors.value.push('Le nom est requis.');
	return errors.value.length === 0;
};

const getAuthHeaders = () => {
	const token = localStorage.getItem('token');
	return token ? { Authorization: `Bearer ${token}` } : {};
};

const onSubmit = async () => {
	if (!validate()) return;
	loading.value = true;
	try {
		const res = await axios.post(`${API_URL}/api/projects`, 
			{ name: form.name, description: form.description }, 
			{ headers: getAuthHeaders() }
		);
		const project = res.data;
		router.push(`/projects/${project._id}`);
	} catch (err) {
		console.error('Create project error', err);
		if (err.response?.data?.error) {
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
.new-project {
  max-width: 600px;
  margin: 8% auto;
  padding: 30px 25px;
  border-radius: 16px;
  background: #ffffff;
  box-shadow: 0 10px 30px rgba(0,0,0,0.1);
  font-family: 'Inter', sans-serif;
  transition: all 0.3s ease;
}

.new-project h1 {
  text-align: center;
  margin-bottom: 25px;
  font-size: 1.8rem;
  color: #1a202c;
}

/* Formulaire */
.form-group {
  margin-bottom: 15px;
  position: relative;
}

label {
  display: block;
  margin-bottom: 4px;
  font-weight: 600;
  color: #4a5568;
  font-size: 0.95rem;
}

input, textarea {
  width: 90%;
  margin: 0 auto;
  display: block;
  padding: 10px 12px;
  border: 1px solid #cbd5e0;
  border-radius: 8px;
  font-size: 0.95rem;
  transition: all 0.3s ease;
}

input:focus, textarea:focus {
  outline: none;
  border-color: #3182ce;
  box-shadow: 0 0 0 3px rgba(49,130,206,0.2);
}

/* Bouton */
.btn {
  display: block;
  width: 100%;
  padding: 12px 0;
  margin-top: 12px;
  background: linear-gradient(90deg, #3182ce, #63b3ed);
  color: #fff;
  font-weight: 600;
  border: none;
  border-radius: 12px;
  cursor: pointer;
  font-size: 0.95rem;
  transition: all 0.3s ease;
}

.btn:hover:not(:disabled) {
  transform: translateY(-1px);
  box-shadow: 0 8px 20px rgba(49,130,206,0.3);
}

.btn:disabled {
  opacity: 0.6;
  cursor: not-allowed;
  background: #a0aec0;
}

/* Erreurs */
.errors {
  margin: 12px 0;
  padding: 10px;
  background: #fed7d7;
  color: #c53030;
  border-radius: 8px;
  font-size: 0.9rem;
  text-align: center;
}

/* Animation apparence */
.new-project {
  opacity: 0;
  transform: translateY(-15px);
  animation: fadeIn 0.5s forwards;
}

@keyframes fadeIn {
  to {
    opacity: 1;
    transform: translateY(0);
  }
}
</style>
