
<template>
	<div class="login-page">
		<h1>Connexion</h1>

		<form @submit.prevent="onSubmit" class="form">
			<div class="form-group">
				<label for="email">Email</label>
				<input id="email" v-model="form.email" type="email" required />
			</div>

			<div class="form-group">
				<label for="password">Mot de passe</label>
				<input id="password" v-model="form.password" type="password" required />
			</div>

			<div v-if="errors.length" class="errors">
				<ul>
					<li v-for="(err, i) in errors" :key="i">{{ err }}</li>
				</ul>
			</div>

			<button :disabled="loading" type="submit" class="btn">
				{{ loading ? 'Connexion...' : 'Se connecter' }}
			</button>
		</form>

		<p class="muted">Pas de compte ? <router-link to="/register">S'inscrire</router-link></p>
	</div>
</template>

<script setup>
import { reactive, ref } from 'vue';
import axios from 'axios';
import { useRouter } from 'vue-router';

const router = useRouter();
const form = reactive({ email: '', password: '' });
const errors = ref([]);
const loading = ref(false);

const validate = () => {
	errors.value = [];
	if (!form.email) errors.value.push("L'email est requis.");
	if (!form.password) errors.value.push("Le mot de passe est requis.");
	return errors.value.length === 0;
};

const onSubmit = async () => {
	if (!validate()) return;
	loading.value = true;
	try {
		const res = await axios.post('/api/auth/login', { email: form.email, password: form.password });
		const { token, user } = res.data;
		// stocker token
		localStorage.setItem('token', token);
		// optionnel: définir header Authorization global
		axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
		// rediriger vers page principale
		router.push('/');
	} catch (err) {
		console.error('Login error', err);
		if (err.response && err.response.data && err.response.data.error) {
			errors.value = [err.response.data.error];
		} else {
			errors.value = ['Erreur réseau ou serveur.'];
		}
	} finally {
		loading.value = false;
	}
};
</script>

<style scoped>
.login-page { max-width: 420px; margin: 40px auto; padding: 20px; border: 1px solid #eee; border-radius: 8px; background:#fff }
.form-group { margin-bottom: 12px }
label { display:block; margin-bottom:6px; font-weight:600 }
input { width:100%; padding:8px 10px; border:1px solid #ccc; border-radius:4px }
.btn { display:inline-block; padding:10px 16px; background:#2b6cb0; color:#fff; border:none; border-radius:6px; cursor:pointer }
.btn:disabled { opacity:0.6; cursor:not-allowed }
.errors { margin: 12px 0; color:#b00020 }
.muted { margin-top:14px; color:#666 }
</style>

