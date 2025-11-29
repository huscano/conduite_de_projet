<template>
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

        <!-- Formulaire ajout membre: visible admin + modérateur -->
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
            <!-- Le modérateur ne peut choisir que Collaborateur -->
          <select
            v-model="newMemberRole"
            :disabled="addLoading || isModeratorOnly"
          >
            <option value="Collaborateur">Collaborateur</option>
            <option value="Modérateur" :disabled="isModeratorOnly">Modérateur</option>
          </select>
          <button type="submit" :disabled="addLoading">
            {{ addLoading ? 'Ajout...' : 'Ajouter' }}
          </button>
        </form>
        <p v-if="memberError" class="member-error">{{ memberError }}</p>

        <ul>
          <li
            v-for="m in project.membres"
            :key="m.user._id"
            class="member-row"
          >
            <div class="info">
              <strong>{{ m.user.nom || m.user.email }}</strong>
              <span class="email">{{ m.user.email }}</span>
              <span class="role">Rôle: {{ m.role }}</span>
              <span class="job" v-if="m.job">Métier: {{ m.job }}</span>
              <div v-if="isAdmin && m.user._id !== project.adminId._id" class="inline-edit">
                <select :value="m.role" @change="updateRole(m.user._id, $event.target.value)">
                  <option value="Collaborateur">Collaborateur</option>
                  <option value="Modérateur">Modérateur</option>
                </select>
              </div>
              <div v-if="m.user._id === currentUserId" class="inline-edit">
                <select :value="m.job || ''" @change="setJob($event.target.value)">
                  <option value="" disabled>Choisir métier</option>
                  <option value="Product Owner">Product Owner</option>
                  <option value="Developper">Developper</option>
                  <option value="Manager">Manager</option>
                </select>
              </div>
            </div>
            <!-- Bouton suppression: admin ou modérateur, interdit sur admin -->
            <button
              v-if="canManageMembers && m.user._id !== project.adminId._id"
              class="remove-btn"
              @click="removeMember(m.user._id)"
              :disabled="removeLoadingId === m.user._id"
            >
              {{ removeLoadingId === m.user._id ? 'Suppression...' : 'Supprimer' }}
            </button>
          </li>
        </ul>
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
      <section v-if="activeTab === 'Documentation'" class="docs-section">
        <h2>Documentation</h2>
        <p>Consultez la documentation relative au projet.</p>
        <router-link class="btn" :to="`/projects/${route.params.id}/docs`">Accéder à la Documentation</router-link>
      </section>

      <section v-if="activeTab === 'Releases'" class="preview releases-preview">
        <div class="releases-section">
          <h2>Aperçu des Releases</h2>
          <div v-if="releases.length" class="releases-list">
            <div v-for="rel in releases" :key="rel._id || rel.releaseId" class="release-item">
              <div class="release-header">
                <strong>{{ rel.version }} - {{ rel.name }}</strong>
                <span :class="['status-badge', 'status-' + (rel.status || 'Planned').toLowerCase().replace(/ /g, '-')]">
                  {{ rel.status || 'Planned' }}
                </span>
              </div>
              <div v-if="rel.description" class="release-description">{{ rel.description }}</div>
              <div class="release-meta">
                <span v-if="rel.date"> {{ formatDate(rel.date) }}</span>
                <span v-if="rel.sprints && rel.sprints.length"> {{ rel.sprints.length }} Sprint(s)</span>
                <span v-if="rel.tasks && rel.tasks.length"> {{ rel.tasks.length }} Tâche(s)</span>
              </div>
            </div>
          </div>
          <div v-else class="empty">Aucune release pour l'instant.</div>
           <div class="preview-actions">
            <router-link class="btn-link" :to="`/projects/${route.params.id}/releases`">Voir toutes les Releases</router-link>
          </div>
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
// Navbar rendered globally from App.vue

const route = useRoute();
const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

const project = ref(null);
const loading = ref(true);
const error = ref('');

const tabs = ['US', 'Tâches', 'Sprints', 'Releases','Documentation','Collaborateurs','Résumé'];
const activeTab = ref('US');

const issues = ref([]);
const sprints = ref([]);
const tasks = ref([]);
const releases = ref([]);
const showReleaseModal = ref(false);
const editingRelease = ref(null);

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
    const token = localStorage.getItem('token');
    if (token) axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
    const res = await axios.get(`/api/projects/${route.params.id}/releases`);
    releases.value = res.data;
  } catch (err) {
    console.warn('Unable to fetch releases preview', err);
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
const addLoading = ref(false);
const memberError = ref('');
const removeLoadingId = ref(null);
const roleUpdating = ref(null);
const jobUpdating = ref(false);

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

const isAdmin = computed(() => project.value?.adminId?._id === currentUserId);
const isModerator = computed(() => (project.value?.membres || []).some(m => m.user._id === currentUserId && m.role === 'Modérateur'));
const isModeratorOnly = computed(() => isModerator.value && !isAdmin.value);
const canManageMembers = computed(() => isAdmin.value || isModerator.value);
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
      { email: newMemberEmail.value.trim(), role: newMemberRole.value }, 
      { headers: getAuthHeaders() }
    );
    newMemberEmail.value = '';
    newMemberRole.value = 'Collaborateur';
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

