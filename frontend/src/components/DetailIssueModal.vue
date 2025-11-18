<template>
  <div class="modal-backdrop" @click.self="onCancel">
    <div class="modal">
      <div class="modal-header">
        <h3>Détails de la User Story #{{ issue.issueId }}</h3>
        <button class="close-btn" @click="onCancel">×</button>
      </div>

      <div class="modal-content">
        <div class="detail-group">
          <label>Titre</label>
          <p class="detail-value">{{ issue.title }}</p>
        </div>

        <div class="detail-group">
          <label>Description</label>
          <p class="detail-value">{{ issue.description || 'Pas de description' }}</p>
        </div>

        <div class="detail-row">
          <div class="detail-group">
            <label>Priorité</label>
            <p class="detail-value">
              <span :class="['priority-badge', 'priority-' + (issue.priority || 'Medium').toLowerCase()]">
                {{ issue.priority || 'Medium' }}
              </span>
            </p>
          </div>

          <div class="detail-group">
            <label>Statut</label>
            <p class="detail-value">
              <span :class="['status-badge', 'status-' + (issue.status || 'Open').toLowerCase().replace(' ', '-')]">
                {{ issue.status || 'Open' }}
              </span>
            </p>
          </div>
        </div>

        <div class="detail-row">
          <div class="detail-group">
            <label>Créateur</label>
            <p class="detail-value">{{ getAuthorLabel(issue) }}</p>
          </div>

          <div class="detail-group">
            <label>Date de création</label>
            <p class="detail-value">{{ formatDate(issue.createdAt) }}</p>
          </div>
        </div>
      </div>

      <div class="modal-footer">
        <button class="btn" @click="onCancel">Fermer</button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { defineProps, defineEmits } from 'vue';

const props = defineProps({
  issue: { type: Object, required: true }
});

const emits = defineEmits(['close']);

const getAuthorLabel = (iss) => {
  const cb = iss.createdBy;
  if (!cb) return '-';
  if (typeof cb === 'string') return cb;
  // if populated
  return cb.email || cb.nom || cb.firstName || cb._id || '-';
};

const formatDate = (d) => {
  try { return new Date(d).toLocaleString(); } catch { return d; }
};

const onCancel = () => emits('close');
</script>

<style scoped>
.modal-backdrop { position:fixed; left:0; top:0; right:0; bottom:0; background:rgba(0,0,0,0.35); display:flex; align-items:center; justify-content:center; z-index:50 }
.modal { background:#fff; border-radius:8px; width:600px; max-width:92%; box-shadow:0 6px 24px rgba(0,0,0,0.2); display:flex; flex-direction:column; max-height:85vh; overflow-y:auto }

.modal-header { display:flex; justify-content:space-between; align-items:center; padding:18px; border-bottom:1px solid #eee; position:sticky; top:0; background:#fff }
.modal-header h3 { margin:0; color:#333 }
.close-btn { background:none; border:none; font-size:28px; color:#999; cursor:pointer; padding:0; width:28px; height:28px; display:flex; align-items:center; justify-content:center }
.close-btn:hover { color:#333 }

.modal-content { padding:18px; flex:1 }

.detail-group { margin-bottom:16px }
.detail-row { display:grid; grid-template-columns:1fr 1fr; gap:16px; margin-bottom:16px }
.detail-group label { display:block; font-weight:600; color:#666; font-size:0.9em; margin-bottom:6px; text-transform:uppercase }
.detail-value { margin:0; color:#333; font-size:0.95em; word-wrap:break-word }

.priority-badge, .status-badge { display:inline-block; padding:4px 10px; border-radius:4px; font-size:0.85em; font-weight:600 }

.priority-low { background:#e3f2fd; color:#1976d2 }
.priority-medium { background:#fff3e0; color:#f57c00 }
.priority-high { background:#ffebee; color:#d32f2f }

.status-open { background:#e8f5e9; color:#388e3c }
.status-in-progress { background:#fff3e0; color:#f57c00 }
.status-done { background:#e3f2fd; color:#1976d2 }

.modal-footer { padding:18px; border-top:1px solid #eee; display:flex; justify-content:flex-end }
.btn { background:#2b6cb0; color:#fff; padding:8px 12px; border-radius:6px; border:none; cursor:pointer }
.btn:hover { background:#225ea8 }
</style>
