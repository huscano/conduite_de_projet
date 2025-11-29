<template>
  <Navbar />
  <main>
    <router-view />
  </main>
</template>

<script setup>
// Root App component
</script>

<style>
/* basic full height */
html {   min-height: 100%; margin: 0; background: linear-gradient(135deg, #203f94, #3b82f6);
 }
  body, #app{ min-height: 100%; margin: 0; font-family: 'Inter', sans-serif; }
 main { min-height: 100%; flex: 1; }
</style>
