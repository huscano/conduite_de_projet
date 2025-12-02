<template>
  <Navbar />
  <div class="project-overview">
    <div v-if="loading">Chargement du projet...</div>
    <div v-else-if="error" class="error">{{ error }}</div>
    <div v-else-if="project">
      <h1>{{ project.nom || project.name }}</h1>


      <p class="desc">{{ project.description }}</p>

      <div class="tabs">
        <button
          v-for="t in tabs"
          :key="t"
          :class="['tab', { active: activeTab === t }]"
          @click="activeTab = t"
        >{{ t }}</button>
      </div>

      <section v-if="activeTab === 'Résumé'" class="meta">
        <div class="summary-header">
          <h2>Détails du projet</h2>
          <div>
            <button v-if="canEditProject" class="btn small" @click="startEdit" title="Modifier le projet">Modifier</button>
          </div>
        </div>

        <div v-if="editing" class="edit-form">
          <div class="form-group">
            <label>Nom</label>
            <input v-model="editName" />
          </div>
          <div class="form-group">
            <label>Description</label>
            <textarea v-model="editDescription" rows="4"></textarea>
          </div>
          <div class="actions">
            <button class="btn primary" @click.prevent="saveEdit">Enregistrer</button>
            <button class="btn" @click.prevent="cancelEdit">Annuler</button>
          </div>
        </div>

        <div v-else class="summary-info">
          <p><strong>Admin:</strong> {{ project.adminId?.nom || project.adminId?.email }}</p>
          <p><strong>Date de création:</strong> {{ formattedDate }}</p>
          <p><strong>Nom:</strong> {{ project.nom || project.name }}</p>
          <p><strong>Description:</strong> {{ project.description || '-' }}</p>
        </div>
      </section>

      <section v-if="activeTab === 'Collaborateurs'" class="members">
  <h2>Participants</h2>

  <!-- Add member form: visible admin + moderator -->
  <form
    v-if="canManageMembers"
    class="add-member-form"
    @submit.prevent="addMember"
  >
    <input
      v-model="newMemberEmail"
      type="email"
      placeholder="Email du collaborateur"
      required
      :disabled="addLoading"
    />
    <select
      v-model="newMemberRole"
      :disabled="addLoading || isModeratorOnly"
    >
      <option value="Collaborateur">Collaborateur</option>
      <option value="Modérateur" :disabled="isModeratorOnly">Modérateur</option>
    </select>
    <select v-model="newMemberJob" :disabled="addLoading">
      <option value="" disabled>Choisir métier</option>
      <option value="Product Owner">Product Owner</option>
      <option value="Developper">Developper</option>
      <option value="Manager">Manager</option>
    </select>
    <button type="submit" :disabled="addLoading">
      {{ addLoading ? 'Ajout...' : 'Ajouter' }}
    </button>
  </form>

  <p v-if="memberError" class="member-error">{{ memberError }}</p>

  <!-- Recherche membre -->
  <div class="search-row">
    <input class="search-input" v-model="memberSearchQuery" placeholder="Rechercher par nom, email, rôle, métier..." />
  </div>

  <!-- List scrollable of members -->
  <div class="members-list">
    <ul>
      <li v-for="m in filteredMembers" :key="m.user._id" class="member-row">
        <div class="info">
          <strong>{{ m.user.nom || m.user.email }}</strong>
          <span class="email">{{ m.user.email }}</span>
          <span class="role">Rôle: {{ m.role }}</span>
          <span class="job" v-if="m.job">Métier: {{ m.job }}</span>

          <div v-if="isAdmin" class="inline-edit">
            <select :value="m.role" @change="updateRole(m.user._id, $event.target.value)" class="selecter">
              <option value="Collaborateur">Collaborateur</option>
              <option value="Modérateur">Modérateur</option>
              <option value="Admin">Admin</option>
            </select>
            <select :value="m.job || ''" @change="updateJob(m.user._id, $event.target.value)" class="selecter">
              <option value="" disabled>Choisir métier</option>
              <option value="Product Owner">Product Owner</option>
              <option value="Developper">Developper</option>
              <option value="Manager">Manager</option>
            </select>
          </div>
        </div>

        <div class="row-actions">
          <button
            v-if="isAdmin && m.user._id !== project.adminId._id"
            class="remove-btn"
            @click="removeMember(m.user._id)"
            :disabled="removeLoadingId === m.user._id"
          >
            {{ removeLoadingId === m.user._id ? 'Suppression...' : 'Supprimer' }}
          </button>
          <button
            v-if="m.user._id === currentUserId && !isAdmin"
            class="btn small"
            @click="leaveProject"
          >Quitter</button>
        </div>
      </li>
    </ul>
  </div>
