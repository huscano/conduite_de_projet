import express from "express";
const router = express.Router();
import User from "../models/User.js";
import bcrypt from "bcrypt";

// Register route: create a new user from req.body
router.post("/register", async (req, res) => {
  try {
    const { name, email, password } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({ error: "name, email et password sont requis" });
    }

    // Check if user already exists
    const existing = await User.findOne({ email });
    if (existing) {
      return res.status(409).json({ error: "Un utilisateur avec cet email existe déjà" });
    }

    // Hash password
    const saltRounds = 10;
    const hashed = await bcrypt.hash(password, saltRounds);

    const newUser = new User({ name, email, password: hashed });
    await newUser.save();

    // Do not return password
    const returned = { _id: newUser._id, name: newUser.name, email: newUser.email };
    res.status(201).json({ message: "Utilisateur créé ✅", user: returned });
  } catch (error) {
    console.error("Erreur lors de la création de l'utilisateur:", error);
    // Handle Mongoose duplicate key error more explicitly
    if (error && error.code === 11000) {
      return res.status(409).json({ error: "Email déjà utilisé" });
    }
    res.status(500).json({ error: "Erreur serveur" });
  }
});

router.get("/users", async (req, res) => {
  try {
    const users = await User.find().select('-password');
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
