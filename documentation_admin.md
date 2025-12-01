# Documentation Administrateur

## 1. Architecture

Le projet se compose de deux services principaux : - **frontend** :
Application web construite avec Vite et servie par Nginx. - **backend**
: API Node.js exposée sur le port 3000.

Les conteneurs sont orchestrés via **docker-compose**.

------------------------------------------------------------------------

## 2. Dockerfiles

### Backend

-   Image de base : `node:18`
-   Installation des dépendances via `npm install`
-   Lancement du serveur avec `npm start`
-   Exposition du port **3000**

### Frontend

-   Étape 1 : Build Vite avec `node:22`
-   Passage de la variable `VITE_API_URL` au moment du build
-   Étape 2 : Serveur Nginx minimal qui héberge le build
-   Exposition du port **80**

------------------------------------------------------------------------

## 3. docker-compose.yml

-   Le service **frontend** dépend du **backend**
-   Le frontend est accessible sur `http://localhost:8080`
-   Le backend est exposé sur `http://localhost:3000`
-   Variable environnement backend : `MONGO_URI`

------------------------------------------------------------------------

## 4. Build et lancement

### Construction des conteneurs

    docker-compose build

### Lancement des services

    docker-compose up -d

### Arrêt

    docker-compose down

------------------------------------------------------------------------

## 5. Variables d'environnement

### Frontend

-   `VITE_API_URL` : URL de l'API backend.

### Backend

-   `MONGO_URI` : URI de connexion à MongoDB.

------------------------------------------------------------------------

## 6. Arborescence recommandée

    project/
    │
    ├── frontend/
    │   ├── Dockerfile
    │   └── src/...
    │
    ├── backend/
    │   ├── Dockerfile
    │   └── src/...
    │
    └── docker-compose.yml

------------------------------------------------------------------------

## 7. Notes

-   Toute modification du frontend nécessite un **rebuild** (car la
    variable VITE_API_URL est injectée au build).
-   Le backend recharge automatiquement si un système comme nodemon est
    configuré, sinon rebuild requis.
