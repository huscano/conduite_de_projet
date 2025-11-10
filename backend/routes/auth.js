import express from "express";
import bcrypt from "bcrypt";
import User from "../models/User.js";
import jwt from "jsonwebtoken";

const router = express.Router();

// Route POST /api/register
router.post("/register", async (req, res) => {
  try {
    const { nom, prenom, email, password } = req.body;

    // Vérification des champs requis
    if (!nom || !prenom || !email || !password) {
      return res.status(400).json({ error: "Tous les champs sont obligatoires" });
    }

    // Vérifier si l'email existe déjà
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(409).json({ error: "Cet email est déjà utilisé" });
    }

    // Hash du mot de passe
    const hashedPassword = await bcrypt.hash(password, 10);

    // Création du nouvel utilisateur
    const newUser = new User({
      nom,
      prenom,
      email,
      password: hashedPassword,
    });

    await newUser.save();

    // Réponse JSON
    res.status(201).json({
      message: "Utilisateur créé avec succès ✅",
      user: { id: newUser._id, nom: newUser.nom, prenom: newUser.prenom, email: newUser.email },
    });
  } catch (error) {
    console.error("Erreur lors de la création de l'utilisateur:", error);

    // Gestion spécifique erreur doublon Mongo (code 11000)
    if (error.code === 11000) {
      return res.status(409).json({ error: "Cet email est déjà utilisé" });
    }

    res.status(500).json({ error: "Erreur serveur" });
  }

  const token = jwt.sign(
  { id: newUser._id, email: newUser.email },
  process.env.JWT_SECRET,
  { expiresIn: "1h" }
  );

  res.status(201).json({
    message: "Utilisateur créé avec succès ✅",
    user: {
      id: newUser._id,
      nom: newUser.nom,
      prenom: newUser.prenom,
      email: newUser.email,
    },
    token, // on renvoie aussi le token
  });
});

// Route GET /api/users (pour debug)
router.get("/users", async (req, res) => {
  try {
    const users = await User.find().select("-password"); // masque le mot de passe
    res.status(200).json(users);
  } catch (error) {
    res.status(500).json({ error: "Erreur serveur" });
  }
});

// Login route: authenticate user and return JWT
router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) return res.status(400).json({ error: "email et password requis" });

    const user = await User.findOne({ email });
    if (!user) return res.status(401).json({ error: "Identifiants invalides" });

    const match = await bcrypt.compare(password, user.password);
    if (!match) return res.status(401).json({ error: "Identifiants invalides" });

    const payload = { id: user._id, email: user.email };
    const token = jwt.sign(payload, process.env.JWT_SECRET || 'devsecret', { expiresIn: '2h' });

    res.json({ token, user: { _id: user._id, name: user.name, email: user.email } });
  } catch (error) {
    console.error('Erreur login:', error);
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

router.get("/", (req, res) => {
  res.send("Auth route working ✅");
});


export default router;
