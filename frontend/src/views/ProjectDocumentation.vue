<template>
  <div class="project-docs-page">
    <div class="header">
      <div class="header-left">
        <h1>Documentation du Projet</h1>
        <router-link v-if="projectId" :to="`/projects/${projectId}`" class="btn-link small">← Retour au projet</router-link>
      </div>
    </div>

    <div class="tabs">
      <button
        v-for="cat in categories"
        :key="cat.id"
        class="tab"
        :class="{ active: activeTab === cat.id }"
        @click="activeTab = cat.id"
      >
        {{ cat.label }}
      </button>
    </div>

    <div class="docs-content">
      <div v-if="loading" class="loader">Chargement...</div>
      
      <div v-else-if="activeTab === 'user'" class="section">
        <div v-if="userDocs.length === 0" class="no-docs">
          Aucune documentation utilisateur n'est disponible pour l'instant.
        </div>
        <div v-else class="docs-list">
          <div v-for="doc in userDocs" :key="doc._id" class="doc-item">
            <div class="doc-header-row">
              <div>
                <h3>{{ doc.title }}</h3>
                <p class="doc-meta">Release: {{ doc.releaseVersion }} - Publié le: {{ formatDate(doc.createdAt) }}</p>
              </div>

              <div class="doc-actions">
                <button class="small-btn" @click="toggleExpand(doc._id)">{{ expanded[doc._id] ? 'Voir moins' : 'Voir plus' }}</button>
                <button class="small-btn download-btn" @click="downloadDoc(doc)">Télécharger</button>
                <button v-if="canManageDocs" class="small-btn edit-btn" @click="startEdit(doc)">Modifier</button>
                <button v-if="canManageDocs" class="small-btn delete-btn" @click="deleteDoc(doc)">Supprimer</button>
              </div>
            </div>

            <div v-if="editing[doc._id]" class="doc-edit">
              <input v-model="editTitle[doc._id]" class="edit-title" />
              <textarea v-model="editContent[doc._id]" rows="8"></textarea>
              <div class="edit-actions">
                <button class="btn success" @click="saveEdit(doc)">Enregistrer</button>
                <button class="btn cancel" @click="cancelEdit(doc)">Annuler</button>
              </div>
            </div>

            <div v-else-if="expanded[doc._id]" class="doc-content" v-html="renderMarkdown(doc.content)"></div>
          </div>
        </div>
      </div>

      <div v-else-if="activeTab === 'admin'" class="section">
        <div v-if="adminDocs.length === 0" class="no-docs">
          Aucune documentation administrateur n'est disponible pour l'instant.
        </div>
        <div v-else class="docs-list">
          <div v-for="doc in adminDocs" :key="doc._id" class="doc-item">
            <div class="doc-header-row">
              <div>
                <h3>{{ doc.title }}</h3>
                <p class="doc-meta">Release: {{ doc.releaseVersion }} - Publié le: {{ formatDate(doc.createdAt) }}</p>
              </div>

              <div class="doc-actions">
                <button class="small-btn" @click="toggleExpand(doc._id)">{{ expanded[doc._id] ? 'Voir moins' : 'Voir plus' }}</button>
                <button class="small-btn download-btn" @click="downloadDoc(doc)">Télécharger</button>
                <button v-if="canManageDocs" class="small-btn edit-btn" @click="startEdit(doc)">Modifier</button>
                <button v-if="canManageDocs" class="small-btn delete-btn" @click="deleteDoc(doc)">Supprimer</button>
              </div>
            </div>

            <div v-if="editing[doc._id]" class="doc-edit">
              <input v-model="editTitle[doc._id]" class="edit-title" />
              <textarea v-model="editContent[doc._id]" rows="8"></textarea>
              <div class="edit-actions">
                <button class="btn success" @click="saveEdit(doc)">Enregistrer</button>
                <button class="btn cancel" @click="cancelEdit(doc)">Annuler</button>
              </div>
            </div>

            <div v-else-if="expanded[doc._id]" class="doc-content" v-html="renderMarkdown(doc.content)"></div>
          </div>
        </div>
      </div>

      <div v-else-if="activeTab === 'dev'" class="section">
        <div v-if="devDocs.length === 0" class="no-docs">
          Aucune documentation développeur n'est disponible pour l'instant.
        </div>
        <div v-else class="docs-list">
          <div v-for="doc in devDocs" :key="doc._id" class="doc-item">
            <div class="doc-header-row">
              <div>
                <h3>{{ doc.title }}</h3>
                <p class="doc-meta">Release: {{ doc.releaseVersion }} - Publié le: {{ formatDate(doc.createdAt) }}</p>
              </div>

              <div class="doc-actions">
                <button class="small-btn" @click="toggleExpand(doc._id)">{{ expanded[doc._id] ? 'Voir moins' : 'Voir plus' }}</button>
                <button class="small-btn download-btn" @click="downloadDoc(doc)">Télécharger</button>
                <button v-if="canManageDocs" class="small-btn edit-btn" @click="startEdit(doc)">Modifier</button>
                <button v-if="canManageDocs" class="small-btn delete-btn" @click="deleteDoc(doc)">Supprimer</button>
              </div>
            </div>

            <div v-if="editing[doc._id]" class="doc-edit">
              <input v-model="editTitle[doc._id]" class="edit-title" />
              <textarea v-model="editContent[doc._id]" rows="8"></textarea>
              <div class="edit-actions">
                <button class="btn success" @click="saveEdit(doc)">Enregistrer</button>
                <button class="btn cancel" @click="cancelEdit(doc)">Annuler</button>
              </div>
            </div>

            <div v-else-if="expanded[doc._id]" class="doc-content" v-html="renderMarkdown(doc.content)"></div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue';
