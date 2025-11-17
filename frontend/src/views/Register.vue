<template>
  <div class="register-page">
    <h1>Inscription</h1>

    <form @submit.prevent="onSubmit" class="form">
      <div class="form-group">
<<<<<<< HEAD
        <label for="last_name">Nom</label>
=======
                <label for="last_name">Nom</label>
>>>>>>> US5_6_backend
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

    const res = await axios.post('/api/auth/register', payload);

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
.register-page {
  max-width: 420px;
  margin: 40px auto;
  padding: 20px;
  border: 1px solid #eee;
  border-radius: 8px;
  background: #fff;
}
.form-group { margin-bottom: 12px; }
label { display:block; margin-bottom:6px; font-weight:600; }
input { width:100%; padding:8px 10px; border:1px solid #ccc; border-radius:4px }
.btn { display:inline-block; padding:10px 16px; background:#2b6cb0; color:#fff; border:none; border-radius:6px; cursor:pointer }
.btn:disabled { opacity:0.6; cursor:not-allowed }
.errors { margin: 12px 0; color: #b00020 }
.muted { margin-top:14px; color:#666 }
</style>
