<template>
  <Navbar />
  <div class="issues-page">
    <div class="header">
      <div class="header-left">
        <h1>Issues (US)</h1>
        <router-link v-if="projectId" :to="`/projects/${projectId}`" class="btn-link small">← Retour au projet</router-link>
      </div>
    <div class="header-actions">
      <input class="search" v-model="searchQuery" placeholder="Rechercher par titre, description, auteur..." />
      <div class="sort-controls">
          <label>Tri:</label>
          <select v-model="sortKey" class="sort-selecter">
            <option value="issueId">ID</option>
            <option value="priority">Priorité</option>
            <option value="status">Statut</option>
            <option value="createdAt">Date</option>
          </select>
          <button class="small-btn" @click="toggleSortDir">{{ sortDir === 'asc' ? '↑' : '↓' }}</button>
        </div>
        <button class="small-btn primary" v-if="isProductOwner || isAdmin" @click="openModal">Nouvelle US</button>
      </div>
    </div>

    <CreateIssueModal v-if="showModal" :projectId="projectId" @created="onCreated" @cancel="closeModal" />
    <EditIssueModal v-if="showEditModal" :projectId="projectId" :issue="editingIssue" @updated="onUpdated" @cancel="closeEditModal" />
    <DetailIssueModal v-if="showDetailModal" :issue="detailIssue" @close="closeDetailModal" />

    <div v-if="loading" class="loader">Chargement des US...</div>
    <div v-if="error" class="error">{{ error }}</div>

    <table v-if="!loading && filteredIssues.length" class="issues-table">
      <thead>
        <tr>
          <th @click="setSort('issueId')">ID</th>
          <th @click="setSort('title')">Titre</th>
          <th @click="setSort('priority')">Priorité</th>
          <th @click="setSort('status')">Statut</th>
          <th>Auteur</th>
          <th @click="setSort('createdAt')">Date</th>
          <th>Actions</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="iss in filteredIssues" :key="iss._id || iss.id || iss.issueId">
          <td>{{ getIssueId(iss) }}</td>
          <td>{{ iss.title }}</td>
          <td>
            <span :class="['priority-badge', 'priority-' + (iss.priority || 'Medium').toLowerCase()]">
              {{ iss.priority || 'Medium' }}
            </span>
          </td>
          <td>
            <span :class="['status-badge', 'status-' + (iss.status || 'Open').toLowerCase().replace(/ /g,'-')]">
              {{ iss.status || 'Open' }}
            </span>
          </td>
          <td>{{ getAuthorLabel(iss) }}</td>
          <td>{{ formatDate(iss.createdAt) }}</td>
          <td>
            <button class="small-btn details-btn" @click="viewDetails(iss)">Détails</button>
            <button v-if="canEdit(iss)" class="small-btn modify-btn" @click="editIssue(iss)">Modifier</button>
            <button v-if="canDelete(iss)" class="small-btn delete-btn" @click="deleteIssue(iss)">Supprimer</button>
          </td>
        </tr>
      </tbody>
    </table>

    <div v-if="!loading && filteredIssues.length === 0" class="empty">Aucune US trouvée.</div>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted, computed } from 'vue';
import axios from 'axios';
import { useRoute } from 'vue-router';
import CreateIssueModal from '../components/CreateIssueModal.vue';
import EditIssueModal from '../components/EditIssueModal.vue';
import DetailIssueModal from '../components/DetailIssueModal.vue';
import Navbar from '../components/Navbar.vue';


// Backend URL via VITE_API_URL ou relatif
const API_URL = import.meta.env.VITE_API_URL || '';

// Router
const route = useRoute();
const projectId = route.params.id || null;

// Data
const issues = ref([]);
const loading = ref(false);
const error = ref('');
const searchQuery = ref('');
const sortKey = ref('issueId');
const sortDir = ref('asc');

const showModal = ref(false);
const showEditModal = ref(false);
const editingIssue = ref(null);
const showDetailModal = ref(false);
const detailIssue = ref(null);

const currentUser = ref(null);
const isProductOwner = ref(false);

