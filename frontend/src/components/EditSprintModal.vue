<template>
  <div class="modal-backdrop" @click.self="onCancel">
    <div class="modal">
      <h3>Modifier le Sprint</h3>

      <form @submit.prevent="submit">
        <div class="form-group">
          <label for="name">Nom</label>
          <input id="name" v-model="name" required />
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
  sprint: { type: Object, required: true }
});

const emits = defineEmits(['updated', 'cancel']);

const name = ref('');
const description = ref('');
const status = ref('Planned');
const error = ref('');

// Initialize form with sprint data
watch(() => props.sprint, (newSprint) => {
  if (newSprint) {
    name.value = newSprint.name || '';
    description.value = newSprint.description || '';
    status.value = newSprint.status || 'Planned';
  }
}, { immediate: true });

const submit = async () => {
  error.value = '';
  if (!name.value || !name.value.trim()) {
    error.value = 'Le nom est requis.';
    return;
  }

  try {
    const sprintId = props.sprint.sprintId ?? props.sprint.id;
    const res = await axios.patch(`/api/projects/${props.projectId}/sprints/${sprintId}`, {
      name: name.value.trim(),
      description: description.value || '',
      status: status.value
    });
    emits('updated', res.data);
  } catch (err) {
    console.error('Update sprint error', err);
    error.value = err.response?.data?.error || 'Erreur modification Sprint';
  }
};

const onCancel = () => emits('cancel');
</script>

<style scoped>
.modal-backdrop { position:fixed; left:0; top:0; right:0; bottom:0; background:rgba(0,0,0,0.35); display:flex; align-items:center; justify-content:center; z-index:50 }
.modal { background:#fff; padding:18px; border-radius:8px; width:520px; max-width:92%; box-shadow:0 6px 24px rgba(0,0,0,0.2) }
.form-group { margin-bottom:10px }
label { display:block; font-weight:600; margin-bottom:6px }
input, textarea, select { width:100%; padding:8px; border:1px solid #ccc; border-radius:6px }
.actions { display:flex; gap:8px; justify-content:flex-end; margin-top:8px }
.btn { padding:8px 12px; border-radius:6px; border:none; cursor:pointer }
.btn.primary { background:#2b6cb0; color:#fff }
.error { color:#b00020; margin-top:8px }
</style>
