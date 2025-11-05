import express from "express";
const router = express.Router();
import User from "../models/User.js";


// Exemple d'insertion manuelle
router.post("/register", async (req, res) => {
  try {

    const { name, email, password } = req.body;

    const newUser = new User({ name:"Lou", email:"loubell@gmail.com", password:"mdp" });
    await newUser.save();

    res.status(201).json({ message: "Utilisateur créé ✅", user: newUser });
  } catch (error) {
    console.error("Erreur lors de la création de l'utilisateur:", error);
    res.status(500).json({ error: "Erreur serveur" });
  }
});


router.get("/users", async (req, res) => {
  try {
    const users = await User.find(); 
    res.status(200).json(users);
  } catch (error) {
    console.error("Erreur récupération utilisateurs:", error);
    res.status(500).json({ error: "Erreur serveur" });
  }
});


router.get("/", (req, res) => {

  res.send("Auth route working ✅");
});

export default router;
