import { createRouter, createWebHistory } from 'vue-router';
import { useAuthStore } from '../stores/useAuthStore';

import Register from '../views/Register.vue';
import Login from '../views/Login.vue';
import MyProjects from '../views/MyProjects.vue';
import NewProject from '../views/NewProject.vue';
import ProjectOverview from '../views/ProjectOverview.vue';
import Issues from '../views/Issues.vue';
import Sprints from '../views/Sprints.vue';
import Tasks from '../views/Tasks.vue';
import Releases from '../views/Releases.vue';
import DocumentationPage from '../views/DocumentationPage.vue';
import ProjectDocumentation from '../views/ProjectDocumentation.vue';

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
  { path: '/projects/:id', name: 'ProjectOverview', component: ProjectOverview, props: true, meta: { requiresAuth: true } },
  { path: '/issues', name: 'Issues', component: Issues },
  { path: '/projects/:id/issues', name: 'ProjectIssues', component: Issues, props: true },
  { path: '/projects/:id/sprints', name: 'ProjectSprints', component: Sprints, props: true, meta: { requiresAuth: true } },
  { path: '/projects/:id/tasks', name: 'ProjectTasks', component: Tasks, props: true, meta: { requiresAuth: true } },
  { path: '/projects/:id/releases', name: 'ProjectReleases', component: Releases, props: true, meta: { requiresAuth: true } },
  { path: '/docs', name: 'Documentation', component: DocumentationPage, meta: { requiresAuth: true } },
  { path: '/projects/:id/docs', name: 'ProjectDocs', component: ProjectDocumentation, props: true, meta: { requiresAuth: true } }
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
