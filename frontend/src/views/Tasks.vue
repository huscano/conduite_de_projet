<template>
  <div class="tasks-page">
    <div class="header">
      <h1>Tâches</h1>
      <button class="btn" @click="showForm = !showForm">Nouvelle Tâche</button>
    </div>

    <div v-if="showForm" class="new-task-form">
      <TaskForm :projectId="projectId" @created="onCreated" @cancel="onCancel" />
    </div>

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
          <td><button class="small-btn" @click="deleteTask(t)">Supprimer</button></td>
        </tr>
      </tbody>
    </table>

    <div v-if="!loading && tasks.length === 0" class="empty">Aucune tâche pour l'instant.</div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue';
import axios from 'axios';
import TaskForm from '../components/TaskForm.vue';
import { useRoute } from 'vue-router';

const route = useRoute();
const projectId = route.params.id || null;

const tasks = ref([]);
const loading = ref(false);
const error = ref('');
const showForm = ref(false);

const fetchTasks = async () => {
  loading.value = true;
  try {
    if (!projectId) return;
    const token = localStorage.getItem('token');
    if (token) axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
    const res = await axios.get(`/api/projects/${projectId}/tasks`);
    tasks.value = res.data || [];
    // already sorted server-side by userStoryId asc
    error.value = '';
  } catch (err) {
    console.error('Erreur fetch tasks', err);
    error.value = err.response?.data?.error || 'Erreur chargement tâches';
  } finally {
    loading.value = false;
  }
};

const onCreated = async (created) => {
  showForm.value = false;
  await fetchTasks();
};

const onCancel = () => { showForm.value = false; };

const getCreatorEmail = (t) => {
  const cb = t.createdBy;
  if (!cb) return '-';
  if (typeof cb === 'string') return cb;
  return cb.email || cb._id || '-';
};

const deleteTask = async (t) => {
  if (!confirm('Supprimer cette tâche ?')) return;
  try {
    await axios.delete(`/api/projects/${projectId}/tasks/${t.taskId}`);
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

onMounted(fetchTasks);
</script>

<style scoped>
.tasks-page { max-width:900px; margin:20px auto; padding:12px }
.header { display:flex; justify-content:space-between; align-items:center }
.new-task-form { margin:12px 0; padding:12px; border:1px solid #eee; border-radius:6px }
.tasks-table { width:100%; border-collapse:collapse; margin-top:12px }
.tasks-table th, .tasks-table td { border:1px solid #eee; padding:8px; text-align:left }
.small-btn { background:#eee; border-radius:6px; padding:6px 8px; cursor:pointer; border:none }
.error { color:#b00020; margin-top:8px }
</style>
