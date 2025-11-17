import jwt from "jsonwebtoken";

const authMiddleware = (req, res, next) => {
  // Retrieve the token from the Authorization header
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return res.status(401).json({ error: "Accès refusé : token manquant" });
  }

  const token = authHeader.split(" ")[1];

  try {
    // Verify and decode the token
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // Store the user in the request
    req.user = decoded;
    next();
  } catch (error) {
    res.status(403).json({ error: "Token invalide ou expiré" });
  }
};

export default authMiddleware;
