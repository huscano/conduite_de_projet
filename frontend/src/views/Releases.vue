<template>
  <Navbar />
  <div class="releases-page">
    <div class="header">
      <div class="header-left">
        <h1>Releases</h1>
        <router-link v-if="projectId" :to="`/projects/${projectId}`" class="btn-link small">← Retour au projet</router-link>
      </div>
      <div class="header-actions">
        <button class="btn primary" @click="openModal" v-if="canManageReleases">Nouvelle Release</button>
      </div>
    </div>

    <ReleaseForm 
      v-if="showModal" 
      :projectId="projectId" 
      :sprints="sprints"
      :tasks="tasks"
      :release="editingRelease"
      @created="onReleaseCreated"
      @updated="onReleaseUpdated"
      @cancel="closeModal"
    />

    <div v-if="loading" class="loader">Chargement des releases...</div>
    <div v-if="error" class="error">{{ error }}</div>

    <div v-if="!loading && releases.length === 0" class="empty">Aucune release pour l'instant.</div>

    <div v-if="!loading && releases.length" class="releases-grid">
      <div v-for="release in releases" :key="release._id" class="release-card">
        <div class="release-header">
          <h3>{{ release.version }} - {{ release.name }}</h3>
          <span :class="['status-badge', 'status-' + (release.status || 'Planned').toLowerCase().replace(/ /g, '-')]">
            {{ release.status || 'Planned' }}
          </span>
        </div>

        <p class="description">{{ release.description || 'Pas de description' }}</p>

        <div class="meta">
          <p><strong>Date :</strong> {{ formatDate(release.date) }}</p>
          <p v-if="release.sprints && release.sprints.length">
            <strong>Sprints :</strong> {{ release.sprints.join(', ') }}
          </p>
          <p v-if="release.tasks && release.tasks.length">
            <strong>Tâches :</strong> {{ release.tasks.length }}
          </p>
        </div>

        <div class="actions" v-if="canManageReleases">
          <button v-if="release.status !== 'Released'" class="small-btn validate-btn" @click="openValidationModal(release)">Valider</button>
          <button class="small-btn edit-btn" @click="editRelease(release)">Modifier</button>
          <button class="small-btn delete-btn" @click="deleteRelease(release)">Supprimer</button>
        </div>
      </div>
    </div>

    <!-- Validation Modal -->
    <div v-if="showValidationModal" class="modal-overlay" @click.self="closeValidationModal">
      <div class="modal-content">
        <div class="modal-header">
          <h2>Valider la Release {{ selectedRelease?.name }}</h2>
          <button @click="closeValidationModal" class="close-btn">✕</button>
        </div>

        <div class="modal-body">
          <p class="modal-info">Fournissez les documentations pour chaque catégorie d'utilisateur.</p>

          <div class="validation-form">
            <div class="doc-section">
              <h3>📖 Documentation Utilisateur</h3>
              <textarea v-model="validationDocs.userDocContent" 
                placeholder="Documentation pour les utilisateurs finaux (Markdown)..." 
                rows="6"></textarea>
            </div>

            <div class="doc-section">
              <h3>⚙️ Documentation Administrateur</h3>
              <textarea v-model="validationDocs.adminDocContent" 
                placeholder="Documentation pour les administrateurs (Markdown)..." 
                rows="6"></textarea>
            </div>

            <div class="doc-section">
              <h3>👨‍💻 Documentation Développeur</h3>
              <textarea v-model="validationDocs.devDocContent" 
                placeholder="Documentation technique pour les développeurs (Markdown)..." 
                rows="6"></textarea>
            </div>

            <div v-if="validationError" class="error">{{ validationError }}</div>
          </div>
        </div>

        <div class="modal-footer">
          <button @click="submitValidation" :disabled="validatingRelease" class="btn success">
            {{ validatingRelease ? 'Validation...' : 'Valider et Publier' }}
          </button>
          <button @click="closeValidationModal" :disabled="validatingRelease" class="btn cancel">
            Annuler
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue';
import axios from 'axios';
import { useRoute } from 'vue-router';
import ReleaseForm from '../components/ReleaseForm.vue';
import Navbar from '../components/Navbar.vue';

const route = useRoute();
const projectId = route.params.id || null;

