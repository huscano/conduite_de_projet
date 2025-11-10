import express from "express";
const router = express.Router();
import auth from "../middleware/auth.js";
import Project from "../models/Project.js";

// List projects for the authenticated user
router.get("/", auth, async (req, res) => {
  try {
    const userId = req.user && req.user.id;
    if (!userId) return res.status(401).json({ error: 'Utilisateur non authentifié' });

    const projects = await Project.find({ $or: [{ adminId: userId }, { members: userId }] }).sort({ createdAt: -1 });
    res.json(projects);
  } catch (error) {
    console.error('Erreur list projects:', error);
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

// Create a new project - requires auth
router.post("/", auth, async (req, res) => {
  try {
    const { name, description } = req.body;
    if (!name) return res.status(400).json({ error: 'Le nom du projet est requis' });

    const adminId = req.user && req.user.id;
    if (!adminId) return res.status(401).json({ error: 'Utilisateur non authentifié' });

    const newProject = new Project({
      name,
      description: description || '',
      adminId,
      members: [adminId]
    });

    await newProject.save();
    res.status(201).json(newProject);
  } catch (error) {
    console.error('Erreur création projet:', error);
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

// Get project by id (populate admin + members)
router.get('/:id', async (req, res) => {
  try {
    const project = await Project.findById(req.params.id)
      .populate('adminId', 'name email')
      .populate('members', 'name email');
    if (!project) return res.status(404).json({ error: 'Projet non trouvé' });
    res.json(project);
  } catch (error) {
    console.error('Erreur get project:', error);
    res.status(500).json({ error: 'Erreur serveur' });
  }
});



export default router;
