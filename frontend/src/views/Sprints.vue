<template>
  <Navbar />
  <div class="sprints-page">
    <div class="header">
      <div class="header-left">
        <h1>Sprints</h1>
        <router-link v-if="projectId" :to="`/projects/${projectId}`" class="btn-link small">← Retour au projet</router-link>
      </div>
      <div class="header-actions">
        <button class="small-btn primary" v-if="isProductOwner || isAdmin" @click="openModal">Nouveau Sprint</button>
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
            <button v-if="canEdit()" class="small-btn modify-btn" @click="editSprint(s)">Modifier</button>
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
import Navbar from '../components/Navbar.vue';


const route = useRoute();
const router = useRouter();
const projectId = route.params.id || null;

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

const sprints = ref([]);
const loading = ref(false);
const error = ref('');
const showDetailModal = ref(false);
const detailSprint = ref(null);
const showEditModal = ref(false);
const editingSprint = ref(null);

const currentUser = ref(null);
const isProductOwner = ref(false);

const getAuthHeaders = () => {
  const token = localStorage.getItem('token');
  return token ? { Authorization: `Bearer ${token}` } : {};
};

const fetchProjectAndUser = async () => {
  if (!projectId) return;
  try {
    const res = await axios.get(`${API_URL}/api/projects/${projectId}`, { headers: getAuthHeaders() });
    const authUser = JSON.parse(localStorage.getItem('user') || 'null');
    currentUser.value = authUser;
    if (authUser) {
      const me = (res.data.membres || []).find(
        m => m.user && (m.user._id === authUser._id || m.user._id === authUser.id || m.user === authUser._id || m.user === authUser.id)
      );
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
    const res = await axios.get(`${API_URL}/api/projects/${projectId}/sprints`, { headers: getAuthHeaders() });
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
const viewDetails = (sprint) => openDetailModal(sprint);

const openEditModal = (sprint) => {
  editingSprint.value = sprint;
  showEditModal.value = true;
};
const closeEditModal = () => {
  showEditModal.value = false;
  editingSprint.value = null;
};
const editSprint = (sprint) => openEditModal(sprint);

const onUpdated = async () => {
  showEditModal.value = false;
  editingSprint.value = null;
  await fetchSprints();
};

const canEdit = () => isProductOwner.value;
const canDelete = () => isProductOwner.value;

const deleteSprint = async (s) => {
  if (!confirm('Supprimer ce sprint ?')) return;
  try {
    await axios.delete(`${API_URL}/api/projects/${projectId}/sprints/${s.sprintId}`, { headers: getAuthHeaders() });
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
.sprints-page {
  max-width: 900px;
  margin: 24px auto;
  padding: 16px;
  background: #ffffff;
  border-radius: 12px;
  box-shadow: 0 4px 12px rgba(0,0,0,0.05);
}

/* ---------- HEADER ---------- */

.header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 12px;
  margin-bottom: 16px;
}

.header-left h1 {
  font-size: 1.8rem;
  margin: 0;
  color: #1a202c;
  margin-bottom: 20px;
}

.header-actions {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
  align-items: center;
}

/* ---------- LINKS & BUTTONS ---------- */

.btn-link.small {
  padding: 6px 12px;
  border-radius: 8px;
  background: #eef6ff;
  color: #1a202c;
  border: 1px solid #dbeafe;
  transition: background 0.2s;
  text-decoration: none;
}
.btn-link.small:hover {
  background: #dbeafe;
}

.btn {
  padding: 6px 20px;
  border-radius: 3px;
  border: 1px solid #cbd5e1;
  cursor: pointer;
  transition: background 0.2s, transform 0.1s;
}
.btn:hover {
  background-color: #b5b5b5;
}

.small-btn {
  padding: 6px 12px;
  border-radius: 8px;
  border: 1px solid transparent;
  font-size: 0.8rem;
  font-weight: 500;
  margin: 0 3px;
  cursor: pointer;
  transition: background 0.2s;
}

.small-btn.primary {
  background: #2b6cb0;
  color: #fff;
}
.small-btn.primary:hover {
  background: #1f5a91;
}

.modify-btn { background:#2b6cb0; color:#fff }
.modify-btn:hover { background:#1f5a91 }

.delete-btn { background:#e53e3e; color:#fff }
.delete-btn:hover { background:#c53030 }

/* ---------- TABLE ---------- */

.sprints-table {
  width: 100%;
  border-collapse: collapse;
  margin-top: 16px;
  border-radius: 8px;
  overflow: hidden;
  box-shadow: 0 2px 6px rgba(0,0,0,0.05);
}

.sprints-table th,
.sprints-table td {
  padding: 12px 10px;
  text-align: left;
  border-bottom: 1px solid #e2e8f0;
}

.sprints-table th {
  background: #f1f5f9;
  font-weight: 600;
  color: #1a202c;
  user-select: none;
}

.sprints-table tbody tr:hover {
  background: #f7fafc;
}

/* ---------- BADGES ---------- */

.us-badge {
  display: inline-block;
  background: #f0f6ff;
  color: #1a202c;
  padding: 4px 8px;
  margin-right: 6px;
  border-radius: 6px;
  font-size: 0.9em;
}

.status-badge {
  display: inline-block;
  padding: 4px 10px;
  border-radius: 12px;
  font-size: 0.8rem;
  font-weight: 600;
}

.status-planned {
  background:#e8f5e9;
  color:#388e3c;
}
.status-in-progress {
  background:#fff3e0;
  color:#f57c00;
}
.status-completed {
  background:#e3f2fd;
  color:#1976d2;
}

/* ---------- STATE TEXT ---------- */

.loader, .error, .empty {
  margin-top: 16px;
  font-weight: 500;
}

.loader { color: #3b82f6; }
.error { color: #b00020; }
.empty { color: #718096; font-style: italic; }
</style>