const releases = ref([]);
const sprints = ref([]);
const tasks = ref([]);
const loading = ref(false);
const error = ref('');
const showModal = ref(false);
const editingRelease = ref(null);
const canManageReleases = ref(false);
const project = ref(null);
const showValidationModal = ref(false);
const selectedRelease = ref(null);
const validatingRelease = ref(false);
const validationError = ref('');
const validationDocs = ref({
  userDocContent: '',
  adminDocContent: '',
  devDocContent: ''
});

const fetchProject = async () => {
  try {
    if (!projectId) return;
    const token = localStorage.getItem('token');
    if (token) axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
    const res = await axios.get(`/api/projects/${projectId}`);
    project.value = res.data;
    
    // Check if user is Manager or Admin
    const authUser = JSON.parse(localStorage.getItem('user') || 'null');
    if (authUser && res.data.membres) {
      const me = res.data.membres.find(m => m.user && m.user._id === authUser._id);
      if (me && ((me.job === 'Manager' && (me.role === 'Modérateur' || me.role === 'Admin')) || res.data.adminId._id === authUser._id)) {
        canManageReleases.value = true;
      }
    }
  } catch (err) {
    console.warn('Unable to fetch project', err);
  }
};

const fetchReleases = async () => {
  loading.value = true;
  try {
    if (!projectId) return;
    const token = localStorage.getItem('token');
    if (token) axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
    const res = await axios.get(`/api/projects/${projectId}/releases`);
    releases.value = res.data || [];
    error.value = '';
  } catch (err) {
    console.error('Erreur fetch releases', err);
    error.value = err.response?.data?.error || 'Erreur chargement releases';
  } finally {
    loading.value = false;
  }
};

const fetchSprints = async () => {
  try {
    if (!projectId) return;
    const token = localStorage.getItem('token');
    if (token) axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
    const res = await axios.get(`/api/projects/${projectId}/sprints`);
    sprints.value = res.data || [];
  } catch (err) {
    console.warn('Unable to fetch sprints', err);
  }
};

const fetchTasks = async () => {
  try {
    if (!projectId) return;
    const token = localStorage.getItem('token');
    if (token) axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
    const res = await axios.get(`/api/projects/${projectId}/tasks`);
    tasks.value = res.data || [];
  } catch (err) {
    console.warn('Unable to fetch tasks', err);
  }
};

const openModal = () => {
  editingRelease.value = null;
  showModal.value = true;
};

const closeModal = () => {
  showModal.value = false;
  editingRelease.value = null;
};

const editRelease = (release) => {
  editingRelease.value = release;
  showModal.value = true;
};

const onReleaseCreated = async (created) => {
  closeModal();
  await fetchReleases();
};

const onReleaseUpdated = async (updated) => {
  closeModal();
  await fetchReleases();
};

const deleteRelease = async (release) => {
  if (!confirm('Supprimer cette release ?')) return;
  try {
    const token = localStorage.getItem('token');
    if (token) axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
    await axios.delete(`/api/projects/${projectId}/releases/${release.releaseId}`);
    await fetchReleases();
  } catch (err) {
    console.error('Erreur delete release', err);
    alert(err.response?.data?.error || 'Erreur suppression');
  }
};

const formatDate = (d) => {
  try {
    return new Date(d).toLocaleDateString('fr-FR');
  } catch {
    return d;
  }
};

const openValidationModal = (release) => {
  selectedRelease.value = release;
  showValidationModal.value = true;
  validationDocs.value = {
    userDocContent: '',
    adminDocContent: '',
    devDocContent: ''
  };
  validationError.value = '';
};

const closeValidationModal = () => {
  showValidationModal.value = false;
  selectedRelease.value = null;
  validationError.value = '';
};

const submitValidation = async () => {
  if (!selectedRelease.value) return;

  // At least one doc should be provided
  if (!validationDocs.value.userDocContent?.trim() && 
      !validationDocs.value.adminDocContent?.trim() && 
      !validationDocs.value.devDocContent?.trim()) {
    validationError.value = 'Veuillez fournir au moins une documentation';
    return;
  }

  validatingRelease.value = true;
  validationError.value = '';

  try {
    const token = localStorage.getItem('token');
    if (token) axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
    
    const response = await axios.post(
      `/api/projects/${projectId}/releases/${selectedRelease.value.releaseId}/validate`,
      {
        userDocContent: validationDocs.value.userDocContent,
        adminDocContent: validationDocs.value.adminDocContent,
        devDocContent: validationDocs.value.devDocContent
      }
    );

    closeValidationModal();
    await fetchReleases();
    error.value = '';
  } catch (err) {
    validationError.value = err.response?.data?.error || 'Erreur lors de la validation';
    console.error('Erreur:', err);
  } finally {
    validatingRelease.value = false;
  }
};

