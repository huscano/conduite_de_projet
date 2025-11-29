<template>
  <div class="modal-backdrop" @click.self="onCancel">
    <div class="modal">
      <h3>{{ release && (release.releaseId || release.id) ? 'Modifier la Release' : 'Créer une Release' }}</h3>

      <form @submit.prevent="submit">
        <div class="form-group">
          <label for="name">Nom</label>
          <input id="name" v-model="name" required />
        </div>

        <div class="form-group">
          <label for="desc">Description</label>
          <textarea id="desc" v-model="description" rows="3"></textarea>
        </div>

        <div class="form-group">
          <label for="date">Date prévue</label>
          <input id="date" v-model="date" type="date" />
        </div>

        <div class="form-group">
          <label for="status">Statut</label>
          <select id="status" v-model="status">
            <option>Planned</option>
            <option>In Progress</option>
            <option>Released</option>
            <option>Cancelled</option>
          </select>
        </div>

        <div class="form-group">
          <label>Sprints associés</label>
          <div class="checkbox-list">
            <div v-for="sp in sprints" :key="sp._id || sp.sprintId" class="checkbox-item">
              <input
                :id="`sprint-${sp.sprintId}`"
                type="checkbox"
                :value="sp.sprintId"
                v-model.number="selectedSprints"
              />
              <label :for="`sprint-${sp.sprintId}`">{{ sp.sprintId }} - {{ sp.name }}</label>
            </div>
          </div>
        </div>

        <div class="form-group">
          <label>Tâches associées</label>
          <div class="checkbox-list">
            <div v-for="tk in tasks" :key="tk._id || tk.taskId" class="checkbox-item">
              <input
                :id="`task-${tk.taskId}`"
                type="checkbox"
                :value="tk.taskId"
                v-model.number="selectedTasks"
              />
              <label :for="`task-${tk.taskId}`">{{ tk.taskId }} - {{ tk.title }}</label>
            </div>
          </div>
        </div>

        <div class="actions">
          <button class="btn primary" type="submit">{{ release ? 'Enregistrer' : 'Créer' }}</button>
          <button type="button" class="btn" @click="onCancel">Annuler</button>
        </div>
      </form>

      <div v-if="error" class="error">{{ error }}</div>
    </div>
  </div>
</template>

<script setup>
import { ref, watch, onMounted } from 'vue';
import axios from 'axios';

const props = defineProps({
  projectId: { type: String, required: true },
  release: { type: Object, required: false }
});

const emits = defineEmits(['updated', 'cancel']);

const name = ref('');
const description = ref('');
const date = ref('');
const status = ref('Planned');
const selectedSprints = ref([]);
const selectedTasks = ref([]);
const error = ref('');
const sprints = ref([]);
const tasks = ref([]);

const fetchSprintsAndTasks = async () => {
  try {
    const token = localStorage.getItem('token');
    if (token) axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
    
    const [sprintRes, taskRes] = await Promise.all([
      axios.get(`/api/projects/${props.projectId}/sprints`),
      axios.get(`/api/projects/${props.projectId}/tasks`)
    ]);

    sprints.value = sprintRes.data;
    tasks.value = taskRes.data;
  } catch (err) {
    console.warn('Unable to fetch sprints/tasks for release form', err);
  }
};

watch(() => props.release, (newRelease) => {
  if (newRelease && (newRelease.releaseId || newRelease.id)) {
    name.value = newRelease.name || '';
    description.value = newRelease.description || '';
    date.value = newRelease.date ? newRelease.date.split('T')[0] : '';
    status.value = newRelease.status || 'Planned';
    selectedSprints.value = Array.isArray(newRelease.sprints) ? newRelease.sprints : [];
    selectedTasks.value = Array.isArray(newRelease.tasks) ? newRelease.tasks : [];
  } else {
    name.value = '';
    description.value = '';
    date.value = '';
    status.value = 'Planned';
    selectedSprints.value = [];
    selectedTasks.value = [];
  }
}, { immediate: true });

const submit = async () => {
  error.value = '';
  if (!name.value || !name.value.trim()) {
    error.value = 'Le nom est requis.';
    return;
  }

  try {
    const payload = {
      name: name.value.trim(),
      description: description.value || '',
      date: date.value || null,
      status: status.value,
      sprints: selectedSprints.value,
      tasks: selectedTasks.value
    };

    if (props.release && (props.release.releaseId || props.release.id)) {
      // update
      const releaseId = props.release.releaseId ?? props.release.id;
      const res = await axios.patch(`/api/projects/${props.projectId}/releases/${releaseId}`, payload);
      emits('updated', res.data);
    } else {
      // create
      const res = await axios.post(`/api/projects/${props.projectId}/releases`, payload);
      emits('updated', res.data);
    }
  } catch (err) {
    console.error('Release submit error', err);
    error.value = err.response?.data?.error || 'Erreur enregistrement Release';
  }
};

const onCancel = () => emits('cancel');

onMounted(fetchSprintsAndTasks);
</script>

<style scoped>
.modal-backdrop { position:fixed; left:0; top:0; right:0; bottom:0; background:rgba(0,0,0,0.35); display:flex; align-items:center; justify-content:center; z-index:50 }
.modal { background:#fff; padding:18px; border-radius:8px; width:600px; max-width:92%; box-shadow:0 6px 24px rgba(0,0,0,0.2); max-height:85vh; overflow-y:auto }
.form-group { margin-bottom:12px }
label { display:block; font-weight:600; margin-bottom:6px; color:#333 }
input, textarea, select { width:100%; padding:8px; border:1px solid #ccc; border-radius:6px; box-sizing:border-box }
.checkbox-list { margin-top:8px; padding:8px; background:#f9f9f9; border-radius:6px; max-height:200px; overflow-y:auto }
.checkbox-item { margin-bottom:6px; display:flex; align-items:center; gap:8px }
.checkbox-item input { width:auto; margin:0 }
.actions { display:flex; gap:8px; justify-content:flex-end; margin-top:12px }
.btn { padding:8px 12px; border-radius:6px; border:none; cursor:pointer; background:#eee }
.btn.primary { background:#2b6cb0; color:#fff }
.error { color:#b00020; margin-top:8px }
</style>
