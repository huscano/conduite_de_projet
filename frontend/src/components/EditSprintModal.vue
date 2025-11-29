<template>
  <div class="modal-backdrop" @click.self="onCancel">
    <div class="modal">
  <h3>{{ props.sprint && (props.sprint.sprintId || props.sprint.id) ? 'Modifier le Sprint' : 'Créer un Sprint' }}</h3>

      <form @submit.prevent="submit">
        <div class="form-group">
          <label for="name">Nom</label>
          <input id="name" v-model="name" required />
        </div>

        <div class="form-group">
          <label>Associer des User Stories</label>
          <div class="us-list">
            <label v-for="iss in issues" :key="iss._id || iss.issueId" class="us-item">
              <input type="checkbox" :value="iss.issueId" v-model="userStories" />
              <span class="us-label">{{ iss.title }}</span>
            </label>
            <div v-if="!issues.length" class="muted">Aucune User Story disponible.</div>
          </div>
        </div>

        <div class="form-group">
          <label for="desc">Description</label>
          <textarea id="desc" v-model="description" rows="4"></textarea>
        </div>

        <div class="form-group">
          <label for="status">Statut</label>
          <select id="status" v-model="status">
            <option>Planned</option>
            <option>In Progress</option>
            <option>Completed</option>
          </select>
        </div>

        <div class="actions">
          <button class="btn primary" type="submit">Enregistrer</button>
          <button type="button" class="btn" @click="onCancel">Annuler</button>
        </div>
      </form>

      <div v-if="error" class="error">{{ error }}</div>
    </div>
  </div>
</template>

<script setup>
import { ref, watch } from 'vue';
import axios from 'axios';

const props = defineProps({
  projectId: { type: String, required: true },
  sprint: { type: Object, required: false }
});

const emits = defineEmits(['updated', 'cancel']);

const name = ref('');
const description = ref('');
const status = ref('Planned');
const userStories = ref([]);
const issues = ref([]);
const error = ref('');

// Initialize form with sprint data
watch(() => props.sprint, (newSprint) => {
  if (newSprint) {
    name.value = newSprint.name || '';
    description.value = newSprint.description || '';
    status.value = newSprint.status || 'Planned';
    userStories.value = Array.isArray(newSprint.userStories) ? newSprint.userStories.map(n => Number(n)) : [];
  } else {
    name.value = '';
    description.value = '';
    status.value = 'Planned';
  }
}, { immediate: true });

const fetchIssues = async () => {
  try {
    if (!props.projectId) return;
    const token = localStorage.getItem('token');
    if (token) axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
    const res = await axios.get(`/api/projects/${props.projectId}/issues`);
    issues.value = Array.isArray(res.data) ? res.data : [];
  } catch (err) {
    console.warn('Unable to fetch issues for sprint modal', err);
    issues.value = [];
  }
};

// fetch issues when modal is used
if (props.projectId) fetchIssues();

const submit = async () => {
  error.value = '';
  if (!name.value || !name.value.trim()) {
    error.value = 'Le nom est requis.';
    return;
  }

  try {
    // If sprint prop provided and has an id/sprintId => update, otherwise create
    if (props.sprint && (props.sprint.sprintId || props.sprint.id)) {
      const sprintId = props.sprint.sprintId ?? props.sprint.id;
      const res = await axios.patch(`/api/projects/${props.projectId}/sprints/${sprintId}`, {
        name: name.value.trim(),
        description: description.value || '',
        status: status.value,
        userStories: userStories.value
      });
      emits('updated', res.data);
    } else {
      // create
      const res = await axios.post(`/api/projects/${props.projectId}/sprints`, {
        name: name.value.trim(),
        description: description.value || '',
        status: status.value,
        userStories: userStories.value
      });
      emits('updated', res.data);
    }
  } catch (err) {
    console.error('Sprint submit error', err);
    error.value = err.response?.data?.error || 'Erreur enregistrement Sprint';
  }
};

const onCancel = () => emits('cancel');
</script>

<style scoped>

/* ---------- BACKDROP ---------- */
.modal-backdrop {
  position: fixed;
  inset: 0;
  background: rgba(0,0,0,0.35);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 50;
}

/* ---------- MODAL ---------- */
.modal {
  background: #fff;
  padding: 22px;
  border-radius: 12px;
  width: 520px;
  max-width: 92%;
  box-shadow: 0 8px 32px rgba(0,0,0,0.18);
  animation: fadeIn 0.2s ease-out;
}

@keyframes fadeIn {
  from { opacity: 0; transform: translateY(-8px); }
  to   { opacity: 1; transform: translateY(0); }
}

h3 {
  margin-top: 0;
  margin-bottom: 16px;
  color: #1a202c;
}

/* ---------- FORM ---------- */
.form-group {
  margin-bottom: 14px;
}

label {
  display: block;
  font-weight: 600;
  margin-bottom: 6px;
  color: #2d3748;
}

input,
textarea,
select {
  width: 100%;
  padding: 9px 10px;
  border: 1px solid #cbd5e1;
  border-radius: 8px;
  font-size: 0.95rem;
  transition: border 0.2s;
}

input:focus,
textarea:focus,
select:focus {
  outline: none;
  border-color: #3b82f6;
}

/* ---------- USER STORIES LIST ---------- */
.us-list {
  max-height: 200px;
  overflow-y: auto;
  border: 1px solid #e2e8f0;
  padding: 8px;
  border-radius: 8px;
  background: #f8fafc;
}

.us-item {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 6px 4px;
  border-radius: 6px;
  cursor: pointer;
  transition: background 0.15s;
}

.us-item:hover {
  background: #eef2f7;
}

.us-item input[type="checkbox"] {
  transform: scale(1.15);
}

.us-label {
  color: #1a202c;
  font-size: 0.92rem;
}

.muted {
  color: #6b7280;
  padding: 4px 0;
  font-style: italic;
}

/* ---------- ACTIONS ---------- */
.actions {
  display: flex;
  gap: 10px;
  justify-content: flex-end;
  margin-top: 16px;
}

.btn {
  padding: 8px 14px;
  border-radius: 8px;
  border: none;
  cursor: pointer;
  font-size: 0.95rem;
  transition: background 0.2s;
}

.btn.primary {
  background: #2563eb;
  color: #fff;
}

.btn.primary:hover {
  background: #1e4ecf;
}

.btn:hover {
  background: #e2e8f0;
}

.error {
  color: #b00020;
  margin-top: 10px;
  font-weight: 600;
}

</style>

