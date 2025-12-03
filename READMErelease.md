# 🚀 Project Manager App --- Release **v1.0.0**

La version **v1.0.0** marque la **première version stable et complète**
de Project Manager App.\
Elle offre un ensemble complet d'outils pour gérer un projet Agile :
User Stories, tâches, sprints, membres, releases, documentation...

------------------------------------------------------------------------

## 📦 Fonctionnalités principales

### 🧩 Gestion des User Stories (US)

-   Création, mise à jour et suppression
-   Classement par statut, priorité ou sprint
-   Vue backlog ergonomique
-   Association d'US à un sprint

### 🛠️ Gestion des tâches

-   Création, édition, suppression
-   Assignation à un membre
-   Statuts complets (To Do → In Progress → Done)
-   Liées directement à une US
-   Vue d'ensemble du projet

### 🏃‍♂️ Gestion des sprints

-   Création et planification
-   Dates de début/fin
-   Visualisation des US et tâches incluses
-   Suivi de progression

### 👥 Comptes & authentification

-   Création de compte
-   Connexion / déconnexion sécurisée
-   Gestion du profil
-   Permissions simples adaptées aux utilisateurs

### 📁 Gestion des projets

-   Création, modification, suppression
-   Ajout de membres
-   Dashboard clair et intuitif

### 🔖 Gestion des releases

-   Association d'éléments (US, tâches, sprints)
-   Publication & numérotation automatique
-   Suivi du contenu des versions

### 📚 Documentation intégrée

-   Documentation utilisateur
-   Documentation développeur
-   Architecture front/back
-   Guide Docker et installation locale

------------------------------------------------------------------------

## 🆕 Nouveautés de la version **v1.0.0**

-   Architecture complète front + back stabilisée
-   Docker Compose finalisé
-   Pipeline US → tâches → sprint → release désormais complet
-   Amélioration des microservices
-   Authentification sécurisée
-   Documentation complète ajoutée
-   Refonte UI/UX de plusieurs vues
-   Optimisations et corrections de bugs

------------------------------------------------------------------------

## 🐳 Déploiement local (Docker)

``` bash
docker compose build
docker compose up -d
```

### Accès

-   **Frontend** : http://localhost:8080\
-   **API** : http://localhost:3000

------------------------------------------------------------------------

## 📘 Technologies utilisées

-   **Frontend** : Vue / React\
-   **Backend** : Node.js (microservices)\
-   **Base de données** : MongoDB\
-   **Docker & Docker Compose**\
-   **GitLab CI/CD & Releases**\
-   **JWT / Auth sécurisée**

------------------------------------------------------------------------

## 📬 Contribution

Issues et Merge Requests bienvenues !\
Indiquez la version **v1.0.0** dans vos rapports de bugs ou
propositions.
