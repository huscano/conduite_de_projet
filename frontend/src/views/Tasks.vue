<template>
  <Navbar />
  <div class="tasks-page">
    <div class="header">
      <div class="header-left">
        <h1>Tâches</h1>
        <router-link v-if="projectId" class="btn-link small" :to="`/projects/${projectId}`">← Retour au projet</router-link>
      </div>
      <div class="header-actions">
        <div class="sort-controls">
          <label>Tri:</label>
          <select v-model="sortKey" class="sort-selecter">
            <option value="taskId">ID</option>
            <option value="title">Titre</option>
            <option value="userStoryId">US associée</option>
            <option value="status">Statut</option>
            <option value="createdAt">Date</option>
          </select>
          <button class="small-btn" @click="toggleSortDir">{{ sortDir === 'asc' ? '↑' : '↓' }}</button>
        </div>
        <button class="small-btn primary" v-if="isProductOwner || (isAdmin && isProductOwner)" @click="openModal">Nouvelle Tâche</button>
      </div>
    </div>

    <CreateTaskModal v-if="showModal" :projectId="projectId" @created="onCreated" @cancel="onCancel" />

    <EditTaskModal
      :task="selectedTask"
      :projectId="projectId"
      :isOpen="showEditModal"
      @close="showEditModal = false"
      @updated="onTaskUpdated"
    />

    <div v-if="loading" class="loader">Chargement des tâches...</div>
    <div v-if="error" class="error">{{ error }}</div>

    <table v-if="!loading && tasks.length" class="tasks-table">
      <thead>
        <tr>
          <th @click="setSort('taskId')">Task ID</th>
          <th @click="setSort('title')">Titre</th>
          <th @click="setSort('userStoryId')">US associée</th>
          <th>Créé par</th>
          <th @click="setSort('createdAt')">Date</th>
          <th @click="setSort('status')">Statut</th>
          <th>Attribution</th>
          <th>Testeur</th>
          <th>Actions</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="t in sortedTasks" :key="t._id || t.taskId">
          <td>{{ t.taskId }}</td>
          <td>{{ t.title }}</td>
          <td>{{ t.userStoryId }}</td>
          <td>{{ getCreatorEmail(t) }}</td>
          <td>{{ formatDate(t.createdAt) }}</td>
          <td>
            <div class="status-stack">
              <span
                :class="['status-badge',
                  (t.status === 'validated' || t.status === 'tested') ? 'validated' :
                  t.status === 'in-progress' ? 'in-progress' : 'open']"
              >
                {{ (t.status === 'validated' || t.status === 'tested') ? 'Validée' : (t.status === 'in-progress' ? 'En cours' : 'Ouverte') }}
              </span>
              <span
                v-if="t.status === 'tested'"
                class="status-badge tested"
              >Testée</span>
            </div>
          </td>
          <!-- attribution -->
          <td>
            <button
              v-if="!t.developerId && isDeveloper"
              class="small-btn assign-btn"
              :disabled="assigningIds[t._id || t.taskId]"
              @click="assignTask(t)"
            >Prendre</button>
            <button 
              v-else-if="isCurrentUserAssigned(t)"
              class="small-btn unassign-btn"
              :disabled="assigningIds[t._id || t.taskId]"
              @click="unassignTask(t)"
            >Laisser</button>
            <span v-if="t.developerId" class="assigned">
              {{ devName(t) }}
            </span>
            <span v-else class="assigned">Non attribué</span>
          </td>
          <!-- testeur -->
          <td>
            <button v-if="isProductOwner || (isAdmin && isProductOwner)"  class="small-btn" @click="toggleTesterDropdown(t._id || t.taskId)">
              {{ testerDropdownVisible[t._id || t.taskId] ? 'Fermer' : 'Éditer' }}
            </button>
            <div v-if="testerDropdownVisible[t._id || t.taskId]" class="dropdown">
              <select
                v-model="selectedTester[t._id || t.taskId]"
                @change="setTester(t._id || t.taskId, selectedTester[t._id || t.taskId])"
              >
                <option value="">None</option>
                <option
                  v-for="member in developers"
                  :key="member.user._id"
                  :value="member.user._id"
                >
                  {{ member.user.nom }} {{ member.user.prenom }}
                </option>
              </select>
            </div>
            <span v-if="t.testerId" class="assigned">{{ testerName(t) }}</span>
          </td>
          <!-- actions -->
          <td>
            <button class="small-btn modify-btn" v-if="isProductOwner || (isAdmin && isProductOwner)" @click="openEditModal(t)">Modifier</button>
            <button class="small-btn delete-btn" v-if="isProductOwner || (isAdmin && isProductOwner)" @click="deleteTask(t)">Supprimer</button>
            <button
              v-if="isCurrentUserAssigned(t) && (t.status !== 'validated' && t.status !== 'tested')"
              class="small-btn validate-btn"
              @click="validateTask(t)"
            >Validée</button>
            <button
              v-if="isCurrentUserTester(t) && t.status !== 'tested'"
              class="small-btn test-btn"
              @click="markTested(t)"
            >Testée</button>
            <button
              v-if="isCurrentUserAssigned(t) && (t.status === 'validated' || t.status === 'tested') && (isModerator || isAdmin)"
              class="small-btn reopen-btn"
              @click="reopenTask(t)"
            >Réouvrir</button>
          </td>
        </tr>
      </tbody>
    </table>

    <div v-if="!loading && tasks.length === 0" class="empty">Aucune tâche pour l'instant.</div>
  </div>
