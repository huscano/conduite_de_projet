<template>
  <Navbar />
  <main>
    <router-view />
  </main>
</template>

<script setup>
import Navbar from './components/NavbarFixed.vue';
// Root App component
</script>

<style>
/* basic full height */
html, body, #app { height: 100%; margin: 0; }
main { padding-top: 8px }
</style>