// --- FETCH ISSUES ---
const fetchIssues = async () => {
  loading.value = true;
  try {
    if (projectId) {
      const token = localStorage.getItem('token');
      if (token) axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;

      const res = await axios.get(`${API_URL}/api/projects/${projectId}/issues`);
      issues.value = res.data;
      error.value = '';
    } else {
      issues.value = [];
    }
  } catch (err) {
    console.error('Erreur fetch issues', err);
    error.value = err.response?.data?.error || 'Erreur chargement US';
  } finally {
    loading.value = false;
  }
};

// --- FETCH PROJECT AND USER ---
const fetchProjectAndUser = async () => {
  if (!projectId) return;
  try {
    const token = localStorage.getItem('token');
    if (token) axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;

    const res = await axios.get(`${API_URL}/api/projects/${projectId}`);
    const authUser = JSON.parse(localStorage.getItem('user') || 'null');
    currentUser.value = authUser;

    if (authUser) {
      const me = (res.data.membres || []).find(
        m => m.user && (m.user._id === authUser._id || m.user._id === authUser.id)
      );
      if (me && me.job === 'Product Owner') isProductOwner.value = true;
    }
  } catch (err) {
    console.warn('Unable to fetch project for role detection', err);
  }
};

const openModal = () => {
  if (!isProductOwner.value) {
    alert('Seul le Product Owner peut créer des User Stories');
    return;
  }
  showModal.value = true;
};
const closeModal = () => { showModal.value = false; };

const openEditModal = (issue) => {
  editingIssue.value = issue;
  showEditModal.value = true;
};
const closeEditModal = () => {
  showEditModal.value = false;
  editingIssue.value = null;
};
const openDetailModal = (issue) => {
  detailIssue.value = issue;
  showDetailModal.value = true;
};
const closeDetailModal = () => {
  showDetailModal.value = false;
  detailIssue.value = null;
};

// Open details from table action
const viewDetails = (issue) => {
  openDetailModal(issue);
};

const onCreated = async () => {
  showModal.value = false;
  await fetchIssues();
};
const onUpdated = async () => {
  showEditModal.value = false;
  editingIssue.value = null;
  await fetchIssues();
};

// --- SORTING & FILTERING ---
const priorityOrder = { Low: 1, Medium: 2, High: 3 };
const statusOrder = { Open: 1, 'In Progress': 2, Done: 3 };

const filteredIssues = computed(() => {
  let list = Array.isArray(issues.value) ? [...issues.value] : [];

  const q = (searchQuery.value || '').trim().toLowerCase();
  if (q) {
    list = list.filter(i => {
      const id = String(i.issueId ?? i.id ?? i._id);
      const title = (i.title || '').toLowerCase();
      const desc = (i.description || '').toLowerCase();
      const pr = (i.priority || '').toLowerCase();
      const st = (i.status || '').toLowerCase();
      const auth = String(i.createdBy || '').toLowerCase();
      return id.includes(q) || title.includes(q) || desc.includes(q) || pr.includes(q) || st.includes(q) || auth.includes(q);
    });
  }

  const key = sortKey.value;
  list.sort((a, b) => {
    let va, vb;
    if (key === 'issueId') {
      va = Number(a.issueId ?? a.id ?? 0);
      vb = Number(b.issueId ?? b.id ?? 0);
      return sortDir.value === 'asc' ? va - vb : vb - va;
    }
    if (key === 'priority') {
      va = priorityOrder[a.priority] || 2;
      vb = priorityOrder[b.priority] || 2;
      return sortDir.value === 'asc' ? va - vb : vb - va;
    }
    if (key === 'status') {
      va = statusOrder[a.status] || 1;
      vb = statusOrder[b.status] || 1;
      return sortDir.value === 'asc' ? va - vb : vb - va;
    }
    if (key === 'createdAt') {
      va = new Date(a.createdAt).getTime() || 0;
      vb = new Date(b.createdAt).getTime() || 0;
      return sortDir.value === 'asc' ? va - vb : vb - va;
    }
    va = String(a[key] || '').toLowerCase();
    vb = String(b[key] || '').toLowerCase();
    if (va < vb) return sortDir.value === 'asc' ? -1 : 1;
    if (va > vb) return sortDir.value === 'asc' ? 1 : -1;
    return 0;
  });

  return list;
});

const setSort = (key) => {
  if (sortKey.value === key) sortDir.value = sortDir.value === 'asc' ? 'desc' : 'asc';
  else { sortKey.value = key; sortDir.value = 'asc'; }
};
const toggleSortDir = () => { sortDir.value = sortDir.value === 'asc' ? 'desc' : 'asc'; };