// Note: download is performed per-document in the Project Documentation view

onMounted(async () => {
  await fetchProject();
  await fetchReleases();
  await fetchSprints();
  await fetchTasks();
});
</script>

<style scoped>
.releases-page { max-width:1200px; margin:20px auto; padding:12px }
.header { display:flex; justify-content:space-between; align-items:center; margin-bottom:20px }
.header-left { display:flex; flex-direction:column; gap:6px;color:#fff }
.header-left h1 { margin:0 }
.header-actions { display:flex; gap:8px }
.btn-link.small { display:inline-block; padding:6px 10px; background:#eef6ff; color:#1a202c; border-radius:6px; text-decoration:none; border:1px solid #dbeafe }
.btn { background:#2b6cb0; color:#fff; padding:8px 12px; border-radius:6px; border:none; cursor:pointer }
.btn.primary { background:#225ea8 }
.btn:hover { background:#1f5a91 }
.loader { color:#2b6cb0; margin:8px 0 }
.error { color:#b00020; margin:8px 0 }
.empty { color:#666; margin-top:12px }

.releases-grid { display:grid; grid-template-columns:repeat(auto-fill, minmax(350px, 1fr)); gap:16px; margin-top:20px }
.release-card { background: #fff; border:1px solid #eee; border-radius:8px; padding:16px; box-shadow:0 2px 4px rgba(0,0,0,0.1) }.release-header { display:flex; justify-content:space-between; align-items:flex-start; margin-bottom:12px }
.release-header h3 { margin:0; color:#333 }
.status-badge { display:inline-block; padding:4px 10px; border-radius:4px; font-size:0.85em; font-weight:600 }
.status-planned { background:#e8f5e9; color:#388e3c }
.status-in-progress { background:#fff3e0; color:#f57c00 }
.status-released { background:#e3f2fd; color:#1976d2 }
.status-cancelled { background:#ffebee; color:#d32f2f }

.description { margin:8px 0; color:#555; font-size:0.95em }
.meta { margin:12px 0; font-size:0.9em; color:#666 }
.meta p { margin:4px 0 }
.actions { display:flex; gap:6px; margin-top:12px }
.small-btn { padding:6px 8px; border-radius:4px; border:none; cursor:pointer; font-size:0.85em }
.validate-btn { background:#17a2b8; color:#fff }
.validate-btn:hover { background:#138496 }
.edit-btn { background:#4caf50; color:#fff; margin-right:6px }
.delete-btn { background:#f44336; color:#fff }

/* Modal Styles */
.modal-overlay { 
  position:fixed; top:0; left:0; right:0; bottom:0; 
  background:rgba(0,0,0,0.5); display:flex; 
  justify-content:center; align-items:center; z-index:1000 
}
.modal-content { 
  background:#fff; border-radius:8px; max-width:900px; width:90%; 
  max-height:90vh; overflow-y:auto; display:flex; flex-direction:column 
}
.modal-header { 
  display:flex; justify-content:space-between; align-items:center; 
  padding:20px; border-bottom:1px solid #ddd 
}
.modal-header h2 { margin:0; color:#333; font-size:20px }
.close-btn { background:none; border:none; font-size:24px; cursor:pointer; color:#999 }
.close-btn:hover { color:#333 }

.modal-body { flex:1; padding:20px; overflow-y:auto }
.modal-info { margin-top:0; margin-bottom:20px; color:#666; font-size:14px }

.validation-form { display:flex; flex-direction:column; gap:20px }
.doc-section { border:1px solid #ddd; border-radius:6px; padding:15px; background-color:#fafafa }
.doc-section h3 { margin:0 0 10px 0; color:#333; font-size:16px }
.doc-section textarea { 
  width:100%; padding:10px; border:1px solid #ddd; border-radius:4px; 
  font-family:'Monaco','Courier New',monospace; font-size:12px; color:#333; resize:vertical 
}

.modal-footer { 
  display:flex; gap:10px; padding:20px; border-top:1px solid #ddd; 
  justify-content:flex-end 
}
.btn.success { background:#28a745; color:#fff }
.btn.success:hover:not(:disabled) { background:#218838 }
.btn.cancel { background:#6c757d; color:#fff }
.btn.cancel:hover:not(:disabled) { background:#5a6268 }
.btn:disabled { background:#ccc; cursor:not-allowed }

</style>