</section>


      <section v-if="activeTab === 'US'" class="preview us-preview">
        <h2>Aperçu des User Stories</h2>
        <ul>
          <li v-for="iss in issues.slice(0,5)" :key="iss._id || iss.issueId" class="preview-item">
            <strong>{{ getIssueId(iss) }} - {{ iss.title }}</strong>
            <div class="meta-row">{{ iss.priority || 'Medium' }} • {{ iss.status || 'Open' }}</div>
          </li>
        </ul>
        <div class="preview-actions">
          <router-link class="btn-link" :to="`/projects/${route.params.id}/issues`">Voir toutes les US</router-link>
        </div>
      </section>

      <section v-if="activeTab === 'Sprints'" class="preview sprints-preview">
        <h2>Aperçu des Sprints</h2>
        <ul>
          <li v-for="sp in sprints.slice(0,5)" :key="sp._id || sp.sprintId" class="preview-item">
            <strong>{{ sp.sprintId }} - {{ sp.name }}</strong>
            <div class="meta-row">{{ sp.status || 'Planned' }} • {{ (sp.userStories || []).length }} US</div>
          </li>
        </ul>
        <div class="preview-actions">
          <router-link class="btn-link" :to="`/projects/${route.params.id}/sprints`">Voir tous les Sprints</router-link>
        </div>
      </section>

      <section v-if="activeTab === 'Tâches'" class="preview tasks-preview">
        <h2>Aperçu des Tâches</h2>
        <ul>
          <li v-for="tk in tasks.slice(0,5)" :key="tk._id || tk.taskId" class="preview-item">
            <strong>{{ tk.taskId }} - {{ tk.title }}</strong>
            <div class="meta-row">US {{ tk.userStoryId }} • {{ tk.developerId ? 'Assignée' : 'Non assignée' }}</div>
          </li>
        </ul>
        <div class="preview-actions">
          <router-link class="btn-link" :to="`/projects/${route.params.id}/tasks`">Voir toutes les Tâches</router-link>
        </div>
      </section>
      <section v-if="activeTab === 'Documentation'" class="preview docs-preview">
        <h2>Documentation</h2>
        <div class="preview-item">
          <strong>Retrouver la documentation du projet :</strong>
          <div class="meta-row">Utilisateur • Administrateur • Développeur</div>
        </div>
        <div class="preview-actions">
          <router-link class="btn-link" :to="`/projects/${route.params.id}/docs`">Accéder à la Documentation</router-link>
        </div>
      </section>

      <section v-if="activeTab === 'Releases'" class="preview releases-preview">
        <h2>Aperçu des Releases</h2>
        <ul v-if="releases.length">
          <li v-for="rel in releases" :key="rel._id || rel.releaseId" class="preview-item">
            <strong>{{ rel.version }} - {{ rel.name }}</strong>
            <div class="meta-row">
              {{ rel.status || 'Planned' }} • {{ rel.date ? formatDate(rel.date) : 'Pas de date' }}
            </div>
          </li>
        </ul>
        <div v-else class="empty">Aucune release pour l'instant.</div>
        <div class="preview-actions">
          <router-link class="btn-link" :to="`/projects/${route.params.id}/releases`">Voir toutes les Releases</router-link>
        </div>
      </section>

    </div>
    <div v-else class="empty">Aucun projet à afficher.</div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue';
import axios from 'axios';
import { useRoute } from 'vue-router';
import Navbar from '../components/Navbar.vue';


const route = useRoute();
const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

const project = ref(null);
const loading = ref(true);
const error = ref('');

const tabs = ['US', 'Tâches', 'Sprints', 'Releases','Documentation','Collaborateurs','Résumé'];const activeTab = ref('US');

const issues = ref([]);
const sprints = ref([]);
const tasks = ref([]);
const releases = ref([]);


const getIssueId = (iss) => iss.issueId ?? iss.id ?? iss._id ?? '-';

const getAuthHeaders = () => {
  const token = localStorage.getItem('token');
  return token ? { Authorization: `Bearer ${token}` } : {};
};

