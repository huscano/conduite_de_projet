<template>
  <div v-if="isOpen" class="modal-overlay" @click.self="closeModal">
    <div class="modal-content">
      <div class="modal-header">
        <h2>Modifier Tâche {{ task.taskId }}</h2>
        <button class="close-btn" @click="closeModal">✕</button>
      </div>

      <div class="modal-body">
        <div class="form-group">
          <label>Titre</label>
          <input v-model="editTitle" type="text" />
        </div>

        <div class="form-group">
          <label>Description</label>
          <textarea v-model="editDescription" rows="4"></textarea>
        </div>

        <div class="form-actions">
          <button class="btn primary" @click="saveChanges" :disabled="saving">
            {{ saving ? 'Enregistrement...' : 'Enregistrer' }}
          </button>
          <button class="btn cancel" @click="closeModal">Annuler</button>
        </div>

        <div v-if="error" class="error-msg">{{ error }}</div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, watch } from 'vue';
import axios from 'axios';

const props = defineProps({
  task: {
    type: Object,
    required: true
  },
  projectId: {
    type: String,
    required: true
  },
  isOpen: {
    type: Boolean,
    default: false
  }
});

const emit = defineEmits(['close', 'updated']);

const editTitle = ref('');
const editDescription = ref('');
const saving = ref(false);
const error = ref('');

watch(() => props.isOpen, (newVal) => {
  if (newVal && props.task) {
    editTitle.value = props.task.title || '';
    editDescription.value = props.task.description || '';
    error.value = '';
  }
});

const closeModal = () => {
  emit('close');
};

const saveChanges = async () => {
  if (!editTitle.value.trim()) {
    error.value = 'Le titre est requis';
    return;
  }

  saving.value = true;
  error.value = '';

  try {
    const token = localStorage.getItem('token');
    if (token) axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;

    const res = await axios.patch(
      `/api/projects/${props.projectId}/tasks/${props.task.taskId}`,
      {
        title: editTitle.value.trim(),
        description: editDescription.value || ''
      }
    );

    emit('updated', res.data);
    closeModal();
  } catch (err) {
    error.value = err.response?.data?.error || 'Erreur lors de la modification';
    console.error('Erreur edit task:', err);
  } finally {
    saving.value = false;
  }
};
</script>

<style scoped>
.modal-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
}

.modal-content {
  background: white;
  border-radius: 8px;
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.2);
  max-width: 500px;
  width: 90%;
}

.modal-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 16px;
  border-bottom: 1px solid #eee;
}

.modal-header h2 {
  margin: 0;
  font-size: 1.3em;
}

.close-btn {
  background: none;
  border: none;
  font-size: 24px;
  cursor: pointer;
  color: #666;
}

.close-btn:hover { color: #000; }

.modal-body {
  padding: 16px;
}

.form-group {
  margin-bottom: 12px;
}

.form-group label {
  display: block;
  margin-bottom: 4px;
  font-weight: 600;
  color: #333;
}

.form-group input,
.form-group textarea {
  width: 100%;
  padding: 8px;
  border: 1px solid #ccc;
  border-radius: 4px;
  font-family: inherit;
}

.form-group textarea {
  resize: vertical;
}

.form-actions {
  display: flex;
  gap: 8px;
  margin-top: 16px;
}

.btn {
  padding: 8px 16px;
  border: none;
  border-radius: 4px;
  cursor: pointer;
  font-weight: 600;
}

.btn.primary {
  background: #2b6cb0;
  color: white;
}

.btn.primary:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.btn.cancel {
  background: #eee;
  color: #333;
}

.error-msg {
  color: #b00020;
  margin-top: 12px;
  font-size: 0.9em;
}
</style>
