import { createRouter, createWebHistory } from 'vue-router';
import { useAuthStore } from '../stores/useAuthStore';

import Register from '../views/Register.vue';
import Login from '../views/Login.vue';
import MyProjects from '../views/MyProjects.vue';
import NewProject from '../views/NewProject.vue';
import ProjectOverview from '../views/ProjectOverview.vue';

const routes = [
  { path: '/register', name: 'Register', component: Register },
  { path: '/login', name: 'Login', component: Login },

	{ 
	path: '/', 
	redirect: () => {
		const auth = useAuthStore();
		return auth.isAuthenticated ? '/projects' : '/login';
	} 
	},

  { path: '/projects', name: 'MyProjects', component: MyProjects, meta: { requiresAuth: true } },
  { path: '/projects/new', name: 'NewProject', component: NewProject, meta: { requiresAuth: true } },
  { path: '/projects/:id', name: 'ProjectOverview', component: ProjectOverview, props: true, meta: { requiresAuth: true } }
];

const router = createRouter({
  history: createWebHistory(),
  routes
});

router.beforeEach((to, from, next) => {
  const auth = useAuthStore();

  if (to.meta.requiresAuth && !auth.isAuthenticated) {
    return next('/login');
  }

  next();
});


export default router;
