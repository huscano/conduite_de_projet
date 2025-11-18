<template>
  <nav class="navbar">
    <div class="nav-left">
      <button v-if="auth.isAuthenticated" class="projects-btn" @click="goToProjects">Mes projets</button>
    </div>

    <div class="nav-right">
      <div v-if="auth.isAuthenticated" class="user-info">
        <div class="avatar">{{ initials }}</div>
        <div class="user-meta">
          <div class="user-name">{{ auth.user?.nom || auth.user?.firstName || auth.user?.email }}</div>
          <div class="user-email">{{ auth.user?.email }}</div>
        </div>
      </div>

      <button class="logout-btn" v-if="auth.isAuthenticated" @click="logoutUser">Déconnexion</button>
      <router-link v-else class="login-link" to="/login">Se connecter</router-link>
    </div>
  </nav>
</template>

<script setup>
import { computed } from 'vue';
import { useRouter } from 'vue-router';
import { useAuthStore } from '../stores/useAuthStore';

const router = useRouter();
const auth = useAuthStore();

const logoutUser = () => {
  auth.logout();
  router.push('/login');
};

const goToProjects = () => {
  router.push('/projects');
};

const initials = computed(() => {
  const u = auth.user;
  if (!u) return '';
  const name = u.nom || u.firstName || u.email || '';
  const parts = String(name).split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '';
  if (parts.length === 1) return parts[0].slice(0,2).toUpperCase();
  return (parts[0][0] + parts[parts.length-1][0]).toUpperCase();
});
</script>

<style scoped>
/* User info */
.user-info { display:flex; align-items:center; gap:8px; margin-right:8px }
.avatar { width:36px; height:36px; border-radius:50%; background:#2b6cb0; color:#fff; display:flex; align-items:center; justify-content:center; font-weight:700 }
.user-meta { display:flex; flex-direction:column; font-size:12px; color:#333 }
.user-name { font-weight:600 }
.user-email { color:#666 }

.navbar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 12px 20px;
  background: #f5f5f5;
  border-bottom: 1px solid #e5e5e5;
}

.nav-left, .nav-right { display: flex; gap: 8px; align-items: center }

.projects-btn {
  background: #2b6cb0;
  color: #fff;
  border: none;
  padding: 8px 12px;
  border-radius: 6px;
  cursor: pointer;
  font-weight: 600;
}
.projects-btn:hover { background:#225ea8 }

.logout-btn {
  background: #d64545;
  color: #fff;
  border: none;
  padding: 8px 14px;
  border-radius: 6px;
  cursor: pointer;
  font-weight: 600;
}

.logout-btn:hover { background: #c03939; }

.login-link { color:#2b6cb0; text-decoration:none; font-weight:600 }
</style>
<template>
  <nav class="navbar">
    <div class="nav-left">
      <button v-if="auth.isAuthenticated" class="projects-btn" @click="goToProjects">Mes projets</button>
    </div>

    <div class="nav-right">
      <div v-if="auth.isAuthenticated" class="user-info">
        <div class="avatar">{{ initials }}</div>
        <div class="user-meta">
          <div class="user-name">{{ auth.user?.nom || auth.user?.firstName || auth.user?.email }}</div>
          <div class="user-email">{{ auth.user?.email }}</div>
        </div>
      </div>

      <button class="logout-btn" v-if="auth.isAuthenticated" @click="logoutUser">Déconnexion</button>
      <router-link v-else class="login-link" to="/login">Se connecter</router-link>
    </div>
  </nav>
</template>
<script setup>
import { useRouter } from 'vue-router';
import { useAuthStore } from '../stores/useAuthStore';

const router = useRouter();
const auth = useAuthStore();

const logoutUser = () => {
  auth.logout();
  router.push('/login');
};

const goToProjects = () => {
  <template>
    <nav class="navbar">
      <div class="nav-left">
        <button v-if="auth.isAuthenticated" class="projects-btn" @click="goToProjects">Mes projets</button>
      </div>

      <div class="nav-right">
        <div v-if="auth.isAuthenticated" class="user-info">
          <div class="avatar">{{ initials }}</div>
          <div class="user-meta">
            <div class="user-name">{{ auth.user?.nom || auth.user?.firstName || auth.user?.email }}</div>
            <div class="user-email">{{ auth.user?.email }}</div>
          </div>
        </div>

        <button class="logout-btn" v-if="auth.isAuthenticated" @click="logoutUser">Déconnexion</button>
        <router-link v-else class="login-link" to="/login">Se connecter</router-link>
      </div>
    </nav>
  </template>
<template>
  <nav class="navbar">
    <div class="nav-left">
      <button v-if="auth.isAuthenticated" class="projects-btn" @click="goToProjects">Mes projets</button>
    </div>

    <div class="nav-right">
      <div v-if="auth.isAuthenticated" class="user-info">
        <div class="avatar">{{ initials }}</div>
        <div class="user-meta">
          <div class="user-name">{{ auth.user?.nom || auth.user?.firstName || auth.user?.email }}</div>
          <div class="user-email">{{ auth.user?.email }}</div>
        </div>
      </div>

      <button class="logout-btn" v-if="auth.isAuthenticated" @click="logoutUser">Déconnexion</button>
      <router-link v-else class="login-link" to="/login">Se connecter</router-link>
    </div>
  </nav>
</template>

<script setup>
import { computed } from 'vue';
import { useRouter } from 'vue-router';
import { useAuthStore } from '../stores/useAuthStore';

const router = useRouter();
const auth = useAuthStore();

const logoutUser = () => {
  auth.logout();
  router.push('/login');
};

const goToProjects = () => {
  router.push('/projects');
};

const initials = computed(() => {
  const u = auth.user;
  if (!u) return '';
  const name = u.nom || u.firstName || u.email || '';
  const parts = String(name).split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '';
  if (parts.length === 1) return parts[0].slice(0,2).toUpperCase();
  return (parts[0][0] + parts[parts.length-1][0]).toUpperCase();
});
</script>

<style scoped>
/* User info */
.user-info { display:flex; align-items:center; gap:8px; margin-right:8px }
.avatar { width:36px; height:36px; border-radius:50%; background:#2b6cb0; color:#fff; display:flex; align-items:center; justify-content:center; font-weight:700 }
.user-meta { display:flex; flex-direction:column; font-size:12px; color:#333 }
.user-name { font-weight:600 }
.user-email { color:#666 }

.navbar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 12px 20px;
  background: #f5f5f5;
  border-bottom: 1px solid #e5e5e5;
}

.nav-left, .nav-right { display: flex; gap: 8px; align-items: center }

.projects-btn {
  background: #2b6cb0;
  color: #fff;
  border: none;
  padding: 8px 12px;
  border-radius: 6px;
  cursor: pointer;
  font-weight: 600;
}
.projects-btn:hover { background:#225ea8 }

.logout-btn {
  background: #d64545;
  color: #fff;
  border: none;
  padding: 8px 14px;
  border-radius: 6px;
  cursor: pointer;
  font-weight: 600;
}

.logout-btn:hover { background: #c03939; }

.login-link { color:#2b6cb0; text-decoration:none; font-weight:600 }
</style>
