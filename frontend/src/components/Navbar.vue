<template>
  <nav class="navbar">
    <div class="nav-left">
        <a class="logo" @click="goToProjects">Jira Du Pauvre</a>
    </div>

    <div class="nav-right">

      <button v-if="auth.isAuthenticated" class="projects-btn" @click="goToProjects">Mes projets</button>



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
/* Navbar principale */
.navbar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 20px 24px;
  background-color: rgba(0,0,0,0.5); /* bleu foncé élégant */
  box-shadow: 0 4px 12px rgba(0,0,0,0.1);
}

/* Flex containers */
.nav-left, .nav-right {
  display: flex;
  gap: 30px;
  align-items: center;
}

.logo {
  font-size: 1.5rem;
  margin-left: 50px;
  font-weight: 700;
  color: rgba(255, 255, 255, 0.9); /* Couleur du logo */
}
.logo:hover {
  cursor: pointer;
}

/* Bouton Mes projets */
.projects-btn {
  background: linear-gradient(90deg, #3182ce, #63b3ed);
  color: #fff;
  border: none;
  padding: 8px 16px;
  border-radius: 12px;
  cursor: pointer;
  font-weight: 600;
  transition: all 0.3s ease;
}
.projects-btn:hover {
  transform: translateY(-1px);
  box-shadow: 0 8px 20px rgba(49,130,206,0.3);
}

/* Bouton Déconnexion */
.logout-btn {
  background: linear-gradient(90deg, #d64545, #e74c3c);
  color: #fff;
  border: none;
  padding: 8px 16px;
  border-radius: 12px;
  cursor: pointer;
  font-weight: 600;
  transition: all 0.3s ease;
}
.logout-btn:hover {
  transform: translateY(-1px);
  box-shadow: 0 6px 18px rgba(220,50,50,0.4);
}

/* Lien Se connecter */
.login-link {
  color: #333;
  text-decoration: none;
  font-weight: 600;
  border: 1px solid rgba(255,255,255,0.5);
  padding: 6px 12px;
  border-radius: 12px;
  transition: all 0.3s ease;
}
.login-link:hover {
  background: rgba(255,255,255,0.2);
}

/* Infos utilisateur */
.user-info {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-right: 8px;
}

.avatar {
  width: 36px;
  height: 36px;
  border-radius: 50%;
  background: #2b6cb0;
  color: #fff;
  display: flex;
  align-items: center;
  justify-content: center;
  font-weight: 700;
  font-size: 0.9rem;
  box-shadow: 0 2px 6px rgba(0,0,0,0.2);
}

.user-meta {
  display: flex;
  flex-direction: column;
  font-size: 12px;
  color: #333;
}

.user-name {
  font-weight: 600;
  color: rgba(255, 255, 255, 0.9);
}

.user-email {
color: rgba(255, 255, 255, 0.9);
}
</style>
