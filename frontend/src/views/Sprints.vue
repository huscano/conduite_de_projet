<template>
  <div class="sprints-page">
    <div class="header">
      <div class="header-left">
        <h1>Sprints</h1>
        <router-link v-if="projectId" :to="`/projects/${projectId}`" class="btn-link small">← Retour au projet</router-link>
      </div>
      <div class="header-actions">
        <button class="btn" @click="openModal">Nouveau Sprint</button>
      </div>
    </div>

    <DetailSprintModal v-if="showDetailModal" :sprint="detailSprint" @close="closeDetailModal" />
    <EditSprintModal v-if="showEditModal" :projectId="projectId" :sprint="editingSprint" @updated="onUpdated" @cancel="closeEditModal" />

    <div v-if="loading" class="loader">Chargement des sprints...</div>
    <div v-if="error" class="error">{{ error }}</div>

    <table v-if="!loading && sprints.length" class="sprints-table">
      <thead>
        <tr>
          <th>ID</th>
          <th>Nom</th>
          <th>Description</th>
          <th>US (id)</th>
          <th>Statut</th>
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
          <td>
            <span :class="['status-badge', 'status-' + (s.status || 'Planned').toLowerCase().replace(/ /g,'-')]">
              {{ s.status || 'Planned' }}
            </span>
          </td>
          <td>
            <button class="small-btn details-btn" @click="viewDetails(s)">Détails</button>
            <button v-if="canEdit()" class="small-btn edit-btn" @click="editSprint(s)">Modifier</button>
            <button v-if="canDelete()" class="small-btn delete-btn" @click="deleteSprint(s)">Supprimer</button>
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
import DetailSprintModal from '../components/DetailSprintModal.vue';
import EditSprintModal from '../components/EditSprintModal.vue';

const route = useRoute();
const router = useRouter();
const projectId = route.params.id || null;

const sprints = ref([]);
const loading = ref(false);
const error = ref('');
const showDetailModal = ref(false);
const detailSprint = ref(null);
const showEditModal = ref(false);
const editingSprint = ref(null);

const currentUser = ref(null);
const isProductOwner = ref(false);

const fetchProjectAndUser = async () => {
  if (!projectId) return;
  try {
    const token = localStorage.getItem('token');
    if (token) axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
    const res = await axios.get(`/api/projects/${projectId}`);
    const authUser = JSON.parse(localStorage.getItem('user') || 'null');
    currentUser.value = authUser;
    if (authUser) {
      const me = (res.data.membres || []).find(m => m.user && (m.user._id === authUser._id || m.user._id === authUser.id || m.user === authUser._id || m.user === authUser.id));
      if (me && me.job === 'Product Owner') isProductOwner.value = true;
    }
  } catch (err) {
    console.warn('Unable to fetch project for role detection', err);
  }
};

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

const openModal = () => {
  if (!isProductOwner.value) {
    alert('Seul le Product Owner peut créer des sprints');
    return;
  }
  // Open create sprint modal: reuse EditSprintModal in create mode
  editingSprint.value = null;
  showEditModal.value = true;
};

const openDetailModal = (sprint) => {
  detailSprint.value = sprint;
  showDetailModal.value = true;
};

const closeDetailModal = () => {
  showDetailModal.value = false;
  detailSprint.value = null;
};

const viewDetails = (sprint) => {
  openDetailModal(sprint);
};

const openEditModal = (sprint) => {
  editingSprint.value = sprint;
  showEditModal.value = true;
};

const closeEditModal = () => {
  showEditModal.value = false;
  editingSprint.value = null;
};

const editSprint = (sprint) => {
  openEditModal(sprint);
};

const onUpdated = async (updated) => {
  showEditModal.value = false;
  editingSprint.value = null;
  await fetchSprints();
};

const canEdit = () => {
  return isProductOwner.value;
};

const canDelete = () => {
  return isProductOwner.value;
};

const deleteSprint = async (s) => {
  if (!confirm('Supprimer ce sprint ?')) return;
  try {
    const token = localStorage.getItem('token');
    if (token) axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
    await axios.delete(`/api/projects/${projectId}/sprints/${s.sprintId}`);
    await fetchSprints();
  } catch (err) {
    console.error('Erreur delete sprint', err);
    error.value = err.response?.data?.error || 'Erreur suppression';
    alert(error.value);
  }
};

onMounted(async () => {
  await fetchProjectAndUser();
  await fetchSprints();
});
</script>

<style scoped>
.sprints-page { max-width:1000px; margin:20px auto; padding:12px }
.header { display:flex; justify-content:space-between; align-items:center }
.header-left { display:flex; flex-direction:column; gap:6px }
.header-actions { display:flex; gap:8px; align-items:center }
.btn-link.small { display:inline-block; padding:6px 10px; background:#eef6ff; color:#1a202c; border-radius:6px; text-decoration:none; border:1px solid #dbeafe }
.btn { background:#2b6cb0; color:#fff; padding:8px 12px; border-radius:6px; border:none; cursor:pointer }
.btn:hover { background:#225ea8 }
.loader { color:#2b6cb0; margin:8px 0 }
.error { color:#b00020; margin-top:8px }
.sprints-table { width:100%; border-collapse:collapse; margin-top:12px }
.sprints-table th, .sprints-table td { border:1px solid #eee; padding:8px; text-align:left }
.sprints-table th { background:#f7fafc; cursor:pointer }
.small-btn { border-radius:6px; padding:6px 8px; cursor:pointer; border:none; font-size:0.85em }
.small-btn.details-btn { background:#2b6cb0; color:#fff; margin-right:6px }
.small-btn.edit-btn { background:#4caf50; color:#fff; margin-right:6px }
.small-btn.delete-btn { background:#f44336; color:#fff }
.empty { color:#666; margin-top:12px }
.us-badge { display:inline-block; background:#f0f6ff; color:#1a202c; padding:4px 8px; margin-right:6px; border-radius:6px; font-size:0.9em }
.status-badge { display:inline-block; padding:4px 10px; border-radius:4px; font-size:0.85em; font-weight:600 }
.status-planned { background:#e8f5e9; color:#388e3c }
.status-in-progress { background:#fff3e0; color:#f57c00 }
.status-completed { background:#e3f2fd; color:#1976d2 }
</style>
