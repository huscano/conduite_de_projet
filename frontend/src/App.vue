<template>
  
  <main>
    <router-view />
  </main>
</template>

<script setup>
import Navbar from './components/Navbar.vue';
// Root App component
</script>

<style>
/* basic full height */
html { height: 100vh; margin: 0; background: linear-gradient(135deg, #203f94, #3b82f6);
 }
  body, #app{ height: 100%; margin: 0; font-family: 'Inter', sans-serif; }
 main { height: 100%;  }
</style>
