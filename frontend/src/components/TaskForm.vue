<template>
  <div class="task-form">
    <form @submit.prevent="submit">
      <div class="form-group">
        <label for="title">Titre</label>
        <input id="title" v-model="title" required />
      </div>

      <div class="form-group">
        <label for="desc">Description</label>
        <textarea id="desc" v-model="description" rows="3"></textarea>
      </div>

      <div class="form-group">
        <label for="us">User Story associée</label>
        <select id="us" v-model="userStoryId" required>
          <option value="" disabled>Choisir une US</option>
          <option v-for="iss in issues" :key="iss._id || iss.issueId" :value="getIssueId(iss)">
            {{ getIssueId(iss) }} - {{ iss.title }}
          </option>
        </select>
      </div>

      <div class="actions">
        <button class="btn primary" type="submit">Ajouter tâche</button>
        <button type="button" class="btn" @click="$emit('cancel')">Annuler</button>
      </div>
    </form>

    <div v-if="error" class="error">{{ error }}</div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue';
import axios from 'axios';

const props = defineProps({ projectId: { type: String, required: true } });
const emits = defineEmits(['created', 'cancel']);

const title = ref('');
const description = ref('');
const userStoryId = ref('');
const error = ref('');
const issues = ref([]);

const getIssueId = (iss) => iss.issueId ?? iss.id ?? iss._id ?? '-';

const fetchIssues = async () => {
  try {
    const token = localStorage.getItem('token');
    if (token) axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
    const res = await axios.get(`/api/projects/${props.projectId}/issues`);
    issues.value = res.data;
  } catch (err) {
    console.warn('Unable to fetch issues for task form', err);
  }
};

onMounted(fetchIssues);

const submit = async () => {
  error.value = '';
  if (!title.value.trim() || !userStoryId.value) {
    error.value = 'Titre et US requis.';
    return;
  }
  try {
    const payload = { title: title.value.trim(), description: description.value || '', userStoryId: Number(userStoryId.value) };
    const res = await axios.post(`/api/projects/${props.projectId}/tasks`, payload);
    emits('created', res.data);
    title.value = '';
    description.value = '';
    userStoryId.value = '';
  } catch (err) {
    console.error('Create task error', err);
    error.value = err.response?.data?.error || 'Erreur création tâche';
  }
};
</script>

<style scoped>
.form-group { margin-bottom:8px }
input, textarea, select { width:100%; padding:8px; border:1px solid #ccc; border-radius:6px }
.actions { display:flex; gap:8px; justify-content:flex-end }
.error { color:#b00020; margin-top:8px }
</style>
