<template>
  <div class="modal-backdrop" @click.self="onCancel">
    <div class="modal">
      <h3>Modifier User Story</h3>

      <form @submit.prevent="submit">
        <div class="form-group">
          <label for="title">Titre</label>
          <input id="title" v-model="title" required />
        </div>

        <div class="form-group">
          <label for="desc">Description</label>
          <textarea id="desc" v-model="description" rows="4"></textarea>
        </div>

        <div class="form-group">
          <label for="priority">Priorité</label>
          <select id="priority" v-model="priority">
            <option>Low</option>
            <option>Medium</option>
            <option>High</option>
          </select>
        </div>

        <div class="form-group">
          <label for="status">Statut</label>
          <select id="status" v-model="status">
            <option>Open</option>
            <option>In Progress</option>
            <option>Done</option>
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
  issue: { type: Object, required: true }
});

const emits = defineEmits(['updated', 'cancel']);

const title = ref('');
const description = ref('');
const priority = ref('Medium');
const status = ref('Open');
const error = ref('');

// Initialize form with issue data
watch(() => props.issue, (newIssue) => {
  if (newIssue) {
    title.value = newIssue.title || '';
    description.value = newIssue.description || '';
    priority.value = newIssue.priority || 'Medium';
    status.value = newIssue.status || 'Open';
  }
}, { immediate: true });

const submit = async () => {
  error.value = '';
  if (!title.value || !title.value.trim()) {
    error.value = 'Le titre est requis.';
    return;
  }

  try {
    const issueId = props.issue.issueId ?? props.issue.id;
    const res = await axios.patch(`/api/projects/${props.projectId}/issues/${issueId}`, {
      title: title.value.trim(),
      description: description.value || '',
      priority: priority.value,
      status: status.value
    });
    emits('updated', res.data);
  } catch (err) {
    console.error('Update issue error', err);
    error.value = err.response?.data?.error || 'Erreur modification US';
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
