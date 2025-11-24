<template>
  <Navbar />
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
html, body, #app { height: 100%; margin: 0; background: linear-gradient(135deg, #edf2f7, #cbd5e0); }
main { padding-top: 8px }
</style>
