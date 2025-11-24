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
.modal-backdrop {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.35);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 50;
  padding: 12px;
}

.modal {
  background: #ffffff;
  padding: 24px;
  border-radius: 12px;
  width: 520px;
  max-width: 92%;
  box-shadow: 0 8px 28px rgba(0, 0, 0, 0.25);
  animation: fadeIn 0.15s ease-in-out;
}

@keyframes fadeIn {
  from { opacity: 0; transform: translateY(-10px); }
  to { opacity: 1; transform: translateY(0); }
}

.modal h3 {
  margin-top: 0;
  margin-bottom: 16px;
  font-size: 1.6rem;
  color: #1a202c;
}

.form-group {
  margin-bottom: 14px;
}

label {
  display: block;
  font-weight: 600;
  margin-bottom: 6px;
  color: #1a202c;
}

input, textarea, select {
  width: 95%;
  margin: 0 auto;
  padding: 10px 12px;
  border: 1px solid #cbd5e1;
  border-radius: 8px;
  font-size: 0.95rem;
  transition: border-color 0.2s, box-shadow 0.2s;
}

#priority {
  width: 50%;
}

input:focus, textarea:focus, select:focus {
  border-color: #3b82f6;
  box-shadow: 0 0 0 2px rgba(59, 130, 246, 0.2);
  outline: none;
}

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
  font-weight: 500;
  transition: background 0.2s, transform 0.1s;
}

.btn:hover {
  transform: translateY(-1px);
}

.btn.primary {
  background: #2b6cb0;
  color: #fff;
}

.btn:not(.primary) {
  background: #edf2f7;
  color: #1a202c;
}

.btn:not(.primary):hover {
  background: #e2e8f0;
}

.error {
  color: #b00020;
  margin-top: 12px;
  font-weight: 500;
  font-size: 0.9rem;
}

</style>