// --- UTILITIES ---
const getIssueId = (iss) => iss.issueId ?? iss.id ?? iss._id ?? '-';
const getAuthorLabel = (iss) => {
  const cb = iss.createdBy;
  if (!cb) return '-';
  return typeof cb === 'string' ? cb : cb.email || cb.nom || cb.firstName || cb._id || '-';
};
const formatDate = (d) => {
  try { return new Date(d).toLocaleString(); } catch { return d; }
};

// --- PERMISSIONS ---
const canDelete = (iss) => {
  // Only Product Owner can delete User Stories in the UI
  return isProductOwner.value;
};
const canEdit = (iss) => isProductOwner.value;

// --- ISSUE ACTIONS ---
const editIssue = (issue) => openEditModal(issue);
const deleteIssue = async (issue) => {
  if (!projectId) {
    issues.value = issues.value.filter(i => (i.id || i._id) !== (issue.id || issue._id));
    return;
  }
  if (!confirm('Supprimer cette User Story ?')) return;

  try {
    const token = localStorage.getItem('token');
    if (token) axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
    const issueIdParam = issue.issueId ?? issue.id ?? issue._id;
    await axios.delete(`${API_URL}/api/projects/${projectId}/issues/${issueIdParam}`);
    await fetchIssues();
  } catch (err) {
    console.error('Erreur delete issue', err);
    error.value = err.response?.data?.error || 'Erreur suppression';
    alert(error.value);
  }
};

// --- MOUNT ---
onMounted(async () => {
  await fetchProjectAndUser();
  await fetchIssues();
});
</script>


<style scoped>
.issues-page {
  max-width: 900px;
  margin: 24px auto;
  padding: 16px;
  background: #ffffff;
  border-radius: 12px;
  box-shadow: 0 4px 12px rgba(0,0,0,0.05);
}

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

.search {
  padding: 8px 12px;
  border-radius: 8px;
  border: 1px solid #cbd5e1;
  outline: none;
  transition: border-color 0.2s;
}
.search:focus {
  border-color: #3b82f6;
}

.sort-controls {
  display: flex;
  gap: 8px;
  align-items: center;
}

.sort-controls label {
  font-weight: 500;
  color: #1a202c;
}

.small-btn {
  padding: 6px 12px;
  border-radius: 6px;
  border: none;
  cursor: pointer;
  background: #e2e8f0;
  transition: background 0.2s;
  margin-right: 4px;
  font-size: 0.85rem;
}

.sort-selecter {
  padding: 6px 20px;
  border-radius: 3px;
  border: 1px solid #cbd5e1;
  margin: 0 5px;
}

.small-btn {
  cursor: pointer;
  transition: background 0.2s, transform 0.1s;
}
.small-btn:hover {
  background-color: #b5b5b5;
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

.issues-table {
  width: 100%;
  border-collapse: collapse;
  margin-top: 16px;
  border-radius: 8px;
  overflow: hidden;
  box-shadow: 0 2px 6px rgba(0,0,0,0.05);
}

.issues-table th, .issues-table td {
  padding: 12px 10px;
  text-align: left;
  border-bottom: 1px solid #e2e8f0;
}

.issues-table th {
  background: #f1f5f9;
  font-weight: 600;
  color: #1a202c;
  cursor: pointer;
  user-select: none;
}

.issues-table tbody tr:hover {
  background: #f7fafc;
}

.priority-badge, .status-badge {
  display: inline-block;
  padding: 4px 10px;
  border-radius: 12px;
  font-size: 0.8rem;
  font-weight: 600;
}

.priority-low { background:#e3f2fd; color:#1976d2; }
.priority-medium { background:#fff3e0; color:#f57c00; }
.priority-high { background:#ffebee; color:#d32f2f; }

.status-open { background:#e8f5e9; color:#388e3c; }
.status-in-progress { background:#fff3e0; color:#f57c00; }
.status-done { background:#e3f2fd; color:#1976d2; }

.loader, .error, .empty {
  margin-top: 16px;
  font-weight: 500;
}

.loader { color: #3b82f6; }
.error { color: #b00020; }
.empty { color: #718096; font-style: italic; }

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


</style>