const fetchIssues = async () => {
  if (!route.params.id) return;
  try {
    const res = await axios.get(`${API_URL}/api/projects/${route.params.id}/issues`, { headers: getAuthHeaders() });
    issues.value = res.data;
  } catch (err) {
    console.warn('Unable to fetch issues preview', err);
  }
};

const fetchSprints = async () => {
  if (!route.params.id) return;
  try {
    const res = await axios.get(`${API_URL}/api/projects/${route.params.id}/sprints`, { headers: getAuthHeaders() });
    sprints.value = res.data;
  } catch (err) {
    console.warn('Unable to fetch sprints preview', err);
  }
};

const fetchTasks = async () => {
  if (!route.params.id) return;
  try {
    const res = await axios.get(`${API_URL}/api/projects/${route.params.id}/tasks`, { headers: getAuthHeaders() });
    tasks.value = res.data;
  } catch (err) {
    console.warn('Unable to fetch tasks preview', err);
  }
};
const fetchReleases = async () => {
  try {
    if (!route.params.id) return;
    
    const res = await axios.get(`${API_URL}/api/projects/${route.params.id}/releases`, { 
      headers: getAuthHeaders() 
    });
    releases.value = Array.isArray(res.data) ? res.data : [];
  } catch (err) {
    console.warn('Impossible de charger les releases', err);
  }
};

const openReleaseModal = () => {
  editingRelease.value = null;
  showReleaseModal.value = true;
};

const closeReleaseModal = () => {
  showReleaseModal.value = false;
  editingRelease.value = null;
};

const onReleaseEdit = (rel) => {
  editingRelease.value = rel;
  showReleaseModal.value = true;
};

const onReleaseUpdated = () => {
  closeReleaseModal();
};


const newMemberEmail = ref('');
const newMemberRole = ref('Collaborateur');
const newMemberJob = ref('');
const addLoading = ref(false);
const memberError = ref('');
const removeLoadingId = ref(null);
const roleUpdating = ref(null);
const memberSearchQuery = ref('');

const tokenPayload = (() => {
  const token = localStorage.getItem('token');
  if (!token) return null;
  try { return JSON.parse(atob(token.split('.')[1])); } catch { return null; }
})();
const currentUserId = tokenPayload?.id || tokenPayload?._id || null;

const load = async () => {
  loading.value = true;
  error.value = '';
  try {
    const res = await axios.get(`${API_URL}/api/projects/${route.params.id}`, { headers: getAuthHeaders() });
    project.value = res.data;
    await fetchIssues();
    await fetchSprints();
    await fetchTasks();
    await fetchReleases();
  } catch (err) {
    error.value = err.response?.data?.error || 'Impossible de charger le projet.';
  } finally {
    loading.value = false;
  }
};

const isAdmin = computed(() => {
  const byRole = (project.value?.membres || []).some(m => m.user._id === currentUserId && m.role === 'Admin');
  return byRole;
});
const isModerator = computed(() => (project.value?.membres || []).some(m => m.user._id === currentUserId && m.role === 'Modérateur'));
const isModeratorOnly = computed(() => false);
const canManageMembers = computed(() => isAdmin.value);
const isProductOwner = computed(() => (project.value?.membres || []).some(m => m.user._id === currentUserId && m.job === 'Product Owner'));
const canEditProject = computed(() => isProductOwner.value || isAdmin.value);

// Edit project
const editing = ref(false);
const editName = ref('');
const editDescription = ref('');

const startEdit = () => {
  if (!canEditProject.value) return;
  editName.value = project.value.nom || project.value.name || '';
  editDescription.value = project.value.description || '';
  editing.value = true;
};
const cancelEdit = () => { editing.value = false; };
const saveEdit = async () => {
  if (!canEditProject.value) return;
  if (!editName.value.trim()) return alert('Le nom du projet est requis.');
  try {
    const res = await axios.patch(`${API_URL}/api/projects/${route.params.id}`, 
      { name: editName.value.trim(), description: editDescription.value }, 
      { headers: getAuthHeaders() }
    );
    project.value = res.data;
    editing.value = false;
  } catch (err) {
    console.error('Erreur update project', err);
    alert(err.response?.data?.error || 'Erreur mise à jour projet');
  }
};

