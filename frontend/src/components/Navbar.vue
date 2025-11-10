<template>
  <nav class="navbar">
    <button class="logout-btn" @click="logoutUser">
      Déconnexion
    </button>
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
</script>

<style scoped>
.navbar {
  display: flex;
  justify-content: flex-end;
  padding: 12px 20px;
  background: #f5f5f5;
  border-bottom: 1px solid #e5e5e5;
}

.logout-btn {
  background: #d64545;
  color: #fff;
  border: none;
  padding: 8px 14px;
  border-radius: 6px;
  cursor: pointer;
  font-weight: 600;
}

.logout-btn:hover {
  background: #c03939;
}
</style>
