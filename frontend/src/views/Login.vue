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

		<p class="muted">
			Pas de compte ?
			<router-link to="/register">S'inscrire</router-link>
		</p>
	</div>
</template>

<script setup>
import { reactive, ref } from 'vue';
import { useRouter } from 'vue-router';
import { useAuthStore } from '../stores/useAuthStore';

const router = useRouter();
const auth = useAuthStore();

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
	errors.value = [];

	try {
		// appel du store
		await auth.login(form.email, form.password);

		// redirection vers la page principale
		router.push('/projects');
	} catch (err) {
		console.error('Login error', err);

		if (err.response?.data?.error) {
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
/* Conteneur principal */
.login-page {
  max-width: 400px;
  margin: 10% auto;
  padding: 40px 30px;
  border-radius: 16px;
  background: #ffffff;
  box-shadow: 0 10px 30px rgba(0,0,0,0.1);
  font-family: 'Inter', sans-serif;
  transition: all 0.3s ease;
}

.login-page h1 {
  text-align: center;
  margin-bottom: 30px;
  color: #1a202c;
  font-size: 2rem;
}

/* Formulaire */
.form-group {
  margin-bottom: 20px;
  position: relative;
}

label {
  display: block;
  margin-bottom: 6px;
  font-weight: 600;
  color: #4a5568;
  font-size: 0.95rem;
}

input {
  width: 90%;
  margin: 0 auto;
  padding: 12px 14px;
  border: 1px solid #cbd5e0;
  border-radius: 8px;
  font-size: 1rem;
  transition: all 0.3s ease;
}

input:focus {
  outline: none;
  border-color: #3182ce;
  box-shadow: 0 0 0 3px rgba(49,130,206,0.2);
}

/* Bouton */
.btn {
  display: block;
  width: 100%;
  padding: 12px 0;
  margin-top: 10px;
  background: linear-gradient(90deg, #3182ce, #63b3ed);
  color: #fff;
  font-weight: 600;
  border: none;
  border-radius: 10px;
  cursor: pointer;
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
  margin: 15px 0;
  padding: 12px;
  background: #fed7d7;
  color: #c53030;
  border-radius: 8px;
  font-size: 0.9rem;
}

/* Lien de création de compte */
.muted {
  margin-top: 20px;
  text-align: center;
  font-size: 0.9rem;
  color: #718096;
}

.muted a {
  color: #3182ce;
  text-decoration: none;
  font-weight: 500;
  transition: all 0.3s ease;
}

.muted a:hover {
  text-decoration: underline;
}

/* Animation apparence */
.login-page {
  opacity: 0;
  transform: translateY(-20px);
  animation: fadeIn 0.5s forwards;
}

@keyframes fadeIn {
  to {
    opacity: 1;
    transform: translateY(0);
  }
}
</style>

