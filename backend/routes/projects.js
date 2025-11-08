import express from "express";
import Project from "../models/Project.js";
import authMiddleware from "../middleware/authMiddleware.js";

const router = express.Router();

/**
 * @route   POST /api/projects
 * @desc    Créer un projet (auth requise)
 * @access  Privé
 */
router.post("/", authMiddleware, async (req, res) => {
  try {
    const { nom, description } = req.body;

    // Vérification des champs
    if (!nom || !description) {
      return res.status(400).json({ error: "Nom et description sont obligatoires" });
    }

    // Création du projet avec l'utilisateur connecté comme admin
    const newProject = new Project({
      nom,
      description,
      adminId: req.user.id,
      membres: [{ userId: req.user.id, role: "Admin" }],
    });

    await newProject.save();

    res.status(201).json({
      message: "Projet créé avec succès ✅",
      project: newProject,
    });
  } catch (error) {
    console.error("Erreur lors de la création du projet:", error);
    res.status(500).json({ error: "Erreur serveur" });
  }
});

export default router;
