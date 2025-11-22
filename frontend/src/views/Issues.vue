<template>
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
          <select v-model="sortKey">
            <option value="issueId">ID</option>
            <option value="priority">Priorité</option>
            <option value="status">Statut</option>
            <option value="createdAt">Date</option>
          </select>
          <button class="btn" @click="toggleSortDir">{{ sortDir === 'asc' ? '↑' : '↓' }}</button>
        </div>
        <button class="btn" @click="openModal">Nouvelle US</button>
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
            <button v-if="canEdit(iss)" class="small-btn edit-btn" @click="editIssue(iss)">Modifier</button>
            <button v-if="canDelete(iss)" class="small-btn delete-btn" @click="deleteIssue(iss)">Supprimer</button>
          </td>
        </tr>
      </tbody>
    </table>

    <div v-if="!loading && filteredIssues.length === 0" class="empty">Aucune US trouvée.</div>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue';
import axios from 'axios';
import { useRoute } from 'vue-router';
import CreateIssueModal from '../components/CreateIssueModal.vue';
import EditIssueModal from '../components/EditIssueModal.vue';
import DetailIssueModal from '../components/DetailIssueModal.vue';

const route = useRoute();
// projectId can be passed as a prop via router props or taken from params
const projectId = route.params.id || null;

const issues = ref([]);
const loading = ref(false);
const showForm = ref(false);
const formError = ref('');
const showModal = ref(false);
const showEditModal = ref(false);
const editingIssue = ref(null);
const showDetailModal = ref(false);
const detailIssue = ref(null);
const error = ref('');
const searchQuery = ref('');
const sortKey = ref('issueId');
const sortDir = ref('asc');

const form = reactive({ title: '', description: '' });
const currentUser = ref(null);
const isProductOwner = ref(false);

const fetchIssues = async () => {
  loading.value = true;
  try {
    if (projectId) {
      const token = localStorage.getItem('token');
      if (token) axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
      const res = await axios.get(`/api/projects/${projectId}/issues`);
      issues.value = res.data;
      error.value = '';
    } else {
      // no backend endpoint: keep local empty list
      issues.value = [];
    }
  } catch (err) {
    console.error('Erreur fetch issues', err);
    error.value = err.response?.data?.error || 'Erreur chargement US';
  } finally {
    loading.value = false;
  }
};

