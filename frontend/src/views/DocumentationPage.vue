<template>
  <Navbar />
  <div class="docs-page">
    <h1>Documentation Globale</h1>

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
            <h3>{{ doc.title }}</h3>
            <p class="doc-meta">Release: {{ doc.releaseVersion }} - Publié le: {{ formatDate(doc.createdAt) }}</p>
            <div class="doc-content" v-html="renderMarkdown(doc.content)"></div>
          </div>
        </div>
      </div>

      <div v-else-if="activeTab === 'admin'" class="section">
        <div v-if="adminDocs.length === 0" class="no-docs">
          Aucune documentation administrateur n'est disponible pour l'instant.
        </div>
        <div v-else class="docs-list">
          <div v-for="doc in adminDocs" :key="doc._id" class="doc-item">
            <h3>{{ doc.title }}</h3>
            <p class="doc-meta">Release: {{ doc.releaseVersion }} - Publié le: {{ formatDate(doc.createdAt) }}</p>
            <div class="doc-content" v-html="renderMarkdown(doc.content)"></div>
          </div>
        </div>
      </div>

      <div v-else-if="activeTab === 'dev'" class="section">
        <div v-if="devDocs.length === 0" class="no-docs">
          Aucune documentation développeur n'est disponible pour l'instant.
        </div>
        <div v-else class="docs-list">
          <div v-for="doc in devDocs" :key="doc._id" class="doc-item">
            <h3>{{ doc.title }}</h3>
            <p class="doc-meta">Release: {{ doc.releaseVersion }} - Publié le: {{ formatDate(doc.createdAt) }}</p>
            <div class="doc-content" v-html="renderMarkdown(doc.content)"></div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue';
import axios from 'axios';
import Navbar from '../components/Navbar.vue';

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
    
    // Fetch global documentation (from all projects user has access to)
    // For now, we'll fetch from a general endpoint
    // In practice, you might want documentation scoped by project
    userDocs.value = [];
    adminDocs.value = [];
    devDocs.value = [];
    
    // This is a placeholder - in production, you'd have a global docs endpoint
    // or fetch from each project the user has access to
  } catch (err) {
    console.warn('Unable to fetch documentation', err);
  } finally {
    loading.value = false;
  }
};

onMounted(async () => {
  try {
    const res = await axios.get('/api/docs/categories');
    categories.value = res.data;
  } catch (err) {
    console.warn('Unable to fetch doc categories, using defaults', err);
  }
  
  await fetchDocumentation();
});
</script>

<style scoped>
.docs-page { max-width:900px; margin:20px auto; padding:12px }
.tabs { display:flex; gap:8px; margin:16px 0; border-bottom:2px solid #eee }
.tab { background:none; border:none; padding:10px 16px; cursor:pointer; font-size:1em; color:#666 }
.tab.active { color:#2b6cb0; border-bottom:3px solid #2b6cb0; margin-bottom:-2px }
.docs-content { padding:16px 0 }

.section { margin-bottom:24px }
.no-docs { text-align:center; padding:40px 20px; color:#999; font-style:italic }

.docs-list { display:flex; flex-direction:column; gap:24px }
.doc-item { 
  border:1px solid #ddd; border-radius:8px; padding:20px; 
  background:#fafafa; box-shadow:0 2px 4px rgba(0,0,0,0.05)
}
.doc-item h3 { margin:0 0 8px 0; color:#333; font-size:18px }
.doc-meta { margin:8px 0 16px 0; font-size:13px; color:#999 }

.doc-content { color:#333; line-height:1.8 }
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
</style>

