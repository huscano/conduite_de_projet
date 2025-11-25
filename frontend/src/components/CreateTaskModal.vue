<template>
  <div class="modal-backdrop" @click.self="onCancel">
    <div class="modal">
      <h3>Nouvelle Tâche</h3>
      <TaskForm :projectId="projectId" @created="onCreated" @cancel="onCancel" />
      <div v-if="error" class="error">{{ error }}</div>
    </div>
  </div>
</template>

<script setup>
import { defineProps, defineEmits, ref } from 'vue';
import TaskForm from './TaskForm.vue';

const props = defineProps({ projectId: { type: String, default: null } });
const emits = defineEmits(['created', 'cancel']);
const error = ref('');

const onCreated = (created) => emits('created', created);
const onCancel = () => emits('cancel');
</script>

<style scoped>
.modal-backdrop { position:fixed; left:0; top:0; right:0; bottom:0; background:rgba(0,0,0,0.35); display:flex; align-items:center; justify-content:center; z-index:50 }
.modal { background:#fff; padding:18px; border-radius:8px; width:520px; max-width:92%; box-shadow:0 6px 24px rgba(0,0,0,0.2) }
.error { color:#b00020; margin-top:8px }
</style>