import axios from 'axios';
import { useRoute } from 'vue-router';

const route = useRoute();
const projectId = route.params.id;

const activeTab = ref('user');
const categories = ref([
  { id: 'user', name: 'User', label: 'Utilisateur' },
  { id: 'admin', name: 'Admin', label: 'Administrateur' },
  { id: 'dev', name: 'Dev', label: 'Développeur' }
]);
const loading = ref(false);
const userDocs = ref([]);
const adminDocs = ref([]);
const devDocs = ref([]);

// Simple markdown rendering (basic support)
const renderMarkdown = (content) => {
  if (!content) return '';
  let html = content;
  
  // Escape HTML
  html = html.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  
  // Headings
  html = html.replace(/^### (.*?)$/gm, '<h3>$1</h3>');
  html = html.replace(/^## (.*?)$/gm, '<h2>$1</h2>');
  html = html.replace(/^# (.*?)$/gm, '<h1>$1</h1>');
  
  // Bold
  html = html.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
  html = html.replace(/__(.*?)__/g, '<strong>$1</strong>');
  
  // Italic
  html = html.replace(/\*(.*?)\*/g, '<em>$1</em>');
  html = html.replace(/_(.*?)_/g, '<em>$1</em>');
  
  // Lists
  html = html.replace(/^\- (.*?)$/gm, '<li>$1</li>');
  html = html.replace(/(<li>.*?<\/li>)/s, '<ul>$1</ul>');
  
  // Code blocks
  html = html.replace(/```(.*?)```/gs, '<pre><code>$1</code></pre>');
  html = html.replace(/`(.*?)`/g, '<code>$1</code>');
  
  // Line breaks
  html = html.replace(/\n\n/g, '</p><p>');
  html = '<p>' + html + '</p>';
  html = html.replace(/<\/p><p>/g, '</p><p>');
  
  return html;
};

const formatDate = (date) => {
  if (!date) return '';
  return new Date(date).toLocaleDateString('fr-FR');
};

const fetchDocumentation = async () => {
  loading.value = true;
  try {
    const token = localStorage.getItem('token');
    if (token) axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
    
    const response = await axios.get(`/api/projects/${projectId}/documentation`);
    
    userDocs.value = response.data.filter(doc => doc.category === 'user');
    adminDocs.value = response.data.filter(doc => doc.category === 'admin');
    devDocs.value = response.data.filter(doc => doc.category === 'dev');
  } catch (err) {
    console.warn('Unable to fetch documentation', err);
  } finally {
    loading.value = false;
  }
};

// fetch project to determine permissions
const project = ref(null);
const canManageDocs = ref(false);
const expanded = ref({});
const editing = ref({});
const editContent = ref({});
const editTitle = ref({});

const fetchProject = async () => {
  try {
    if (!projectId) return;
    const token = localStorage.getItem('token');
    if (token) axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
    const res = await axios.get(`/api/projects/${projectId}`);
    project.value = res.data;

    const authUser = JSON.parse(localStorage.getItem('user') || 'null');
    if (authUser && res.data.membres) {
      const me = res.data.membres.find(m => m.user && m.user._id === authUser._id);
      if (me && (me.job === 'Manager' || res.data.adminId._id === authUser._id)) {
        canManageDocs.value = true;
      }
    }
  } catch (err) {
    console.warn('Unable to fetch project', err);
  }
};

const toggleExpand = (id) => {
  expanded.value = { ...expanded.value, [id]: !expanded.value[id] };
};

const downloadDoc = (doc) => {
  const filename = `${(doc.title || 'documentation').replace(/[^a-z0-9-_\.]/gi, '_')}.md`;
  const element = document.createElement('a');
  element.setAttribute('href', 'data:text/markdown;charset=utf-8,' + encodeURIComponent(doc.content || ''));
  element.setAttribute('download', filename);
  element.style.display = 'none';
  document.body.appendChild(element);
  element.click();
  document.body.removeChild(element);
};

const startEdit = (doc) => {
  editing.value = { ...editing.value, [doc._id]: true };
  editContent.value = { ...editContent.value, [doc._id]: doc.content };
  editTitle.value = { ...editTitle.value, [doc._id]: doc.title };
};

const cancelEdit = (doc) => {
  editing.value = { ...editing.value, [doc._id]: false };
};

const saveEdit = async (doc) => {
  try {
    const token = localStorage.getItem('token');
    if (token) axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
    const payload = {
      title: editTitle.value[doc._id],
      content: editContent.value[doc._id]
    };
    await axios.put(`/api/projects/${projectId}/documentation/${doc._id}`, payload);
    editing.value = { ...editing.value, [doc._id]: false };
    await fetchDocumentation();
  } catch (err) {
    console.error('Erreur sauvegarde doc', err);
    alert(err.response?.data?.error || 'Erreur sauvegarde');
  }
};

const deleteDoc = async (doc) => {
  if (!confirm('Supprimer cette documentation ?')) return;
  try {
    const token = localStorage.getItem('token');
    if (token) axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
    await axios.delete(`/api/projects/${projectId}/documentation/${doc._id}`);
    await fetchDocumentation();
  } catch (err) {
    console.error('Erreur suppression doc', err);
    alert(err.response?.data?.error || 'Erreur suppression');
  }
};

onMounted(async () => {
  await fetchProject();
  await fetchDocumentation();
});
</script>

<style scoped>
.project-docs-page { max-width:900px; margin:20px auto; padding:12px }

.header { display:flex; justify-content:space-between; align-items:center; margin-bottom:20px }
.header-left { display:flex; flex-direction:column; gap:6px;color:#fff }
.header-left h1 { margin:0 }
.btn-link.small { display:inline-block; padding:6px 10px; background:#eef6ff; color:#1a202c; border-radius:6px; text-decoration:none; border:1px solid #dbeafe }

.tabs { display:flex; gap:8px; margin:16px 0; border-bottom:2px solid #eee }
.tab { background:none; border:none; padding:10px 16px; cursor:pointer; font-size:1em; color:#ffffff }
.tab.active { color:#f78503; border-bottom:3px solid #2b6cb0; margin-bottom:-2px }

.docs-content { padding:16px 0 }
.section { margin-bottom:24px }
.no-docs { text-align:center; padding:40px 20px; color:#999; font-style:italic }

.docs-list { display:flex; flex-direction:column; gap:24px }
.doc-item { 
  border:1px solid #ddd; border-radius:8px; padding:20px; 
  background:#fafafa; box-shadow:0 2px 4px rgba(0,0,0,0.05)
}
.doc-header-row { display:flex; justify-content:space-between; align-items:flex-start }
.doc-item h3 { margin:0 0 8px 0; color:#333; font-size:18px }
.doc-meta { margin:8px 0 16px 0; font-size:13px; color:#999 }

.doc-actions { display:flex; gap:8px; align-items:center }
.small-btn { padding:6px 8px; border-radius:4px; border:none; cursor:pointer; font-size:0.85em }
.edit-btn { background:#4caf50; color:#fff }
.delete-btn { background:#f44336; color:#fff }
.download-btn { background:#2196f3; color:#fff }

.doc-content { color:#333; line-height:1.8; margin-top:12px }
.doc-edit { margin-top:12px; display:flex; flex-direction:column; gap:8px }
.edit-title { padding:8px; border:1px solid #ddd; border-radius:4px }
.edit-actions { display:flex; gap:8px; justify-content:flex-end }

.doc-content h1 { margin:20px 0 10px 0; font-size:24px; color:#2b6cb0; border-bottom:2px solid #2b6cb0; padding-bottom:8px }
.doc-content h2 { margin:16px 0 8px 0; font-size:20px; color:#444 }
.doc-content h3 { margin:12px 0 6px 0; font-size:16px; color:#555 }
.doc-content p { margin:8px 0 }
.doc-content strong { font-weight:600; color:#222 }
.doc-content em { font-style:italic; color:#666 }
.doc-content ul { margin:12px 0; padding-left:24px }
.doc-content li { margin:6px 0 }
.doc-content code { 
  background:#f5f5f5; padding:2px 6px; border-radius:3px; 
  font-family:'Monaco','Courier New',monospace; font-size:13px; color:#d32f2f
}
.doc-content pre { 
  background:#2d2d2d; color:#f8f8f2; padding:12px; border-radius:4px; 
  overflow-x:auto; margin:12px 0; font-size:12px; line-height:1.4
}
.doc-content pre code { background:none; padding:0; color:#f8f8f2 }

.loader { text-align:center; padding:40px; color:#2b6cb0 }
.btn { background:#2b6cb0; color:#fff; padding:8px 12px; border-radius:6px; border:none; cursor:pointer }
.btn.success { background:#28a745 }
.btn.cancel { background:#6c757d }
</style>
