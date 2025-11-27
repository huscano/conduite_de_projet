import express from "express";
import Project from "../models/Project.js";
import User from "../models/User.js";
import UserStory from "../models/UserStory.js";
import Sprint from "../models/Sprint.js";
import Task from '../models/Task.js'; // assurez-vous que le modèle existe
import authMiddleware from "../middleware/authMiddleware.js";
import auth from "../middleware/auth.js";


const router = express.Router();

// List projects for the authenticated user (admin or membre)
router.get("/", auth, async (req, res) => {
  try {
    const userId = req.user && req.user.id;
    if (!userId) return res.status(401).json({ error: 'Utilisateur non authentifié' });

    const projects = await Project.find({
      $or: [
        { adminId: userId },
        { 'membres.user': userId }
      ]
    })
      .populate('adminId', 'nom prenom email')
      .populate('membres.user', 'nom prenom email')
      .sort({ dateCreation: -1 });

    res.json(projects);
  } catch (error) {
    console.error('Erreur list projects:', error);
    res.status(500).json({ error: 'Erreur serveur' });
  }
});


// Create project
router.post("/", auth, async (req, res) => {
  try {
    const { name, description } = req.body;
    if (!name || !description) return res.status(400).json({ error: "Nom et description sont obligatoires" });

    if(name.length > 100) {
      return res.status(400).json({ error: "Le nom du projet ne peut pas dépasser 100 caractères" });
    }

    if(typeof description !== 'string' || description.length > 500) {
      return res.status(400).json({ error: "La description doit être une chaîne de caractères de maximum 500 caractères" });
    }

    if(typeof name !== 'string') {
      return res.status(400).json({ error: "Le nom doit être une chaîne de caractères" });
    }

    const user = await User.findById(req.user.id);
    if (!user) return res.status(404).json({ error: 'Utilisateur non trouvé' });

    const newProject = new Project({
      nom: name,
      description,
      adminId: user._id,
      membres: [{ user: user._id, role: "Admin" }], // juste l'id
    });

    await newProject.save();

    // Populate admin et membres
    const projectPopulated = await Project.findById(newProject._id)
      .populate('adminId', 'nom prenom email')
      .populate('membres.user', 'nom prenom email');

    res.status(201).json(projectPopulated);
  } catch (error) {
    console.error('Erreur création projet:', error);
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

// Get project by id
router.get('/:id', async (req, res) => {
  try {
    const project = await Project.findById(req.params.id)
      .populate('adminId', 'nom email')
      .populate('membres.user', 'nom email');
    if (!project) return res.status(404).json({ error: 'Projet non trouvé' });
    res.json(project);
  } catch (error) {
    console.error('Erreur get project:', error);
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

// Update project (Product Owner only) - modify name and description
router.patch('/:id', auth, async (req, res) => {
  try {
    const { name, description } = req.body;

    const project = await Project.findById(req.params.id);
    if (!project) return res.status(404).json({ error: 'Projet non trouvé' });

    // Make sure the user is allowed to edit: Product Owner of the project OR project admin
    const requesterMember = (project.membres || []).find(m => m.user.toString() === req.user.id.toString());
    const requesterIsAdmin = isAdmin(project, req.user.id);
    const requesterIsPO = requesterMember && requesterMember.job === 'Product Owner';
    if (!requesterIsAdmin && !requesterIsPO) {
      return res.status(403).json({ error: 'Accès refusé: Product Owner ou Admin requis' });
    }

    // Validate and update
    if (name !== undefined) {
      if (typeof name !== 'string' || !name.trim()) return res.status(400).json({ error: 'Le nom est requis' });
      if (name.length > 100) return res.status(400).json({ error: "Le nom du projet ne peut pas dépasser 100 caractères" });
      project.nom = name.trim();
    }

    if (description !== undefined) {
      if (typeof description !== 'string' || description.length > 500) return res.status(400).json({ error: "La description doit être une chaîne de caractères de maximum 500 caractères" });
      project.description = description;
    }

    await project.save();

    const populated = await Project.findById(project._id)
      .populate('adminId', 'nom email')
      .populate('membres.user', 'nom email');
    res.json(populated);
  } catch (error) {
    console.error('Erreur update project:', error);
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

// helper permissions
function isAdmin(project, userId) {
  return project.adminId.toString() === userId.toString();
}
function isModerator(project, userId) {
  return (project.membres || []).some(m =>
    m.user.toString() === userId.toString() && m.role === 'Modérateur'
  );
}

// Add a member (admin only)
router.post('/:id/add-member', auth, async (req, res) => {
  try {
    const { email, role } = req.body;
    if (!email) return res.status(400).json({ error: "Email du membre requis" });

    const project = await Project.findById(req.params.id);
    if (!project) return res.status(404).json({ error: 'Projet non trouvé' });

    const requesterIsAdmin = isAdmin(project, req.user.id);
    const requesterIsModerator = isModerator(project, req.user.id);
    if (!requesterIsAdmin && !requesterIsModerator) {
      return res.status(403).json({ error: 'Accès refusé: admin ou modérateur requis' });
    }

    const userToAdd = await User.findOne({ email });
    if (!userToAdd) return res.status(404).json({ error: "Utilisateur à ajouter introuvable" });
    if (userToAdd._id.toString() === project.adminId.toString()) {
      return res.status(400).json({ error: "L'admin est déjà dans le projet" });
    }

    const already = (project.membres || []).some(m => m.user.toString() === userToAdd._id.toString());
    if (already) return res.status(409).json({ error: "Déjà membre" });

    const allowedRoles = ['Modérateur', 'Collaborateur'];
    let finalRole = 'Collaborateur';
    if (requesterIsAdmin && allowedRoles.includes(role)) {
      finalRole = role;
    }
    // Make sure the moderator can only assign a Collaborator
    project.membres.push({ user: userToAdd._id, role: finalRole });
    await project.save();

    const populated = await Project.findById(project._id)
      .populate('adminId', 'nom prenom email')
      .populate('membres.user', 'nom prenom email');

    res.status(200).json(populated);
  } catch (error) {
    console.error('Erreur add-member:', error);
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

// Change role of a member (Admin only)
router.patch('/:id/member-role', auth, async (req, res) => {
  try {
    const { memberId, role } = req.body;
    const allowed = ['Modérateur', 'Collaborateur'];
    if (!memberId || !role) return res.status(400).json({ error: 'memberId et role requis' });
    if (!allowed.includes(role)) return res.status(400).json({ error: 'Rôle invalide' });

    const project = await Project.findById(req.params.id);
    if (!project) return res.status(404).json({ error: 'Projet non trouvé' });

    if (!isAdmin(project, req.user.id)) {
      return res.status(403).json({ error: 'Accès refusé: admin requis' });
    }

    // Prevent changing the role of the admin
    if (memberId.toString() === project.adminId.toString()) {
      return res.status(400).json({ error: "Impossible de modifier le rôle de l'admin" });
    }

    const member = (project.membres || []).find(m => m.user.toString() === memberId.toString());
    if (!member) return res.status(404).json({ error: 'Membre introuvable' });

    member.role = role;
    await project.save();

    const populated = await Project.findById(project._id)
      .populate('adminId', 'nom prenom email')
      .populate('membres.user', 'nom prenom email');

    res.json(populated);
  } catch (e) {
    console.error('Erreur member-role:', e);
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

// Define their own job [Product Owner | Developper | Manager]
router.patch('/:id/set-job', auth, async (req, res) => {
  try {
    const { job } = req.body;
    const allowedJobs = ['Product Owner', 'Developper', 'Manager'];
    if (!job || !allowedJobs.includes(job)) {
      return res.status(400).json({ error: 'Job invalide. Valeurs: Product Owner | Developper | Manager' });
    }

    const project = await Project.findById(req.params.id);
    if (!project) return res.status(404).json({ error: 'Projet non trouvé' });

    // Make sure the user can only modify their own job
    const member = (project.membres || []).find(m => m.user.toString() === req.user.id.toString());
    if (!member) return res.status(403).json({ error: 'Accès refusé: non membre du projet' });

    member.job = job;
    await project.save();

    const populated = await Project.findById(project._id)
      .populate('adminId', 'nom prenom email')
      .populate('membres.user', 'nom prenom email');

    res.json(populated);
  } catch (error) {
    console.error('Erreur set-job:', error);
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

// Create a new User Story for a project (Product Owner only)
router.post('/:id/issues', auth, async (req, res) => {
  try {
    const { title, description = '', priority = 'Medium' } = req.body;
    if (!title) return res.status(400).json({ error: 'Title requis' });

    const project = await Project.findById(req.params.id);
    if (!project) return res.status(404).json({ error: 'Projet non trouvé' });

    // Make sure the user is the Product Owner of the project
    const requesterMember = (project.membres || []).find(m => m.user.toString() === req.user.id.toString());
    if (!requesterMember || requesterMember.job !== 'Product Owner') {
      return res.status(403).json({ error: 'Accès refusé: Product Owner requis' });
    }

    // Make sure there are no duplicate titles in the same project
    const duplicate = await UserStory.findOne({ projectId: project._id, title: title.trim() });
    if (duplicate) {
      return res.status(409).json({ error: 'Une User Story avec ce titre existe déjà pour ce projet.' });
    }

    // Generate an auto-incrementing issueId per project
    const last = await UserStory.find({ projectId: project._id }).sort({ issueId: -1 }).limit(1);
    const nextIssueId = (last.length && last[0].issueId) ? last[0].issueId + 1 : 1;

    const newUS = new UserStory({
      issueId: nextIssueId,
      title: title.trim(),
      description,
      priority,
      status: 'Open',
      projectId: project._id,
      createdBy: req.user.id
    });

    await newUS.save();
    // populate createdBy so frontend can display email/name
    const populated = await UserStory.findById(newUS._id).populate('createdBy', 'email firstName lastName');
    res.status(201).json(populated);
  } catch (error) {
    console.error('Erreur create user story:', error);
    if (error.code === 11000) {
      return res.status(409).json({ error: 'Conflit d\'ID issue, réessayez' });
    }
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

// GET all User Stories for a project (members only)
router.get('/:id/issues', auth, async (req, res) => {
  try {
    const project = await Project.findById(req.params.id);
    if (!project) return res.status(404).json({ error: 'Projet non trouvé' });

    const isMember = project.adminId.toString() === req.user.id.toString()
      || (project.membres || []).some(m => m.user.toString() === req.user.id.toString());

    if (!isMember) return res.status(403).json({ error: "Accès refusé: membre du projet requis" });

    const issues = await UserStory.find({ projectId: project._id }).sort({ issueId: 1 }).populate('createdBy', 'email firstName lastName');
    res.json(issues);
  } catch (error) {
    console.error('Erreur get user stories:', error);
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

// Create a new Sprint for a project (Product Owner only)
router.post('/:id/sprints', auth, async (req, res) => {
  try {
    const { name, description = '', userStories = [], status = 'Planned' } = req.body;
    if (!name) return res.status(400).json({ error: 'Le nom du sprint est requis' });

    const project = await Project.findById(req.params.id);
    if (!project) return res.status(404).json({ error: 'Projet non trouvé' });

    // Check Product Owner
    const requesterMember = (project.membres || []).find(m => m.user.toString() === req.user.id.toString());
    if (!requesterMember || requesterMember.job !== 'Product Owner') {
      return res.status(403).json({ error: 'Accès refusé: Product Owner requis' });
    }

    // Generate an auto-incrementing sprintId per project
    const last = await Sprint.find({ projectId: project._id }).sort({ sprintId: -1 }).limit(1);
    const nextSprintId = (last.length && last[0].sprintId) ? last[0].sprintId + 1 : 1;

    const newSprint = new Sprint({
      sprintId: nextSprintId,
      name: name.trim(),
      description,
      userStories: Array.isArray(userStories) ? userStories : [],
      projectId: project._id,
      status
    });

    await newSprint.save();

    res.status(201).json(newSprint);
  } catch (error) {
    console.error('Erreur create sprint:', error);
    if (error.code === 11000) return res.status(409).json({ error: 'Conflit d\'ID sprint, réessayez' });
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

// GET all Sprints for a project (members only)
router.get('/:id/sprints', auth, async (req, res) => {
  try {
    const project = await Project.findById(req.params.id);
    if (!project) return res.status(404).json({ error: 'Projet non trouvé' });

    const isMember = project.adminId.toString() === req.user.id.toString()
      || (project.membres || []).some(m => m.user.toString() === req.user.id.toString());

    if (!isMember) return res.status(403).json({ error: 'Accès refusé: membre du projet requis' });

    const sprints = await Sprint.find({ projectId: project._id }).sort({ sprintId: 1 });
    res.json(sprints);
  } catch (error) {
    console.error('Erreur get sprints:', error);
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

// Update a Sprint (Product Owner only)
router.patch('/:id/sprints/:sprintId', auth, async (req, res) => {
  try {
    const { name, description, status } = req.body;
    
    const project = await Project.findById(req.params.id);
    if (!project) return res.status(404).json({ error: 'Projet non trouvé' });

    // Make sure the user is the Product Owner of the project
    const requesterMember = (project.membres || []).find(m => m.user.toString() === req.user.id.toString());
    if (!requesterMember || requesterMember.job !== 'Product Owner') {
      return res.status(403).json({ error: 'Accès refusé: Product Owner requis' });
    }

    const sprintId = Number(req.params.sprintId);
    if (Number.isNaN(sprintId)) return res.status(400).json({ error: 'sprintId invalide' });

    // Find the Sprint
    const sprint = await Sprint.findOne({ projectId: project._id, sprintId });
    if (!sprint) return res.status(404).json({ error: 'Sprint introuvable' });

      // Update fields if provided
    if (name !== undefined) {
      const trimmedName = name.trim();
      if (!trimmedName) return res.status(400).json({ error: 'Le nom ne peut pas être vide' });
      sprint.name = trimmedName;
    }

    if (description !== undefined) {
      sprint.description = description;
    }

    if (status !== undefined) {
      const validStatuses = ['Planned', 'In Progress', 'Completed'];
      if (!validStatuses.includes(status)) {
        return res.status(400).json({ error: 'Statut invalide. Valeurs: Planned | In Progress | Completed' });
      }
      sprint.status = status;
    }

    // Allow updating associated userStories (issueIds array)
    if (req.body.userStories !== undefined) {
      const userStories = req.body.userStories;
      if (!Array.isArray(userStories)) {
        return res.status(400).json({ error: 'userStories doit être un tableau d\'IDs (issueId)' });
      }
      // Parse to numbers and filter invalid
      const parsed = userStories.map(us => Number(us)).filter(n => !Number.isNaN(n));
      // Ensure the provided issueIds belong to this project
      const existing = await UserStory.find({ projectId: project._id, issueId: { $in: parsed } }).select('issueId');
      const existingIds = existing.map(e => e.issueId);
      sprint.userStories = existingIds;
    }

    await sprint.save();
    res.json(sprint);
  } catch (error) {
    console.error('Erreur update sprint:', error);
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

// Delete a sprint (Product Owner only)
router.delete('/:id/sprints/:sprintId', auth, async (req, res) => {
  try {
    const project = await Project.findById(req.params.id);
    if (!project) return res.status(404).json({ error: 'Projet non trouvé' });

    const requesterMember = (project.membres || []).find(m => m.user.toString() === req.user.id.toString());
    if (!requesterMember || requesterMember.job !== 'Product Owner') {
      return res.status(403).json({ error: 'Accès refusé: Product Owner requis' });
    }

    const sprintIdNum = Number(req.params.sprintId);
    if (Number.isNaN(sprintIdNum)) return res.status(400).json({ error: 'sprintId invalide' });

    const deleted = await Sprint.findOneAndDelete({ projectId: project._id, sprintId: sprintIdNum });
    if (!deleted) return res.status(404).json({ error: 'Sprint introuvable' });

    res.json({ message: 'Sprint supprimé', deleted });
  } catch (error) {
    console.error('Erreur delete sprint:', error);
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

// Delete a member (admin only)
router.delete('/:id/remove-member/:userId', auth, async (req, res) => {
  try {
    const { id, userId } = req.params;
    const project = await Project.findById(id);
    if (!project) return res.status(404).json({ error: 'Projet non trouvé' });

    const requesterIsAdmin = isAdmin(project, req.user.id);
    const requesterIsModerator = isModerator(project, req.user.id);

    if (!requesterIsAdmin && !requesterIsModerator) {
      return res.status(403).json({ error: 'Accès refusé: admin ou modérateur requis' });
    }

    if (userId.toString() === project.adminId.toString()) {
      return res.status(400).json({ error: "Impossible de supprimer l'admin" });
    }

    const beforeLen = project.membres.length;
    project.membres = project.membres.filter(m => m.user.toString() !== userId.toString());
    if (beforeLen === project.membres.length) {
      return res.status(404).json({ error: 'Membre introuvable' });
    }

    await project.save();

    const populated = await Project.findById(project._id)
      .populate('adminId', 'nom prenom email')
      .populate('membres.user', 'nom prenom email');

    res.json(populated);
  } catch (error) {
    console.error('Erreur remove-member:', error);
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

// Update a User Story (Product Owner only)
router.patch('/:id/issues/:issueId', auth, async (req, res) => {
  try {
    const { title, description, priority, status } = req.body;
    
    const project = await Project.findById(req.params.id);
    if (!project) return res.status(404).json({ error: 'Projet non trouvé' });

    // Make sure the user is the Product Owner of the project
    const requesterMember = (project.membres || []).find(m => m.user.toString() === req.user.id.toString());
    if (!requesterMember || requesterMember.job !== 'Product Owner') {
      return res.status(403).json({ error: 'Accès refusé: Product Owner requis' });
    }

    const issueId = Number(req.params.issueId);
    if (Number.isNaN(issueId)) return res.status(400).json({ error: 'issueId invalide' });

    // Find the User Story
    const userStory = await UserStory.findOne({ projectId: project._id, issueId });
    if (!userStory) return res.status(404).json({ error: 'User Story introuvable' });

    // Update fields if provided
    if (title !== undefined) {
      const trimmedTitle = title.trim();
      if (!trimmedTitle) return res.status(400).json({ error: 'Le titre ne peut pas être vide' });
      
      // Check for duplicate titles (excluding current US)
      const duplicate = await UserStory.findOne({ 
        projectId: project._id, 
        title: trimmedTitle,
        _id: { $ne: userStory._id }
      });
      if (duplicate) {
        return res.status(409).json({ error: 'Une User Story avec ce titre existe déjà pour ce projet.' });
      }
      userStory.title = trimmedTitle;
    }

    if (description !== undefined) {
      userStory.description = description;
    }

    if (priority !== undefined) {
      const validPriorities = ['Low', 'Medium', 'High'];
      if (!validPriorities.includes(priority)) {
        return res.status(400).json({ error: 'Priorité invalide. Valeurs: Low | Medium | High' });
      }
      userStory.priority = priority;
    }

    if (status !== undefined) {
      const validStatuses = ['Open', 'In Progress', 'Done'];
      if (!validStatuses.includes(status)) {
        return res.status(400).json({ error: 'Statut invalide. Valeurs: Open | In Progress | Done' });
      }
      userStory.status = status;
    }

    await userStory.save();
    
    // Populate createdBy for response
    const populated = await UserStory.findById(userStory._id).populate('createdBy', 'email firstName lastName');
    res.json(populated);
  } catch (error) {
    console.error('Erreur update user story:', error);
    if (error.code === 11000) {
      return res.status(409).json({ error: 'Conflit: titre déjà utilisé' });
    }
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

// Delete a User Story (Product Owner only)
router.delete('/:id/issues/:issueId', auth, async (req, res) => {
  try {
    const project = await Project.findById(req.params.id);
    if (!project) return res.status(404).json({ error: 'Projet non trouvé' });

    // Make sure the user is the Product Owner of the project
    const requesterMember = (project.membres || []).find(m => m.user.toString() === req.user.id.toString());
    if (!requesterMember || requesterMember.job !== 'Product Owner') {
      return res.status(403).json({ error: 'Accès refusé: Product Owner requis' });
    }

    const issueId = Number(req.params.issueId);
    if (Number.isNaN(issueId)) return res.status(400).json({ error: 'issueId invalide' });

    const deleted = await UserStory.findOneAndDelete({ projectId: project._id, issueId });
    if (!deleted) return res.status(404).json({ error: 'User Story introuvable' });

    res.status(200).json({ message: 'User Story supprimée', deleted });
  } catch (error) {
    console.error('Erreur delete user story:', error);
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

// Create a Task for a project (Product Owner only)
router.post('/:id/tasks', auth, async (req, res) => {
  try {
    const { title, description = '', userStoryId } = req.body;
    if (!title || !userStoryId) return res.status(400).json({ error: 'title et userStoryId requis' });

    const project = await Project.findById(req.params.id);
    if (!project) return res.status(404).json({ error: 'Projet non trouvé' });

    // Check Product Owner
    const requesterMember = (project.membres || []).find(m => m.user.toString() === req.user.id.toString());
    if (!requesterMember || requesterMember.job !== 'Product Owner') {
      return res.status(403).json({ error: 'Accès refusé: Product Owner requis' });
    }

    // Verify the User Story exists for this project (by issueId)
    const us = await UserStory.findOne({ projectId: project._id, issueId: Number(userStoryId) });
    if (!us) return res.status(404).json({ error: 'User Story associée introuvable' });

    // Generate auto-increment taskId per project
    const last = await Task.find({ projectId: project._id }).sort({ taskId: -1 }).limit(1);
    const nextTaskId = (last.length && last[0].taskId) ? last[0].taskId + 1 : 1;

    const newTask = new Task({
      taskId: nextTaskId,
      title: title.trim(),
      description,
      userStoryId: Number(userStoryId),
      projectId: project._id,
      createdBy: req.user.id
    });

    await newTask.save();
    // Populate createdBy so frontend can display email/name
    const populated = await Task.findById(newTask._id).populate('createdBy', 'email firstName lastName');
    res.status(201).json(populated);
  } catch (error) {
    console.error('Erreur create task:', error);
    if (error.code === 11000) return res.status(409).json({ error: 'Conflit d\'ID task, réessayez' });
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

// GET all Tasks for a project (members only)
router.get('/:id/tasks', auth, async (req, res) => {
  try {
    const project = await Project.findById(req.params.id);
    if (!project) return res.status(404).json({ error: 'Projet non trouvé' });

    const isMember = project.adminId.toString() === req.user.id.toString()
      || (project.membres || []).some(m => m.user.toString() === req.user.id.toString());

    if (!isMember) return res.status(403).json({ error: 'Accès refusé: membre du projet requis' });

    const tasks = await Task.find({ projectId: project._id })
      .sort({ userStoryId: 1, taskId: 1 })
      .populate('createdBy', 'email nom prenom firstName lastName')
      .populate('developerId', 'email nom prenom firstName lastName')
      .populate('testerId', 'email nom prenom firstName lastName');
    res.json(tasks);
  } catch (e) {
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

// Assign a task to the authenticated user (Developper only)
router.patch('/:id/tasks/:taskId/assign', auth, async (req, res) => {
  try {
    const project = await Project.findById(req.params.id);
    if (!project) return res.status(404).json({ error: 'Projet non trouvé' });

    // Ensure requester is a member with job 'Developper'
    const requesterMember = (project.membres || []).find(m => m.user.toString() === req.user.id.toString());
    if (!requesterMember || requesterMember.job !== 'Developper') {
      return res.status(403).json({ error: 'Accès refusé: Developper requis' });
    }

    const taskIdNum = Number(req.params.taskId);
    if (Number.isNaN(taskIdNum)) return res.status(400).json({ error: 'taskId invalide' });

    const task = await Task.findOne({ projectId: project._id, taskId: taskIdNum });
    if (!task) return res.status(404).json({ error: 'Tâche introuvable' });

    // Check if already assigned
    if (task.developerId) {
      return res.status(409).json({ error: 'Tâche déjà assignée' });
    }

    // Assign
    task.developerId = req.user.id;
    await task.save();

    const populated = await Task.findById(task._id).populate('developerId', 'email firstName lastName');
    res.json(populated);
  } catch (error) {
    console.error('Erreur assign task:', error);
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

// Unassign a task (Developper who assigned themselves can unassign)
router.patch('/:id/tasks/:taskId/unassign', auth, async (req, res) => {
  try {
    const project = await Project.findById(req.params.id);
    if (!project) return res.status(404).json({ error: 'Projet non trouvé' });

    // Ensure requester is a member with job 'Developper'
    const requesterMember = (project.membres || []).find(m => m.user.toString() === req.user.id.toString());
    if (!requesterMember || requesterMember.job !== 'Developper') {
      return res.status(403).json({ error: 'Accès refusé: Developper requis' });
    }

    const taskIdNum = Number(req.params.taskId);
    if (Number.isNaN(taskIdNum)) return res.status(400).json({ error: 'taskId invalide' });

    const task = await Task.findOne({ projectId: project._id, taskId: taskIdNum });
    if (!task) return res.status(404).json({ error: 'Tâche introuvable' });

    // Check if task is assigned to the requester
    if (!task.developerId || task.developerId.toString() !== req.user.id.toString()) {
      return res.status(403).json({ error: 'Vous n\'êtes pas assigné à cette tâche' });
    }

    // Unassign
    task.developerId = null;
    await task.save();

    const populated = await Task.findById(task._id).populate('developerId', 'email firstName lastName');
    res.json(populated);
  } catch (error) {
    console.error('Erreur unassign task:', error);
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

// Delete a Task (Product Owner only)
router.delete('/:id/tasks/:taskId', auth, async (req, res) => {
  try {
    const project = await Project.findById(req.params.id);
    if (!project) return res.status(404).json({ error: 'Projet non trouvé' });

    const requesterMember = (project.membres || []).find(m => m.user.toString() === req.user.id.toString());
    if (!requesterMember || requesterMember.job !== 'Product Owner') {
      return res.status(403).json({ error: 'Accès refusé: Product Owner requis' });
    }

    const taskIdNum = Number(req.params.taskId);
    if (Number.isNaN(taskIdNum)) return res.status(400).json({ error: 'taskId invalide' });

    const deleted = await Task.findOneAndDelete({ projectId: project._id, taskId: taskIdNum });
    if (!deleted) return res.status(404).json({ error: 'Tâche introuvable' });

    res.json({ message: 'Tâche supprimée', deleted });
  } catch (error) {
    console.error('Erreur delete task:', error);
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

// Update a Task (Product Owner only)
router.patch('/:id/tasks/:taskId', auth, async (req, res) => {
  try {
    const { title, description } = req.body;

    const project = await Project.findById(req.params.id);
    if (!project) return res.status(404).json({ error: 'Projet non trouvé' });

    // Ensure requester is Product Owner
    const requesterMember = (project.membres || []).find(m => m.user.toString() === req.user.id.toString());
    if (!requesterMember || requesterMember.job !== 'Product Owner') {
      return res.status(403).json({ error: 'Accès refusé: Product Owner requis' });
    }

    const taskIdNum = Number(req.params.taskId);
    if (Number.isNaN(taskIdNum)) return res.status(400).json({ error: 'taskId invalide' });

    // Find the Task
    const task = await Task.findOne({ projectId: project._id, taskId: taskIdNum });
    if (!task) return res.status(404).json({ error: 'Tâche introuvable' });

    // Update fields if provided
    if (title !== undefined) {
      const trimmedTitle = title.trim();
      if (!trimmedTitle) return res.status(400).json({ error: 'Le titre ne peut pas être vide' });
      task.title = trimmedTitle;
    }

    if (description !== undefined) {
      task.description = description;
    }

    await task.save();

    // Populate createdBy and developerId for response
    const populated = await Task.findById(task._id)
      .populate('createdBy', 'email firstName lastName')
      .populate('developerId', 'email firstName lastName');
    res.json(populated);
  } catch (error) {
    console.error('Erreur update task:', error);
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

// Set tester for a task (Product Owner only)
router.patch('/:id/tasks/:taskId/set-tester', auth, async (req, res) => {
  try {
    const { testerId } = req.body;
    // Accept null/empty to unassign tester
    const unassign = testerId === null || testerId === '';

    const project = await Project.findById(req.params.id);
    if (!project) return res.status(404).json({ error: 'Projet non trouvé' });

    // Verify that the user is Product Owner
    const requesterMember = (project.membres || []).find(m => m.user.toString() === req.user.id.toString());
    if (!requesterMember || requesterMember.job !== 'Product Owner') {
      return res.status(403).json({ error: 'Accès refusé: Product Owner requis' });
    }

    // Find the task by either Mongo _id or numeric taskId
    let task = await Task.findOne({ _id: req.params.taskId, projectId: req.params.id });
    if (!task) {
      const numericId = Number(req.params.taskId);
      if (!Number.isNaN(numericId)) {
        task = await Task.findOne({ projectId: req.params.id, taskId: numericId });
      }
    }
    if (!task) return res.status(404).json({ error: 'Tâche non trouvée' });

    if (unassign) {
      task.testerId = null;
      await task.save();
      return res.status(200).json({ message: 'Testeur désassigné', task });
    }

    // Verify that the chosen tester is a developer in the project
    const testerMember = (project.membres || []).find(m => m.user.toString() === testerId && m.job === 'Developper');
    if (!testerMember) {
      return res.status(400).json({ error: "L'utilisateur choisi n'est pas un développeur dans ce projet." });
    }

    task.testerId = testerId;
    await task.save();
    res.status(200).json({ message: 'Testeur défini avec succès', task });
  } catch (error) {
    console.error('Erreur set-tester:', error);
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

// Validate a task (Developper assigned only)
router.patch('/:id/tasks/:taskId/validate', auth, async (req, res) => {
  try {
    const { id, taskId } = req.params;
    const project = await Project.findById(id);
    if (!project) return res.status(404).json({ error: 'Projet non trouvé' });

    const member = (project.membres || []).find(m => m.user.toString() === req.user.id.toString() && m.job === 'Developper');
    if (!member) return res.status(403).json({ error: 'Accès refusé: Developper requis' });

    // chercher par taskId numérique ou _id
    let task = await Task.findOne({ projectId: project._id, taskId: Number(taskId) });
    if (!task) task = await Task.findOne({ projectId: project._id, _id: taskId });
    if (!task) return res.status(404).json({ error: 'Tâche introuvable' });

    if (!task.developerId || task.developerId.toString() !== req.user.id.toString()) {
      return res.status(403).json({ error: 'Non assigné à cette tâche' });
    }

    task.status = 'validated';
    await task.save();

    const populated = await Task.findById(task._id)
      .populate('developerId', 'email nom prenom')
      .populate('testerId', 'email nom prenom');

    res.json(populated);
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

// Mark a task as tested (Assigned tester only)
router.patch('/:id/tasks/:taskId/tested', auth, async (req, res) => {
  try {
    const { id, taskId } = req.params;
    const project = await Project.findById(id);
    if (!project) return res.status(404).json({ error: 'Projet non trouvé' });

    // Find task by numeric taskId or _id
    let task = await Task.findOne({ projectId: project._id, taskId: Number(taskId) });
    if (!task) task = await Task.findOne({ projectId: project._id, _id: taskId });
    if (!task) return res.status(404).json({ error: 'Tâche introuvable' });

    // Verify current user is the assigned tester
    if (!task.testerId || task.testerId.toString() !== req.user.id.toString()) {
      return res.status(403).json({ error: 'Accès refusé: vous devez être le testeur assigné' });
    }

    task.status = 'tested';
    await task.save();

    const populated = await Task.findById(task._id)
      .populate('developerId', 'email nom prenom')
      .populate('testerId', 'email nom prenom');

    res.json(populated);
  } catch (e) {
    console.error('Erreur tested task:', e);
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

// Réouvrir une tâche (Modérateur + développeur assigné uniquement)
router.patch('/:id/tasks/:taskId/reopen', auth, async (req, res) => {
  try {
    const { id, taskId } = req.params;
    const project = await Project.findById(id);
    if (!project) return res.status(404).json({ error: 'Projet non trouvé' });

    // Vérifier rôle Modérateur
    const isMod = (project.membres || []).some(m =>
      m.user.toString() === req.user.id.toString() && ( m.role === 'Modérateur' || m.role === 'Admin' )
    );
    if (!isMod) return res.status(403).json({ error: 'Accès refusé: Modérateur requis' });

    // Chercher tâche
    let task = await Task.findOne({ projectId: project._id, taskId: Number(taskId) });
    if (!task) task = await Task.findOne({ projectId: project._id, _id: taskId });
    if (!task) return res.status(404).json({ error: 'Tâche introuvable' });

    // Vérifier statut actuel
    if (task.status !== 'validated' && task.status !== 'tested') {
      return res.status(400).json({ error: 'Tâche non dans un état fermé (validated)' });
    }

    // Vérifier que l’utilisateur est le développeur assigné
    if (!task.developerId || task.developerId.toString() !== req.user.id.toString()) {
      return res.status(403).json({ error: 'Vous devez être le développeur assigné' });
    }

    // Réouvrir
    task.status = 'open';
    await task.save();

    const populated = await Task.findById(task._id)
      .populate('developerId', 'email nom prenom')
      .populate('testerId', 'email nom prenom');

    res.json(populated);
  } catch (e) {
    console.error('Erreur reopen task:', e);
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

export default router;
