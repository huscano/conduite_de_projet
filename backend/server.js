import express from "express";
import dotenv from "dotenv";
import cors from "cors";
import connectDB from "./config/db.js";
import authRoutes from "./routes/auth.js";
import projectRoutes from "./routes/projects.js";

dotenv.config();


async function startServer() {
  try {
    await connectDB();

    const app = express();

    // Middlewares
    app.use(cors());
    app.use(express.json());

    // Routes principales
    app.use("/api/auth", authRoutes);
    app.use("/api/projects", projectRoutes);

    // Route de test
    app.get("/", (req, res) => {
      res.send("Backend CDP is running successfully!");
    });


   app.use((req, res) => {
    res.status(404).json({ error: 'Route non trouvée' });
  });


    // Lancement serveur
    const PORT = process.env.PORT;
    app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
  } catch (error) {
    console.error('Failed to start server:', error);
    process.exit(1);
  }
}

startServer();
