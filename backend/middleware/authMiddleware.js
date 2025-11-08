import jwt from "jsonwebtoken";

const authMiddleware = (req, res, next) => {
  // Récupération du token depuis le header Authorization
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return res.status(401).json({ error: "Accès refusé : token manquant" });
  }

  const token = authHeader.split(" ")[1];

  try {
    // Vérifie et décode le token
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // Stocke l’utilisateur dans la requête
    req.user = decoded;
    next();
  } catch (error) {
    res.status(403).json({ error: "Token invalide ou expiré" });
  }
};

export default authMiddleware;
