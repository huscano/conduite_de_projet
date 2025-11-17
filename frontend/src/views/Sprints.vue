<template>
  <div class="sprints-page">
    <div class="header">
      <h1>Sprints</h1>
      <button class="btn" @click="showForm = !showForm">Nouveau Sprint</button>
    </div>

    <div v-if="showForm" class="new-sprint-form">
      <form @submit.prevent="createSprint">
        <div class="form-group">
          <label for="name">Nom</label>
          <input id="name" v-model="form.name" required />
        </div>
        <div class="form-group">
          <label for="desc">Description</label>
          <textarea id="desc" v-model="form.description" rows="3"></textarea>
        </div>

        <div class="form-group">
          <label>Selectionner des US</label>
          <div class="us-list">
            <label v-for="iss in issues" :key="iss._id || iss.issueId" class="us-item">
              <input type="checkbox" :value="getIssueId(iss)" v-model="form.userStories" />
              <span>{{ getIssueId(iss) }} - {{ iss.title }}</span>
            </label>
          </div>
        </div>

        <div class="actions">
          <button class="btn primary" type="submit">Créer Sprint</button>
          <button type="button" class="btn" @click="cancel">Annuler</button>
        </div>
      </form>
      <div v-if="formError" class="error">{{ formError }}</div>
    </div>

    <div v-if="loading" class="loader">Chargement des sprints...</div>
    <div v-if="error" class="error">{{ error }}</div>

    <table v-if="!loading && sprints.length" class="sprints-table">
      <thead>
        <tr>
          <th>ID</th>
          <th>Nom</th>
          <th>Desc</th>
          <th>US (id)</th>
          <th>Date</th>
          <th>Status</th>
          <th>Actions</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="s in sprints" :key="s._id || s.sprintId">
          <td>{{ s.sprintId }}</td>
          <td>{{ s.name }}</td>
          <td>{{ s.description }}</td>
          <td>
            <template v-if="s.userStories && s.userStories.length">
              <span class="us-badge" v-for="id in s.userStories" :key="id">{{ id }}</span>
            </template>
            <span v-else>-</span>
          </td>
          <td>{{ formatDate(s.createdAt) }}</td>
          <td>{{ s.status }}</td>
          <td>
            <button class="small-btn" @click="deleteSprint(s)">Supprimer</button>
          </td>
        </tr>
      </tbody>
    </table>

    <div v-if="!loading && sprints.length === 0" class="empty">Aucun sprint pour l'instant.</div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue';
import axios from 'axios';
import { useRoute, useRouter } from 'vue-router';

const route = useRoute();
const router = useRouter();
const projectId = route.params.id || null;

const sprints = ref([]);
const issues = ref([]);
const loading = ref(false);
const error = ref('');
const showForm = ref(false);
const formError = ref('');

const form = ref({ name: '', description: '', userStories: [] });

const getIssueId = (iss) => iss.issueId ?? iss.id ?? iss._id ?? '-';

const fetchSprints = async () => {
  loading.value = true;
  try {
    if (!projectId) return;
    const token = localStorage.getItem('token');
    if (token) axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
    const res = await axios.get(`/api/projects/${projectId}/sprints`);
    sprints.value = res.data;
    error.value = '';
  } catch (err) {
    console.error('Erreur fetch sprints', err);
    error.value = err.response?.data?.error || 'Erreur chargement sprints';
  } finally {
    loading.value = false;
  }
};

const fetchIssues = async () => {
  try {
    if (!projectId) return;
    const token = localStorage.getItem('token');
    if (token) axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
    const res = await axios.get(`/api/projects/${projectId}/issues`);
    issues.value = res.data;
  } catch (err) {
    console.warn('Unable to fetch issues for sprint form', err);
  }
};

const createSprint = async () => {
  formError.value = '';
  if (!form.value.name || !form.value.name.trim()) {
    formError.value = 'Le nom du sprint est requis.';
    return;
  }
  try {
    const payload = {
      name: form.value.name.trim(),
      description: form.value.description || '',
      userStories: form.value.userStories || []
    };
    await axios.post(`/api/projects/${projectId}/sprints`, payload);
    form.value = { name: '', description: '', userStories: [] };
    showForm.value = false;
    await fetchSprints();
  } catch (err) {
    console.error('Erreur create sprint', err);
    formError.value = err.response?.data?.error || 'Erreur création sprint';
  }
};

const deleteSprint = async (s) => {
  if (!confirm('Supprimer ce sprint ?')) return;
  try {
    await axios.delete(`/api/projects/${projectId}/sprints/${s.sprintId}`);
    await fetchSprints();
  } catch (err) {
    console.error('Erreur delete sprint', err);
    alert(err.response?.data?.error || 'Erreur suppression');
  }
};

const cancel = () => {
  showForm.value = false;
  form.value = { name: '', description: '', userStories: [] };
  formError.value = '';
};

const formatDate = (d) => {
  try { return new Date(d).toLocaleString(); } catch { return d; }
};

onMounted(async () => {
  await fetchIssues();
  await fetchSprints();
});
</script>

<style scoped>
.sprints-page { max-width:1000px; margin:20px auto; padding:12px }
.header { display:flex; justify-content:space-between; align-items:center }
.new-sprint-form { margin:12px 0; padding:12px; border:1px solid #eee; border-radius:6px }
.form-group { margin-bottom:8px }
.us-list { max-height:200px; overflow:auto; border:1px solid #f0f0f0; padding:8px }
.us-item { display:flex; gap:8px; align-items:center; margin-bottom:6px }
.sprints-table { width:100%; border-collapse:collapse; margin-top:12px }
.sprints-table th, .sprints-table td { border:1px solid #eee; padding:8px; text-align:left }
.actions { display:flex; gap:8px; justify-content:flex-end }
.small-btn { background:#eee; border-radius:6px; padding:6px 8px; cursor:pointer; border:none }
.error { color:#b00020; margin-top:8px }
.us-badge { display:inline-block; background:#f0f6ff; color:#1a202c; padding:4px 8px; margin-right:6px; border-radius:6px; font-size:0.9em }
</style>