// Manage members
const addMember = async () => {
  if (!newMemberEmail.value.trim()) return memberError.value = 'Email requis.';
  addLoading.value = true;
  memberError.value = '';
  try {
    await axios.post(`${API_URL}/api/projects/${route.params.id}/add-member`, 
      { email: newMemberEmail.value.trim(), role: newMemberRole.value, job: newMemberJob.value || undefined }, 
      { headers: getAuthHeaders() }
    );
    newMemberEmail.value = '';
    newMemberRole.value = 'Collaborateur';
    newMemberJob.value = '';
    await load();
  } catch (err) {
    memberError.value = err.response?.data?.error || 'Erreur ajout membre.';
  } finally { addLoading.value = false; }
};

const removeMember = async (userId) => {
  removeLoadingId.value = userId;
  try {
    await axios.delete(`${API_URL}/api/projects/${route.params.id}/remove-member/${userId}`, { headers: getAuthHeaders() });
    await load();
  } catch (err) {
    memberError.value = err.response?.data?.error || 'Erreur suppression membre.';
  } finally { removeLoadingId.value = null; }
};

const updateRole = async (memberId, role) => {
  if (!isAdmin.value) return;
  roleUpdating.value = memberId;
  try {
    await axios.patch(`${API_URL}/api/projects/${route.params.id}/member-role`, { memberId, role }, { headers: getAuthHeaders() });
    await load();
  } catch (err) {
    memberError.value = err.response?.data?.error || 'Erreur mise à jour rôle.';
  } finally { roleUpdating.value = null; }
};

const updateJob = async (memberId, job) => {
  if (!isAdmin.value || !job) return;
  try {
    await axios.patch(`${API_URL}/api/projects/${route.params.id}/set-job`, { memberId, job }, { headers: getAuthHeaders() });
    await load();
  } catch (err) {
    memberError.value = err.response?.data?.error || 'Erreur mise à jour métier.';
  }
};

const leaveProject = async () => {
  try {
    await axios.delete(`${API_URL}/api/projects/${route.params.id}/leave`, { headers: getAuthHeaders() });
    // Redirect to my projects after leaving
    window.location.href = '/';
  } catch (err) {
    memberError.value = err.response?.data?.error || 'Erreur lors de la sortie du projet.';
  }
};

const filteredMembers = computed(() => {
  const q = (memberSearchQuery.value || '').toLowerCase().trim();
  let list = project.value?.membres || [];
  // Place current user first
  list = [...list].sort((a, b) => {
    const aid = a.user?._id;
    const bid = b.user?._id;
    if (aid === currentUserId) return -1;
    if (bid === currentUserId) return 1;
    return 0;
  });
  if (!q) return list;
  return list.filter(m => {
    const name = (m.user.nom || '').toLowerCase();
    const email = (m.user.email || '').toLowerCase();
    const role = (m.role || '').toLowerCase();
    const job = (m.job || '').toLowerCase();
    return name.includes(q) || email.includes(q) || role.includes(q) || job.includes(q);
  });
});

onMounted(load);

const formattedDate = computed(() => {
  if (!project.value) return '';
  return new Date(project.value.dateCreation || project.value.createdAt).toLocaleString();
});

const formatDate = (d) => {
  try {
    if (!d) return '-';
    return new Date(d).toLocaleDateString('fr-FR');
  } catch {
    return d || '-';
  }
};

</script>

<style scoped>
.project-overview {
  max-width: 900px;
  margin: 0px auto;
  padding: 20px;
  font-family: 'Inter', sans-serif;
  color: #fff;
}

/* Card sections */
section {
  padding: 20px;
  border-bottom-left-radius: 16px;
  border-bottom-right-radius: 16px;
  background: #f9f9f9;
  box-shadow: 0 8px 24px rgba(0,0,0,0.3);
  transition: all 0.3s ease;
  position: relative;
  color: #1a202c;
}

/* Tabs bar */
.tabs {
  display: flex;
  margin: 0;
  padding: 0;
  position: relative;
  z-index: 10;
  border-radius: 12px 12px 0 0;
  overflow: hidden;
  border-bottom: none;
  background: #f9f9f9;
}

.tab {
  flex: 1;
  padding: 10px 16px;
  text-align: center;
  cursor: pointer;
  border: 1px solid lightgrey; 
  border-right: none; 
  background: lightgrey;
  color: #1a202c;
  font-weight: 500;
  transition: all 0.3s ease;
}

.tab:last-child {
  border-right: 1px solid #f9f9f9;
}

