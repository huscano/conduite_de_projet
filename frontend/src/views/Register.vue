<template>
  <div class="register-page">
    <h1>Inscription</h1>

    <form @submit.prevent="onSubmit" class="form">
      <div class="form-group">
        <label for="last_name">Nom</label>
        <input id="last_name" v-model="form.last_name" type="text" required />
      </div>

      <div class="form-group">
        <label for="first_name">Prénom</label>
        <input id="first_name" v-model="form.first_name" type="text" required />
      </div>

      <div class="form-group">
        <label for="email">Email</label>
        <input id="email" v-model="form.email" type="email" required />
      </div>

      <div class="form-group">
        <label for="password">Mot de passe</label>
        <input id="password" v-model="form.password" type="password" required minlength="6" />
      </div>

      <div class="form-group">
        <label for="confirm">Confirmez le mot de passe</label>
        <input id="confirm" v-model="form.confirmPassword" type="password" required />
      </div>

      <div v-if="errors.length" class="errors">
        <ul>
          <li v-for="(err, i) in errors" :key="i">{{ err }}</li>
        </ul>
      </div>

      <button :disabled="loading" type="submit" class="btn">
        {{ loading ? 'Inscription...' : "S'inscrire" }}
      </button>
    </form>

    <p class="muted">Vous avez déjà un compte ? <router-link to="/login">Connexion</router-link></p>
  </div>
</template>

<script setup>
import { reactive, ref } from 'vue';
import { useRouter } from 'vue-router';
import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';


const router = useRouter();

const form = reactive({
  last_name: '',
  first_name: '',
  email: '',
  password: '',
  confirmPassword: ''
});

const errors = ref([]);
const loading = ref(false);

const validate = () => {
  errors.value = [];

  if (!form.last_name.trim()) errors.value.push('Le nom est requis.');
  if (!form.first_name.trim()) errors.value.push('Le prénom est requis.');

  const emailRe = /^(([^<>()[\]\\.,;:\s@"]+(\.[^<>()[\]\\.,;:\s@"]+)*)|(".+"))@(([^<>()[\]\\.,;:\s@"]+\.)+[^<>()[\]\\.,;:\s@"]{2,})$/i;
  if (!emailRe.test(form.email)) errors.value.push("L'email n'est pas valide.");

  if (form.password.length < 6) errors.value.push('Le mot de passe doit contenir au moins 6 caractères.');
  if (form.password !== form.confirmPassword) errors.value.push('Les mots de passe ne correspondent pas.');

  return errors.value.length === 0;
};

const onSubmit = async () => {
  if (!validate()) return;

  loading.value = true;
  try {
    // envoi au backend (route /api/auth/register)
    const payload = {
      nom: form.last_name,
      prenom: form.first_name,
      email: form.email,
      password: form.password
    };

  const res = await axios.post(`${API_URL}/api/auth/register`, payload);

    // réussite
    // vous pouvez ajuster le comportement selon la réponse de votre back
    console.log('Registration success', res.data);
    // rediriger vers la page de connexion
    router.push('/login');
  } catch (err) {
    console.error(err);
    if (err.response && err.response.data && err.response.data.error) {
      errors.value = [err.response.data.error];
    } else if (err.response && err.response.data && err.response.data.message) {
      errors.value = [err.response.data.message];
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
.register-page {
  max-width: 400px;
  margin: 5% auto; /* moins d'espace vertical pour réduire la hauteur globale */
  padding: 30px 25px; /* padding plus compact */
  border-radius: 16px;
  background: #ffffff;
  box-shadow: 0 10px 30px rgba(0,0,0,0.1);
  font-family: 'Inter', sans-serif;
  transition: all 0.3s ease;
}

.register-page h1 {
  text-align: center;
  margin-bottom: 20px; /* réduit l'espace sous le titre */
  color: #1a202c;
  font-size: 1.8rem; /* légèrement plus petit */
}

/* Formulaire */
.form-group {
  margin-bottom: 15px; /* moins d'espacement entre les champs */
  position: relative;
}

label {
  display: block;
  margin-bottom: 4px; /* réduit l'espace au-dessus des inputs */
  font-weight: 600;
  color: #4a5568;
  font-size: 0.9rem; /* légèrement plus petit */
}

input {
  width: 90%;
  margin: 0 auto;
  padding: 10px 12px; /* padding réduit */
  border: 1px solid #cbd5e0;
  border-radius: 8px;
  font-size: 0.95rem;
  transition: all 0.3s ease;
  display: block;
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
  padding: 10px 0; /* padding réduit */
  margin-top: 10px;
  background: linear-gradient(90deg, #3182ce, #63b3ed);
  color: #fff;
  font-weight: 600;
  border: none;
  border-radius: 10px;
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
  font-size: 0.85rem;
}

/* Lien de connexion */
.muted {
  margin-top: 15px;
  text-align: center;
  font-size: 0.85rem;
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
.register-page {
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
