import express from "express";
import Project from "../models/Project.js";
import User from "../models/User.js";
import authMiddleware from "../middleware/authMiddleware.js";
import auth from "../middleware/auth.js";


const router = express.Router();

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


// Create project
router.post("/", auth, async (req, res) => {
  try {
    const { name, description } = req.body;
    if (!name || !description) return res.status(400).json({ error: "Nom et description sont obligatoires" });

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




export default router;