.tab.active {
  background-color: #f9f9f9;
  box-shadow: 0 4px 12px rgba(49,130,206,0.2);
  border-color: #f9f9f9; 
}





/* Summary / Edit form */
.edit-form, .summary-info, .preview {
  padding: 16px;
  background: #f9f9f9;
}

.edit-form .form-group {
  margin-bottom: 10px;
  width: 95%;
}

.edit-form input, .edit-form textarea {
  width: 100%;
  padding: 10px 15px;
  border-radius: 8px;
  border: 1px solid #cbd5e0;
  font-size: 0.9rem;
}

.edit-form input:focus, .edit-form textarea:focus {
  outline: none;
  border-color: #3182ce;
  box-shadow: 0 0 0 3px rgba(49,130,206,0.2);
}

/* Buttons */
.btn, .btn.small, .add-member-form button, .remove-btn, .btn-link {
  font-weight: 600;
  border-radius: 12px;
  transition: all 0.3s ease;
  cursor: pointer;
}

.btn, .btn.small, .add-member-form button {
  background: linear-gradient(90deg, #3182ce, #63b3ed);
  color: #fff;
  border: none;
  padding: 10px 16px;
}

.btn:hover:not(:disabled), .btn.small:hover:not(:disabled), .add-member-form button:hover {
  transform: translateY(-1px);
  box-shadow: 0 8px 20px rgba(49,130,206,0.3);
}

.remove-btn {
  background: linear-gradient(90deg, #d64545, #e74c3c);
  color: #fff;
  border: none;
  padding: 6px 12px;
  font-size: 0.85rem;
}

.remove-btn:disabled { opacity:0.6; cursor:not-allowed; }

.btn-link {
  display: inline-block;
  padding: 8px 14px;
  background: #eef6ff;
  color: #1a202c;
  border-radius: 12px;
  text-decoration: none;
  border: 1px solid #dbeafe;
}

.btn-link:hover { background: #e0f2ff; }

/* Members */
.members {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

/* Add member form */
.add-member-form {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
  margin-bottom: 12px;
}

.add-member-form input, 
.add-member-form select {
  padding: 8px 12px;
  border-radius: 8px;
  border: 1px solid #cbd5e0;
  font-size: 0.9rem;
}

.add-member-form button {
  padding: 8px 16px;
  font-size: 0.9rem;
}

/* List of members scrollable */
.members-list {
  max-height: 300px;
  overflow-y: auto;
  padding: 12px;
  border: 1px solid #e2e8f0;
  border-radius: 12px;
  background: #f9f9f9;
}

.row-actions { display:flex; gap:8px; align-items:center; }

.search-row {
  display: flex;
  margin: 8px 0;
}
.search-input {
  flex: 1;
  padding: 8px 12px;
  border-radius: 8px;
  border: 1px solid #cbd5e0;
}

.members-list::-webkit-scrollbar {
  width: 6px;
}

.members-list::-webkit-scrollbar-thumb {
  background-color: #3182ce;
  border-radius: 3px;
}

.members-list::-webkit-scrollbar-track {
  background: transparent;
}

.member-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 10px 0;
  border-bottom: 1px solid #e2e8f0;
  gap: 8px;
}

.member-row .info {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.member-row .email, .member-row .role, .member-row .job {
  font-size: 0.85rem;
  color: #4a5568;
}

/* Errors */
.error, .member-error {
  color: #b00020;
  margin: 8px 0;
  font-size: 0.9rem;
}

/* Summary / Meta */
.summary-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.summary-info p {
  margin: 6px 0;
  color: #2d3748;
}

.preview-item {
  padding: 10px 12px;
  border-radius: 12px;
  border: 1px solid #e2e8f0;
  background: #ffffff;
  margin-bottom: 8px;
  transition: all 0.3s ease;
}

.preview-item:hover {
  transform: translateY(-1px);
  box-shadow: 0 6px 16px rgba(0,0,0,0.05);
}

.meta-row {
  font-size: 0.85rem;
  color: #718096;
}

.preview-actions {
  margin-top: 10px;
}

.selecter {
  padding: 4px 6px;
  border-radius: 3px;
  border: 1px solid #cbd5e0;
  font-size: 0.9rem;
  transition: all 0.3s ease;
}

li{
  list-style-type: none;
  width: 95%;
  margin-left: -20px;
}

.empty { 
  color: #888; 
  margin-top: 12px; 
  font-style: italic; 
}


</style>