</template>

<script setup>
import { ref, onMounted, computed } from 'vue';
import axios from 'axios';
import CreateTaskModal from '../components/CreateTaskModal.vue';
import EditTaskModal from '../components/EditTaskModal.vue';
import { useRoute } from 'vue-router';
import Navbar from '../components/Navbar.vue';


const route = useRoute();
const projectId = route.params.id || null;

const tasks = ref([]);
const loading = ref(false);
const error = ref('');
const showForm = ref(false);
const showModal = ref(false);
const isProductOwner = ref(false);
const project = ref(null);
const currentUserId = ref(null);
const isDeveloper = ref(false);
const isManager = ref(false);
const isModerator = ref(false);
const isAdmin = ref(false);
const assigningIds = ref({});
const showEditModal = ref(false);
const selectedTask = ref(null);
const developers = ref([]);
const selectedTester = ref({});
const testerDropdownVisible = ref({}); 

// Sorting of tasks (similar to User Stories)
const sortKey = ref('taskId');
const sortDir = ref('asc');

const statusOrder = {
  'open': 1,
  'in-progress': 2,
  'validated': 3,
  'tested': 4
};

const sortedTasks = computed(() => {
  const list = Array.isArray(tasks.value) ? [...tasks.value] : [];
  const key = sortKey.value;

  list.sort((a, b) => {
    let va, vb;
    if (key === 'taskId') {
      va = Number(a.taskId ?? a.id ?? 0);
      vb = Number(b.taskId ?? b.id ?? 0);
      return sortDir.value === 'asc' ? va - vb : vb - va;
    }
    if (key === 'createdAt') {
      va = new Date(a.createdAt).getTime() || 0;
      vb = new Date(b.createdAt).getTime() || 0;
      return sortDir.value === 'asc' ? va - vb : vb - va;
    }
    if (key === 'status') {
      va = statusOrder[(a.status || '').toLowerCase()] || 0;
      vb = statusOrder[(b.status || '').toLowerCase()] || 0;
      return sortDir.value === 'asc' ? va - vb : vb - va;
    }
    if (key === 'userStoryId') {
      va = Number(a.userStoryId ?? 0);
      vb = Number(b.userStoryId ?? 0);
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

const fetchTasks = async () => {
  loading.value = true;
  try {
    if (!projectId) return;
    const token = localStorage.getItem('token');
    if (token) axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
    const res = await axios.get(`/api/projects/${projectId}/tasks`);
    tasks.value = res.data || [];
    error.value = '';
  } catch (err) {
    console.error('Erreur fetch tasks', err);
    error.value = err.response?.data?.error || 'Erreur chargement tâches';
  } finally {
    loading.value = false;
  }
};

const fetchProject = async () => {
  try {
    const res = await axios.get(`/api/projects/${projectId}`);
    project.value = res.data;
    const token = localStorage.getItem('token');
    if (token) {
      const payload = JSON.parse(atob(token.split('.')[1]));
      currentUserId.value = payload.id || payload._id;
    }
    isModerator.value = (project.value.membres || []).some(m =>
      m.user._id === currentUserId.value && m.role === 'Modérateur'
    );
    isManager.value = (project.value.membres || []).some(m =>
      m.user._id === currentUserId.value && m.job === 'Manager'
    );
    isDeveloper.value = (project.value.membres || []).some(m =>
      m.user._id === currentUserId.value && m.job === 'Developper'
    );
    isProductOwner.value = (project.value.membres || []).some(m =>
      m.user._id === currentUserId.value && m.job === 'Product Owner'
    );
    isAdmin.value = (project.value.membres || []).some(m =>
      m.user._id === currentUserId.value && m.role === 'Admin'
    );
  } catch (e) {
    error.value = e.response?.data?.error || 'Erreur chargement projet';
  }
};

const fetchDevelopers = async () => {
  try {
    if (!projectId) return;
    const token = localStorage.getItem('token');
    if (token) axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
    const res = await axios.get(`/api/projects/${projectId}`);
    developers.value = res.data.membres.filter(m => m.job === 'Developper');
  } catch (err) {
    console.error('Erreur lors du chargement des développeurs:', err);
  }
};

const onCreated = async (created) => {
    showModal.value = false;
  await fetchTasks();
};

const onCancel = () => { showModal.value = false; };

const openModal = () => {
  if (!isProductOwner.value) {
    alert('Seul le Product Owner peut créer des tâches');
    return;
  }
  showModal.value = true;
};

const getCreatorEmail = (t) => {
  const cb = t.createdBy;
  if (!cb) return '-';
  if (typeof cb === 'string') return cb;
  return cb.email || cb._id || '-';
};

const deleteTask = async (t) => {
  if (!confirm('Supprimer cette tâche ?')) return;
  try {
    await axios.delete(`/api/projects/${projectId}/tasks/${t.taskId}`);
    await fetchTasks();
  } catch (err) {
    console.error('Erreur delete task', err);
    alert(err.response?.data?.error || 'Erreur suppression');
  }
};

const formatDate = (d) => {
  try {
    const date = new Date(d);
    return date.toLocaleDateString('fr-FR');
  } catch {
    return d;
  }
};

const toggleTesterDropdown = (taskId) => {
  testerDropdownVisible.value = {
    ...testerDropdownVisible.value,
    [taskId]: !testerDropdownVisible.value[taskId],
  };
};

const setTester = async (taskId, testerId) => {
  try {
    if (testerId === '') {
      // unassign the tester
      await axios.patch(`/api/projects/${projectId}/tasks/${taskId}/set-tester`, { testerId: null });
      alert('Testeur dé-assigné avec succès.');
    } else {
      // Assign a tester
      await axios.patch(`/api/projects/${projectId}/tasks/${taskId}/set-tester`, { testerId });
      alert('Testeur défini avec succès.');
    }
    await fetchTasks();
  } catch (err) {
    console.error('Erreur lors de la définition du testeur:', err);
    alert(err.response?.data?.error || 'Erreur lors de la définition du testeur.');
  } finally {
    // Close the dropdown menu after the action
    testerDropdownVisible.value = {
      ...testerDropdownVisible.value,
      [taskId]: false,
    };
  }
};

onMounted(fetchTasks);
onMounted(async () => {
  await fetchProject();
  await fetchTasks();
  await fetchDevelopers();
});

const assignTask = async (t) => {
  // only show button if user is developer; server enforces it
  if (!isDeveloper.value) {
    alert("Seuls les Developper peuvent s'attribuer des tâches.");
    return;
  }
  const key = t._id || t.taskId;
  assigningIds.value = { ...assigningIds.value, [key]: true };
  try {
    await axios.patch(`/api/projects/${projectId}/tasks/${t.taskId}/assign`);
    await fetchTasks();
  } catch (err) {
    console.error('Erreur assign task', err);
    alert(err.response?.data?.error || 'Erreur lors de l\'assignation');
  } finally {
    const copy = { ...assigningIds.value };
    delete copy[key];
    assigningIds.value = copy;
  }
};

const isCurrentUserAssigned = (task) => {
  // developerId may be: null, a string id, or a populated object { _id, email }
  if (!task || !task.developerId || !currentUserId.value) return false;
  const dev = task.developerId;
  if (typeof dev === 'string') return String(dev) === String(currentUserId.value);
  return String(dev._id || dev.id || dev) === String(currentUserId.value);
};

const unassignTask = async (t) => {
  const key = t._id || t.taskId;
  assigningIds.value = { ...assigningIds.value, [key]: true };
  try {
    await axios.patch(`/api/projects/${projectId}/tasks/${t.taskId}/unassign`);
    await fetchTasks();
  } catch (err) {
    console.error('Erreur unassign task', err);
    alert(err.response?.data?.error || 'Erreur lors de la désattribution');
  } finally {
    const copy = { ...assigningIds.value };
    delete copy[key];
    assigningIds.value = copy;
  }
};

const validateTask = async (t) => {
  try {
    await axios.patch(`/api/projects/${projectId}/tasks/${t.taskId}/validate`);
    await fetchTasks();
  } catch (err) {
    console.error('Erreur validate task', err);
    alert(err.response?.data?.error || 'Erreur validation');
  }
};

const reopenTask = async (t) => {
  try {
    await axios.patch(`/api/projects/${projectId}/tasks/${t.taskId}/reopen`);
    await fetchTasks();
  } catch (err) {
    alert(err.response?.data?.error || 'Erreur réouverture');
  }
};

const openEditModal = (task) => {
  selectedTask.value = task;
  showEditModal.value = true;
};

const onTaskUpdated = async (updated) => {
  showEditModal.value = false;
  await fetchTasks();
};

const devName = (t) => {
  const d = t.developerId;
  if (!d) return '';
      if (typeof d === 'string') {
    const m = (project.value?.membres || []).find(x => x.user._id === d);
    return m ? `${m.user.prenom || ''} ${m.user.nom || ''}`.trim() : d;
  }
  return `${d.prenom || ''} ${d.nom || ''}`.trim() || d.email || '';
};

const isCurrentUserTester = (task) => {
  if (!task || !task.testerId || !currentUserId.value) return false;
  const tester = task.testerId;
  if (typeof tester === 'string') return String(tester) === String(currentUserId.value);
  return String(tester._id || tester.id || tester) === String(currentUserId.value);
};

const testerName = (t) => {
  const x = t.testerId;
  if (!x) return '';
  if (typeof x === 'string') {
    const m = (project.value?.membres || []).find(mm => mm.user._id === x);
    return m ? `${m.user.prenom || ''} ${m.user.nom || ''}`.trim() : x;
  }
  return `${x.prenom || ''} ${x.nom || ''}`.trim() || x.email || '';
};

const markTested = async (t) => {
  try {
    await axios.patch(`/api/projects/${projectId}/tasks/${t.taskId}/tested`);
    await fetchTasks();
  } catch (err) {
    console.error('Erreur tested task', err);
    alert(err.response?.data?.error || 'Erreur marquage testé');
  }
};
</script>

<style scoped>
.tasks-page {
  max-width: 900px;
  margin: 24px auto;
  padding: 16px;
  background: #fff;
  border-radius: 12px;
  box-shadow: 0 4px 12px rgba(0,0,0,0.05);
  box-sizing: border-box;
  overflow-x: auto;       
}

/* ---------- HEADER ---------- */

.header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 12px;
  width: 100%;
}


.header-left {
  display: flex;
  flex-direction: column;
}

.header-left h1 {
  margin: 0;
  margin-bottom: 6px;
  font-size: 1.8rem;
  color: #1a202c;
}

.header-actions {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
  align-items: center;
}

.btn-link.small {
  padding: 6px 12px;
  background: #eef6ff;
  color: #1a202c;
  border-radius: 8px;
  border: 1px solid #dbeafe;
  text-decoration: none;
  transition: background 0.2s;
}
.btn-link.small:hover {
  background: #dbeafe;
}

/* ---------- BUTTONS ---------- */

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

.small-btn:hover {
  background: #cbd5e1;
}

.small-btn.primary {
  background: #2b6cb0;
  color: #fff;
}
.small-btn.primary:hover {
  background: #1f5a91;
}

.sort-controls {
  display: flex;
  gap: 8px;
  align-items: center;
}

.btn, .sort-selecter {
  padding: 6px 20px;
  border-radius: 3px;
  border: 1px solid #cbd5e1;
  margin: 0 5px;
}

.modify-btn { background:#2b6cb0; color:#fff }
.modify-btn:hover { background:#1f5a91 }

.delete-btn { background:#e53e3e; color:#fff }
.delete-btn:hover { background:#c53030 }

.assign-btn { background:#2563eb; color:#fff }
.assign-btn:hover { background:#1d4ed8 }

.unassign-btn { background:#f59e0b; color:#fff }
.unassign-btn:hover { background:#d97706 }

.validate-btn { background:#16a34a; color:#fff }
.validate-btn:hover { background:#15803d }

.test-btn { background:#0ea5e9; color:#fff }
.test-btn:hover { background:#0284c7 }

.reopen-btn { background:#f59e0b; color:#fff }
.reopen-btn:hover { background:#d97706 }

/* ---------- TABLE ---------- */

.tasks-table {
  width: 100%;
  border-collapse: collapse;
  margin-top: 16px;
  border-radius: 10px;
  overflow: hidden;
  box-shadow: 0 2px 6px rgba(0,0,0,0.05);
  table-layout: fixed;
}

.tasks-table th,
.tasks-table td {
  padding: 12px 10px;
  border-bottom: 1px solid #e2e8f0;
  text-align: left;
  word-wrap: break-word;
  overflow-wrap: break-word;
}


.tasks-table th {
  background: #f1f5f9;
  font-weight: 600;
  color: #1a202c;
}

.tasks-table tbody tr:hover {
  background: #f7fafc;
}

.tasks-table td {
  max-width: 150px;
  white-space: normal;
}

/* ---------- BADGES ---------- */

.status-badge {
  display: inline-block;
  padding: 4px 10px;
  border-radius: 12px;
  font-size: 0.8rem;
  font-weight: 600;
  margin-bottom: 3px;
}

.validated {
  background:#c6f6d5;
  color:#2f855a;
}

.in-progress {
  background:#fff5b0;
  color:#975a16;
}

.open {
  background:#fefcbf;
  color:#7f9b2a;

}

.tested {
  background:#bfdbfe;
  color:#1e40af;
}

.status-stack {
  display: flex;
  flex-direction: column;
}

/* ---------- ATTRIBUTION ---------- */

.assigned {
  margin-left: 4px;
  color: #1e40af;
  font-weight: 600;
}

/* ---------- STATES ---------- */

.loader {
  margin-top: 16px;
  color: #3b82f6;
  font-weight: 500;
}

.error {
  margin-top: 16px;
  color: #b00020;
  font-weight: 600;
}

.empty {
  margin-top: 16px;
  color: #718096;
  font-style: italic;
}
</style>

