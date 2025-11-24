<template>
  <div class="tasks-page">
    <div class="header">
      <div class="header-left">
        <h1>Tâches</h1>
        <router-link v-if="projectId" class="btn-link small" :to="`/projects/${projectId}`">← Retour au projet</router-link>
      </div>
  <button class="btn primary" @click="openModal">Nouvelle Tâche</button>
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
          <th>Task ID</th>
          <th>Titre</th>
          <th>Description</th>
          <th>US associée</th>
          <th>Créé par</th>
          <th>Date</th>
          <th>Attribution</th>
          <th>Testeur</th>
          <th>Actions</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="t in tasks" :key="t._id || t.taskId">
          <td>{{ t.taskId }}</td>
          <td>{{ t.title }}</td>
          <td>{{ t.description }}</td>
          <td>{{ t.userStoryId }}</td>
          <td>{{ getCreatorEmail(t) }}</td>
          <td>{{ formatDate(t.createdAt) }}</td>
          <td>
            <button
              v-if="!t.developerId"
              class="small-btn assign-btn"
              :disabled="assigningIds[t._id || t.taskId]"
              @click="assignTask(t)"
            >S'attribuer</button>
            <button
              v-else-if="isCurrentUserAssigned(t)"
              class="small-btn unassign-btn"
              :disabled="assigningIds[t._id || t.taskId]"
              @click="unassignTask(t)"
            >Se désattribuer</button>
            <span v-if="t.developerId" class="assigned"> Assigné </span>
            <span v-else class="assigned"> Non attribué </span>
          </td>
          <td>
            <!-- Bouton pour ouvrir le menu déroulant -->
            <button
              class="small-btn"
              @click="toggleTesterDropdown(t._id || t.taskId)"
            >
              {{ testerDropdownVisible[t._id || t.taskId] ? 'Fermer' : 'Éditer' }}
            </button>

            <!-- Menu déroulant pour définir ou dé-assigner un testeur -->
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
            <span v-if="t.testerId">
              {{ t.testerId.nom }} {{ t.testerId.prenom }}
            </span>
          </td>
          <td>
            <button class="small-btn modify-btn" @click="openEditModal(t)"> Modifier </button>
            <button v-if="isProductOwner" class="small-btn delete-btn" @click="deleteTask(t)"> Supprimer </button>
          </td>
        </tr>
      </tbody>
    </table>

    <div v-if="!loading && tasks.length === 0" class="empty">Aucune tâche pour l'instant.</div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue';
import axios from 'axios';
import CreateTaskModal from '../components/CreateTaskModal.vue';
import EditTaskModal from '../components/EditTaskModal.vue';
import { useRoute } from 'vue-router';

const route = useRoute();
const projectId = route.params.id || null;

// URL de l'API selon Docker / localhost
const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

const tasks = ref([]);
const loading = ref(false);
const error = ref('');
const showForm = ref(false);
const showModal = ref(false);
const isProductOwner = ref(false);
const project = ref(null);
const currentUserId = ref(null);
const isDeveloper = ref(false);
const assigningIds = ref({});
const showEditModal = ref(false);
const selectedTask = ref(null);
const developers = ref([]);
const selectedTester = ref({});
const testerDropdownVisible = ref({}); // Gère la visibilité des menus déroulants

const fetchTasks = async () => {
  loading.value = true;
  try {
    if (!projectId) return;
    const res = await axios.get(`${API_URL}/api/projects/${projectId}/tasks`, {
      headers: getAuthHeaders()
    });
    tasks.value = res.data || [];
    error.value = '';
  } catch (err) {
    console.error('Erreur fetch tasks', err);
    error.value = err.response?.data?.error || 'Erreur chargement tâches';
  } finally {
    loading.value = false;
  }
};

