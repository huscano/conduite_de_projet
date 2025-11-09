import { createRouter, createWebHistory } from 'vue-router';
import Register from '../views/Register.vue';
import Login from '../views/Login.vue';
import MyProjects from '../views/MyProjects.vue';
import NewProject from '../views/NewProject.vue';
import ProjectOverview from '../views/ProjectOverview.vue';

const routes = [
	{ path: '/register', name: 'Register', component: Register },
	{ path: '/login', name: 'Login', component: Login },
	{ path: '/', name: 'MyProjects', component: MyProjects },
	{ path: '/projects/new', name: 'NewProject', component: NewProject },
	{ path: '/projects/:id', name: 'ProjectOverview', component: ProjectOverview, props: true }
];

const router = createRouter({
	history: createWebHistory(),
	routes
});

export default router;