// fetch project to discover current user's role/job (to show delete button when allowed)
const fetchProjectAndUser = async () => {
  if (!projectId) return;
  try {
    const token = localStorage.getItem('token');
    if (token) axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
    const res = await axios.get(`/api/projects/${projectId}`);
    // project contains membres with job & user references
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

const onCreated = async (created) => {
  // when modal emits created, refresh list
  showModal.value = false;
  await fetchIssues();
};

const onUpdated = async (updated) => {
  // when modal emits updated, refresh list
  showEditModal.value = false;
  editingIssue.value = null;
  await fetchIssues();
};

const openDetailModal = (issue) => {
  detailIssue.value = issue;
  showDetailModal.value = true;
};
const closeDetailModal = () => {
  showDetailModal.value = false;
  detailIssue.value = null;
};

const viewDetails = (issue) => {
  openDetailModal(issue);
};

const setSort = (key) => {
  if (sortKey.value === key) {
    sortDir.value = sortDir.value === 'asc' ? 'desc' : 'asc';
  } else {
    sortKey.value = key;
    sortDir.value = 'asc';
  }
};

const toggleSortDir = () => { sortDir.value = sortDir.value === 'asc' ? 'desc' : 'asc'; };

const getIssueId = (iss) => iss.issueId ?? iss.id ?? iss._id ?? '-';

const getAuthorLabel = (iss) => {
  const cb = iss.createdBy;
  if (!cb) return '-';
  if (typeof cb === 'string') return cb;
  // if populated
  return cb.email || cb.nom || cb.firstName || cb._id || '-';
};

import { computed } from 'vue';

const priorityOrder = { Low: 1, Medium: 2, High: 3 };
const statusOrder = { Open: 1, 'In Progress': 2, Done: 3 };

const filteredIssues = computed(() => {
  let list = Array.isArray(issues.value) ? issues.value.slice() : [];

  const q = (searchQuery.value || '').trim().toLowerCase();
  if (q) {
    list = list.filter(i => {
      const id = String(getIssueId(i));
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
      va = new Date(a.createdAt || a.createdAt).getTime() || 0;
      vb = new Date(b.createdAt || b.createdAt).getTime() || 0;
      return sortDir.value === 'asc' ? va - vb : vb - va;
    }
    // fallback: string compare
    va = String(a[key] || '').toLowerCase();
    vb = String(b[key] || '').toLowerCase();
    if (va < vb) return sortDir.value === 'asc' ? -1 : 1;
    if (va > vb) return sortDir.value === 'asc' ? 1 : -1;
    return 0;
  });

  return list;
});

const canDelete = (iss) => {
  try {
    if (isProductOwner.value) return true;
    const authUser = currentUser.value;
    if (!authUser) return false;
    const createdBy = iss.createdBy;
    if (!createdBy) return false;
    // createdBy may be id string or object with _id
    const cb = (typeof createdBy === 'string') ? createdBy : (createdBy._id || createdBy.id || createdBy);
    const au = authUser._id || authUser.id || authUser;
    return String(cb) === String(au);
  } catch (e) { return false; }
};

const canEdit = (iss) => {
  // Only Product Owner can edit US
  return isProductOwner.value;
};

const editIssue = (issue) => {
  openEditModal(issue);
};

const deleteIssue = async (issue) => {
  if (!projectId) {
    // local mode
    issues.value = issues.value.filter(i => (i.id || i._id) !== (issue.id || issue._id));
    return;
  }

  if (!confirm('Supprimer cette User Story ?')) return;

  try {
    const token = localStorage.getItem('token');
    if (token) axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
    // backend expects issueId (number). UserStory model uses issueId field.
    const issueIdParam = issue.issueId ?? issue.id ?? issue._id;
    // If it's the auto-increment number, pass that; otherwise try by _id via delete user story route
    // Our backend delete route expects /:id/issues/:issueId where issueId is number
    await axios.delete(`/api/projects/${projectId}/issues/${issueIdParam}`);
    await fetchIssues();
  } catch (err) {
    console.error('Erreur delete issue', err);
    error.value = err.response?.data?.error || 'Erreur suppression';
    alert(error.value);
  }
};

const cancel = () => {
  showForm.value = false;
  form.title = '';
  form.description = '';
  formError.value = '';
};

const formatDate = (d) => {
  try { return new Date(d).toLocaleString(); } catch { return d; }
};

onMounted(async () => {
  await fetchProjectAndUser();
  await fetchIssues();
});

</script>

<style scoped>
.issues-page { max-width:900px; margin:24px auto; padding:12px }
.header { display:flex; justify-content:space-between; align-items:center }
.header-left { display:flex; flex-direction:column; gap:6px }
.btn { background:#2b6cb0; color:#fff; padding:8px 12px; border-radius:6px; border:none }
.btn.primary { background:#225ea8 }
.new-issue-form { margin:12px 0; padding:12px; border:1px solid #eee; border-radius:6px }
.form-group { margin-bottom:8px }
input, textarea { width:100%; padding:8px; border:1px solid #ccc; border-radius:4px }
.issues-list { list-style:none; padding:0 }
.issue-item { padding:12px; border:1px solid #eee; margin:8px 0; border-radius:6px; position:relative }
.desc { color:#444 }
.meta { color:#666 }
.empty { color:#666; margin-top:12px }
.error { color:#b00020; margin-top:8px }
.issue-actions { position:absolute; right:12px; top:12px; display:flex; gap:6px }
.small-btn { background:#eee; border-radius:6px; padding:6px 8px; cursor:pointer; border:none; font-size:0.85em }
.small-btn.details-btn { background:#2b6cb0; color:#fff; margin-right:6px }
.small-btn.edit-btn { background:#4caf50; color:#fff; margin-right:6px }
.small-btn.delete-btn { background:#f44336; color:#fff }
.issues-table { width:100%; border-collapse:collapse; margin-top:12px }
.issues-table th, .issues-table td { border:1px solid #eee; padding:8px; text-align:left }
.issues-table th { background:#f7fafc; cursor:pointer }
.header-actions { display:flex; gap:8px; align-items:center }
.btn-link.small { display:inline-block; padding:6px 10px; background:#eef6ff; color:#1a202c; border-radius:6px; text-decoration:none; border:1px solid #dbeafe }
.search { padding:6px 8px; border:1px solid #ccc; border-radius:6px }
.sort-controls { display:flex; gap:8px; align-items:center }
.loader { color:#2b6cb0; margin:8px 0 }
.priority-badge, .status-badge { display:inline-block; padding:4px 10px; border-radius:4px; font-size:0.85em; font-weight:600 }
.priority-low { background:#e3f2fd; color:#1976d2 }
.priority-medium { background:#fff3e0; color:#f57c00 }
.priority-high { background:#ffebee; color:#d32f2f }
.status-open { background:#e8f5e9; color:#388e3c }
.status-in-progress { background:#fff3e0; color:#f57c00 }
.status-done { background:#e3f2fd; color:#1976d2 }
</style>