// 📌 FETCH PROJECT + current user info
const fetchProject = async () => {
  try {
    if (!projectId) return;
    const res = await axios.get(`${API_URL}/api/projects/${projectId}`, {
      headers: getAuthHeaders()
    });
    project.value = res.data;
    // Mirror role detection used in other views: read stored user and find member entry
    const authUser = JSON.parse(localStorage.getItem('user') || 'null');
    currentUserId.value = authUser?._id || authUser?.id || null;
    if (authUser) {
      const me = (res.data.membres || []).find(m => m.user && m.user._id === authUser._id);
      if (me && me.job === 'Product Owner') isProductOwner.value = true;
      if (me && me.job === 'Developper') isDeveloper.value = true;
    }
  } catch (err) {
    console.warn('Unable to fetch project', err);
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

// 📌 UTILITAIRES
const getCreatorEmail = (t) => {
  const cb = t.createdBy;
  if (!cb) return '-';
  if (typeof cb === 'string') return cb;
  return cb.email || cb._id || '-';
};
const formatDate = (d) => {
  try {
    const date = new Date(d);
    return date.toLocaleDateString('fr-FR');
  } catch {
    return d;
  }
};

// 📌 TASK ACTIONS
const deleteTask = async (t) => {
  if (!confirm('Supprimer cette tâche ?')) return;
  try {
    await axios.delete(`${API_URL}/api/projects/${projectId}/tasks/${t.taskId}`, {
      headers: getAuthHeaders()
    });
    await fetchTasks();
  } catch (err) {
    console.error('Erreur delete task', err);
    alert(err.response?.data?.error || 'Erreur suppression');
  }
};

const formatDate = (d) => {
  try {
    const date = new Date(d);
    return date.toLocaleDateString('fr-FR'); // date only, no time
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
      // Dé-assigner le testeur
      await axios.patch(`/api/projects/${projectId}/tasks/${taskId}/set-tester`, { testerId: null });
      alert('Testeur dé-assigné avec succès.');
    } else {
      // Assigner un testeur
      await axios.patch(`/api/projects/${projectId}/tasks/${taskId}/set-tester`, { testerId });
      alert('Testeur défini avec succès.');
    }
    await fetchTasks();
  } catch (err) {
    console.error('Erreur lors de la définition du testeur:', err);
    alert(err.response?.data?.error || 'Erreur lors de la définition du testeur.');
  } finally {
    // Fermer le menu déroulant après l'action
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
  if (!isDeveloper.value) {
    alert("Seuls les Developper peuvent s'attribuer des tâches.");
    return;
  }
  const key = t._id || t.taskId;
  assigningIds.value = { ...assigningIds.value, [key]: true };
  try {
    await axios.patch(`${API_URL}/api/projects/${projectId}/tasks/${t.taskId}/assign`, null, {
      headers: getAuthHeaders()
    });
    await fetchTasks();
  } catch (err) {
    console.error('Erreur assign task', err);
    alert(err.response?.data?.error || "Erreur lors de l'assignation");
  } finally {
    const copy = { ...assigningIds.value };
    delete copy[key];
    assigningIds.value = copy;
  }
};

const unassignTask = async (t) => {
  const key = t._id || t.taskId;
  assigningIds.value = { ...assigningIds.value, [key]: true };
  try {
    await axios.patch(`${API_URL}/api/projects/${projectId}/tasks/${t.taskId}/unassign`, null, {
      headers: getAuthHeaders()
    });
    await fetchTasks();
  } catch (err) {
    console.error('Erreur unassign task', err);
    alert(err.response?.data?.error || "Erreur lors de la désattribution");
  } finally {
    const copy = { ...assigningIds.value };
    delete copy[key];
    assigningIds.value = copy;
  }
};

const isCurrentUserAssigned = (task) => {
  if (!task || !task.developerId || !currentUserId.value) return false;
  const dev = task.developerId;
  if (typeof dev === 'string') return String(dev) === String(currentUserId.value);
  return String(dev._id || dev.id || dev) === String(currentUserId.value);
};

// 📌 MODAL EDIT
const openEditModal = (task) => {
  selectedTask.value = task;
  showEditModal.value = true;
};
const onTaskUpdated = async () => {
  showEditModal.value = false;
  await fetchTasks();
};

// 📌 MOUNT
onMounted(async () => {
  await fetchProject();
  await fetchTasks();
});
</script>


<style scoped>
.tasks-page { max-width:900px; margin:20px auto; padding:12px }
.header { display:flex; justify-content:space-between; align-items:center }
.header-left { display:flex; flex-direction:column; gap:6px }
.header-left h1 { margin:0 }
.btn-link.small { display:inline-block; padding:6px 10px; background:#eef6ff; color:#1a202c; border-radius:6px; text-decoration:none; border:1px solid #dbeafe }
.new-task-form { margin:12px 0; padding:12px; border:1px solid #eee; border-radius:6px }
.tasks-table { width:100%; border-collapse:collapse; margin-top:12px }
.tasks-table th, .tasks-table td { border:1px solid #eee; padding:8px; text-align:left }
.small-btn { background:#eee; border-radius:6px; padding:6px 8px; cursor:pointer; border:none; margin-right:4px }
.small-btn:hover { background:#ddd }
.modify-btn { background:#2b6cb0; color:#fff }
.modify-btn:hover { background:#1f5a91 }
.error { color:#b00020; margin-top:8px }
.assign-btn { background:#2b6cb0; color:#fff }
.assign-btn:disabled { opacity:0.6; cursor:not-allowed }
.unassign-btn { background:#f39c12; color:#fff }
.unassign-btn:disabled { opacity:0.6; cursor:not-allowed }
.assigned { margin-left:8px; color:#2b6cb0; font-weight:600 }
.btn { background:#2b6cb0; color:#fff; padding:8px 12px; border-radius:6px; border:none; cursor:pointer }
.btn.primary { background:#225ea8 }
.small-btn.delete-btn { background:#f44336; color:#fff }
</style>
