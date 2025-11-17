<template>
  <div class="modal-backdrop" @click.self="onCancel">
    <div class="modal">
      <h3>Nouvelle User Story</h3>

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

        <div class="actions">
          <button class="btn primary" type="submit">Créer</button>
          <button type="button" class="btn" @click="onCancel">Annuler</button>
        </div>
      </form>

      <div v-if="error" class="error">{{ error }}</div>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue';
import axios from 'axios';
import { useAuthStore } from '../stores/useAuthStore';

const props = defineProps({ projectId: { type: String, default: null } });
const emits = defineEmits(['created', 'cancel']);

const title = ref('');
const description = ref('');
const priority = ref('Medium');
const error = ref('');

const auth = useAuthStore();

const submit = async () => {
  error.value = '';
  if (!title.value || !title.value.trim()) {
    error.value = 'Le titre est requis.';
    return;
  }

  try {
    if (props.projectId) {
      // backend expects { title, description, priority }
      const res = await axios.post(`/api/projects/${props.projectId}/issues`, {
        title: title.value.trim(),
        description: description.value || '',
        priority: priority.value || 'Medium'
      });
      emits('created', res.data);
    } else {
      const local = {
        id: Date.now(),
        title: title.value.trim(),
        description: description.value || '',
        priority: priority.value || 'Medium',
        status: 'Open',
        createdAt: new Date().toISOString(),
        createdBy: auth.user?._id || auth.user?.id || null
      };
      emits('created', local);
    }

    // reset
    title.value = '';
    description.value = '';
    priority.value = 'Medium';
  } catch (err) {
    console.error('Create issue error', err);
    error.value = err.response?.data?.error || 'Erreur création US';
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