const setJob = async (job) => {
  if (!job) return;
  jobUpdating.value = true;
  try {
    await axios.patch(`${API_URL}/api/projects/${route.params.id}/set-job`, { job }, { headers: getAuthHeaders() });
    await load();
  } catch (err) {
    memberError.value = err.response?.data?.error || 'Erreur mise à jour métier.';
  } finally { jobUpdating.value = false; }
};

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
.project-overview { max-width: 900px; margin: 24px auto; padding: 12px }
.tabs { display:flex; gap:8px; margin:16px 0 }
.tab { padding:6px 14px; border:1px solid #ccc; background:#f9f9f9; cursor:pointer; border-radius:4px }
.tab.active { background:#2b6cb0; color:#fff; border-color:#2b6cb0 }
.add-member-form { display:flex; gap:8px; margin:12px 0; flex-wrap:wrap }
.add-member-form input, .add-member-form select { padding:6px 8px; border:1px solid #ccc; border-radius:4px }
.add-member-form button { padding:6px 14px; background:#2b6cb0; color:#fff; border:none; border-radius:4px; cursor:pointer }
.member-error { color:#b00020; margin-bottom:8px }
.members ul { list-style:none; padding:0; margin:0 }
.member-row { display:flex; justify-content:space-between; align-items:center; padding:8px 0; border-bottom:1px solid #eee }
.member-row .info { display:flex; flex-direction:column; gap:2px }
.member-row .email { font-size:12px; color:#555 }
.member-row .role, .member-row .job { font-size:12px; color:#333 }
.remove-btn { background:#c53030; color:#fff; border:none; padding:4px 10px; border-radius:4px; cursor:pointer; font-size:12px }
.remove-btn:disabled { opacity:0.6; cursor:not-allowed }
.inline-edit select { margin-top:4px; padding:4px 6px; font-size:12px }
.error { color:#b00020 }
.desc { color:#444 }
.btn { display:inline-block; margin-top:16px; padding:8px 14px; background:#2b6cb0; color:#fff; border-radius:4px; text-decoration:none }
.project-actions { display:flex; gap:8px; align-items:center; margin:12px 0 }
.btn-link { display:inline-block; margin-top:0; padding:8px 12px; background:#eef6ff; color:#1a202c; border-radius:6px; text-decoration:none; border:1px solid #dbeafe }
.btn-link:hover { background:#e0f2ff }
.summary-header { display:flex; justify-content:space-between; align-items:center }
.edit-form { margin-top:12px; padding:12px; border:1px solid #eee; border-radius:6px; background:#fff }
.edit-form .form-group { margin-bottom:8px }
.btn.small { padding:6px 10px; font-size:0.9em; border-radius:6px }
.summary-info p { margin:6px 0 }
.preview .preview-item { padding:8px 10px; border:1px solid #f0f0f0; margin-bottom:8px; border-radius:6px; background:#fff }
.meta-row { color:#666; font-size:0.9em }
.preview-actions { margin-top:8px }
.releases-section { margin-top:12px }
.releases-list { display:flex; flex-direction:column; gap:12px }
.release-item { padding:12px; border:1px solid #e0e0e0; border-radius:6px; background:#fafafa }
.release-header { display:flex; justify-content:space-between; align-items:center; margin-bottom:6px }
.release-description { color:#555; font-size:0.95em; margin-bottom:6px }
.release-meta { color:#888; font-size:0.9em; display:flex; gap:12px; flex-wrap:wrap }
.status-badge { display:inline-block; padding:4px 10px; border-radius:4px; font-size:0.85em; font-weight:600 }
.status-planned { background:#e8f5e9; color:#388e3c }
.status-in-progress { background:#fff3e0; color:#f57c00 }
.status-released { background:#e3f2fd; color:#1976d2 }
.docs-section { padding:16px; border:1px solid #e8f5e9; border-radius:6px; background:#f5fdf9 }
.docs-section h2 { color:#2b6cb0; margin-bottom:8px }
.docs-section p { color:#555; margin-bottom:12px }
.status-cancelled { background:#ffebee; color:#d32f2f }
.empty { color:#888; margin-top:12px; font-style:italic }
</style>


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
  border: 1px solid lightgrey; /* same as parent */
  border-right: none; /* remove internal borders */
  background: lightgrey;
  color: #1a202c;
  font-weight: 500;
  transition: all 0.3s ease;
}

.tab:last-child {
  border-right: 1px solid #f9f9f9; /* add border back to last tab */
}

.tab.active {
  background-color: #f9f9f9;
  box-shadow: 0 4px 12px rgba(49,130,206,0.2);
  border-color: #f9f9f9; /* match active color */
}
