<template>
  <div class="releases-list">
    <h2>Releases du projet</h2>

    <div v-if="loading" class="loader">Chargement des releases...</div>
    <div v-if="error" class="error">{{ error }}</div>

    <div v-if="!loading && releases.length" class="releases-table-container">
      <table class="releases-table">
        <thead>
          <tr>
            <th>Version</th>
            <th>Nom</th>
            <th>Description</th>
            <th>Date prévue</th>
            <th>Statut</th>
            <th>Sprints</th>
            <th>Tâches</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="rel in releases" :key="rel._id || rel.releaseId">
            <td><strong>{{ rel.version }}</strong></td>
            <td>{{ rel.name }}</td>
            <td>{{ rel.description || '-' }}</td>
            <td>{{ formatDate(rel.date) }}</td>
            <td>
              <span :class="['status-badge', 'status-' + (rel.status || 'Planned').toLowerCase().replace(/ /g, '-')]">
                {{ rel.status || 'Planned' }}
              </span>
            </td>
            <td>{{ rel.sprints ? rel.sprints.join(', ') : '-' }}</td>
            <td>{{ rel.tasks ? rel.tasks.join(', ') : '-' }}</td>
            <td>
              <button v-if="canManageReleases" class="small-btn edit-btn" @click="editRelease(rel)">Modifier</button>
              <button v-if="canManageReleases" class="small-btn delete-btn" @click="deleteRelease(rel)">Supprimer</button>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <div v-if="!loading && !releases.length" class="empty">Aucune release pour l'instant.</div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue';
import axios from 'axios';
import { useRoute } from 'vue-router';

const route = useRoute();
const projectId = route.params.id || null;

const releases = ref([]);
const loading = ref(false);
const error = ref('');
const canManageReleases = ref(false);

const props = defineProps({
  project: { type: Object, default: null }
});

const emits = defineEmits(['edit', 'refresh']);

const fetchReleases = async () => {
  loading.value = true;
  try {
    if (!projectId) return;
    const token = localStorage.getItem('token');
    if (token) axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
    const res = await axios.get(`/api/projects/${projectId}/releases`);
    releases.value = res.data;
    error.value = '';
  } catch (err) {
    console.error('Erreur fetch releases', err);
    error.value = err.response?.data?.error || 'Erreur chargement releases';
  } finally {
    loading.value = false;
  }
};

const checkManagePermission = () => {
  if (!props.project) return;

  const authUser = JSON.parse(localStorage.getItem('user') || 'null');
  if (!authUser) return;

  const isAdmin = props.project.adminId && (props.project.adminId._id === authUser._id || props.project.adminId._id === authUser.id);
  const isManager = (props.project.membres || []).some(m => {
    const uid = (m.user && (m.user._id || m.user.id || m.user)) || m.user;
    return String(uid) === String(authUser._id) && m.job === 'Manager';
  });

  canManageReleases.value = isAdmin || isManager;
};

const formatDate = (d) => {
  try {
    if (!d) return '-';
    return new Date(d).toLocaleDateString('fr-FR');
  } catch {
    return d || '-';
  }
};

const editRelease = (rel) => emits('edit', rel);

const deleteRelease = async (rel) => {
  if (!confirm('Supprimer cette release ?')) return;
  try {
    const token = localStorage.getItem('token');
    if (token) axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
    await axios.delete(`/api/projects/${projectId}/releases/${rel.releaseId}`);
    await fetchReleases();
    emits('refresh');
  } catch (err) {
    console.error('Erreur delete release', err);
    alert(err.response?.data?.error || 'Erreur suppression release');
  }
};

onMounted(async () => {
  await fetchReleases();
  checkManagePermission();
});
</script>

<style scoped>
.releases-list { margin-top:24px }
.loader { color:#2b6cb0; margin:8px 0 }
.error { color:#b00020; margin-top:8px }
.releases-table-container { margin-top:12px; overflow-x:auto }
.releases-table { width:100%; border-collapse:collapse }
.releases-table th, .releases-table td { border:1px solid #eee; padding:8px; text-align:left }
.releases-table th { background:#f7fafc; font-weight:600 }
.small-btn { background:#eee; border-radius:6px; padding:6px 8px; cursor:pointer; border:none; margin-right:4px; font-size:0.85em }
.small-btn:hover { background:#ddd }
.edit-btn { background:#2b6cb0; color:#fff }
.edit-btn:hover { background:#1f5a91 }
.delete-btn { background:#f44336; color:#fff }
.delete-btn:hover { background:#da190b }
.empty { color:#666; margin-top:12px }
.status-badge { display:inline-block; padding:4px 10px; border-radius:4px; font-size:0.85em; font-weight:600 }
.status-planned { background:#e8f5e9; color:#388e3c }
.status-in-progress { background:#fff3e0; color:#f57c00 }
.status-released { background:#e3f2fd; color:#1976d2 }
.status-cancelled { background:#ffebee; color:#d32f2f }
</style>
