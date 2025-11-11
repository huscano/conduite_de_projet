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
        <p><strong>Admin:</strong> {{ project.adminId?.nom || project.adminId?.email }}</p>
        <p><strong>Date de création:</strong> {{ formattedDate }}</p>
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
    </div>
    <div v-else class="empty">Aucun projet à afficher.</div>
    <router-link class="btn" to="/projects/">Mes projets</router-link>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue';
import axios from 'axios';
import { useRoute } from 'vue-router';
import Navbar from '../components/Navbar.vue';

const route = useRoute();
const project = ref(null);
const loading = ref(true);
const error = ref('');

const tabs = ['Résumé', 'Collaborateurs'];
const activeTab = ref('Résumé');

const newMemberEmail = ref('');
const newMemberRole = ref('Collaborateur');
const addLoading = ref(false);
const memberError = ref('');
const removeLoadingId = ref(null);
const roleUpdating = ref(null);
const jobUpdating = ref(false);

function decodeToken() {
  const token = localStorage.getItem('token');
  if (!token) return null;
  try {
    const payload = JSON.parse(atob(token.split('.')[1]));
    return payload;
  } catch {
    return null;
  }
}
const tokenPayload = decodeToken();
const currentUserId = tokenPayload?.id || tokenPayload?._id || null;

const setAuthHeader = () => {
  const token = localStorage.getItem('token');
  if (token) axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
};

const load = async () => {
  loading.value = true;
  error.value = '';
  try {
    setAuthHeader();
    const res = await axios.get(`/api/projects/${route.params.id}`);
    project.value = res.data;
  } catch (err) {
    error.value = err.response?.data?.error || 'Impossible de charger le projet.';
  } finally {
    loading.value = false;
  }
};

const isAdmin = computed(() => {
  if (!project.value || !currentUserId) return false;
  return project.value.adminId?._id === currentUserId;
});

const isModerator = computed(() => {
  if (!project.value || !currentUserId) return false;
  return (project.value.membres || []).some(
    m => m.user._id === currentUserId && m.role === 'Modérateur'
  );
});

const isModeratorOnly = computed(() => isModerator.value && !isAdmin.value);
const canManageMembers = computed(() => isAdmin.value || isModerator.value);

const addMember = async () => {
  memberError.value = '';
  if (!newMemberEmail.value.trim()) {
    memberError.value = 'Email requis.';
    return;
  }
  addLoading.value = true;
  try {
    setAuthHeader();
    await axios.post(`/api/projects/${route.params.id}/add-member`, {
      email: newMemberEmail.value.trim(),
      role: newMemberRole.value
    });
    newMemberEmail.value = '';
    newMemberRole.value = 'Collaborateur';
    await load();
  } catch (err) {
    memberError.value = err.response?.data?.error || 'Erreur ajout membre.';
  } finally {
    addLoading.value = false;
  }
};

const removeMember = async (userId) => {
  memberError.value = '';
  removeLoadingId.value = userId;
  try {
    setAuthHeader();
    await axios.delete(`/api/projects/${route.params.id}/remove-member/${userId}`);
    await load();
  } catch (err) {
    memberError.value = err.response?.data?.error || 'Erreur suppression membre.';
  } finally {
    removeLoadingId.value = null;
  }
};

const updateRole = async (memberId, role) => {
  if (!isAdmin.value) return; // sécurité
  roleUpdating.value = memberId;
  try {
    setAuthHeader();
    await axios.patch(`/api/projects/${route.params.id}/member-role`, {
      memberId,
      role
    });
    await load();
  } catch (err) {
    memberError.value = err.response?.data?.error || 'Erreur mise à jour rôle.';
  } finally {
    roleUpdating.value = null;
  }
};

const setJob = async (job) => {
  if (!job) return;
  jobUpdating.value = true;
  try {
    setAuthHeader();
    await axios.patch(`/api/projects/${route.params.id}/set-job`, { job });
    await load();
  } catch (err) {
    memberError.value = err.response?.data?.error || 'Erreur mise à jour métier.';
  } finally {
    jobUpdating.value = false;
  }
};

onMounted(load);

const formattedDate = computed(() => {
  if (!project.value) return '';
  return new Date(project.value.dateCreation || project.value.createdAt).toLocaleString();
});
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
</style>


