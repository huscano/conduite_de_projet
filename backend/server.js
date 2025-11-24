import express from "express";
import dotenv from "dotenv";
import cors from "cors";
import connectDB from "./config/db.js";
import authRoutes from "./routes/auth.js";
import projectRoutes from "./routes/projects.js";

dotenv.config();

export async function createApp() {
  if (process.env.NODE_ENV !== "test") {
    await connectDB(); // utilisation du MONGO_URI réel seulement en dev/prod
  }


  const app = express();

  app.use(cors());
  app.use(express.json());

  app.use("/api/auth", authRoutes);
  app.use("/api/projects", projectRoutes);

  app.get("/", (req, res) => {
    res.send("Backend CDP is running successfully!");
  });

  app.use((req, res) => {
    res.status(404).json({ error: "Route non trouvée" });
  });

  return app;
}

// Start only if called normally (pas en test)
if (process.env.NODE_ENV !== "test") {
  createApp().then(app => {
    const PORT = process.env.PORT || 3000;
    app.listen(PORT, "0.0.0.0", () => console.log(`Server running on port ${PORT}`));
  });
}
