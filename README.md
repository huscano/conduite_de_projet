<<<<<<< HEAD
# Plateforme de Gestion de Projets

## Présentation

Ce projet est une plateforme complète de gestion de projets permettant
aux équipes d'organiser, planifier et suivre leur travail.\
Elle offre la possibilité de créer des projets, d'y ajouter des sprints,
des user stories, des tâches et des releases.\
Les releases génèrent automatiquement de la documentation basée sur
l'état du projet et ses artefacts.

Un système de rôles et permissions permet également de gérer la
collaboration au sein de chaque projet.

------------------------------------------------------------------------

## Fonctionnalités Principales

### 1. Gestion des Projets

-   Création et gestion de plusieurs projets.
-   Chaque projet possède ses propres membres, artefacts et paramètres.

### 2. Sprints

-   Création de sprints dans chaque projet.
-   Organisation du travail par itérations.
-   Association de user stories et de tâches aux sprints.

### 3. User Stories (US)

-   Création et gestion des user stories.
-   Attribution des US aux sprints.
-   Suivi de l'avancement et de la priorité.

### 4. Tâches

-   Création de tâches liées aux user stories.
-   Attribution des tâches aux utilisateurs.
-   Suivi de l'état des tâches tout au long du cycle de développement.

### 5. Releases

-   Création de releases pour un projet.
-   Génération automatique de documentation incluant :
    -   user stories livrées,
    -   tâches terminées,
    -   historique des sprints,
    -   métadonnées du projet.

------------------------------------------------------------------------

## Gestion des Utilisateurs

### Attribution des Utilisateurs

Il est possible d'ajouter des utilisateurs à chaque projet.\
Chaque utilisateur possède deux types d'attributions :

1.  Un **métier** (rôle professionnel)
2.  Un **rôle projet** (permissions au sein du projet)

------------------------------------------------------------------------

## Métiers

Chaque utilisateur possède un métier définissant ses responsabilités
générales :

-   Product Owner\
-   Manager\
-   Développeur

Ce rôle permet d'identifier la fonction principale de l'utilisateur dans
le cycle de développement.

------------------------------------------------------------------------

## Rôles Projet et Permissions

Chaque utilisateur possède également un rôle projet, qui définit ses
permissions spécifiques au sein d'un projet.

### 1. Administrateur

-   Permissions complètes
-   Gestion des utilisateurs du projet
-   Gestion totale des sprints, US, tâches et releases

### 2. Modérateur

-   Permissions intermédiaires
-   Peut créer et modifier sprints, US, tâches et releases
-   Ne peut pas gérer les paramètres du projet ni les administrateurs

### 3. Collaborateur

-   Permissions limitées
-   Peut créer et gérer ses propres tâches
-   Peut contribuer aux US qui lui sont assignées
-   Accès en lecture sur le reste du projet

------------------------------------------------------------------------


## Objectif

Ce projet vise à fournir un outil structuré et collaboratif pour les
équipes agiles ayant besoin : - d'un environnement centralisé, - d'une
organisation claire du travail, - de mécanismes automatiques de
documentation, - d'une gestion flexible des permissions.

Il s'adapte aussi bien aux équipes logicielles, aux projets académiques
ou à tout environnement utilisant Scrum, Kanban ou une méthodologie
hybride.
=======
# 🚀 Project Manager App — Release **v0.1.0b**

Une application web moderne de gestion de projet permettant aux équipes étudiantes ou professionnelles d’organiser efficacement leur travail.  
Cette version **v0.1.0b** constitue la première bêta publique contenant les fonctionnalités essentielles du workflow Agile.

---

## 📦 Fonctionnalités principales

### 🧩 **Gestion des Users Stories (US)**
- Création, édition et suppression d’US  
- Classification par statut  
- Vue claire et intuitive  

### 🏃‍♂️ **Gestion des Sprints**
- Ajout de sprints associés à un projet  
- Suivi du contenu d’un sprint  
- Gestion des deadlines

### 🛠️ **Tâches liées aux US**
- Création et gestion de tâches rattachées à une User Story  
- Système de statut pour suivre la progression  
- Vue simplifiée pour visualiser toutes les tâches

### 👥 **Comptes & authentification**
- Création de compte utilisateur  
- Connexion / déconnexion  
- Gestion basique du profil  
- Stockage sécurisé côté API

### 📁 **Gestion de projet**
- Création de projets  
- Ajout de membres  
- Organisation visuelle  
- Interface fluide type tableau de bord

---

## 🆕 Nouveautés de la version **v0.1.0b**
- 🔧 Mise en place de toute l’architecture du projet  
- 🎨 Interface principale fonctionnelle  
- 🗂️ Gestion complète des US, tâches et sprints  
- 🧑‍🤝‍🧑 Ajout des membres à un projet (avec scroll dynamique)  
- 🌐 Docker Compose opérationnel (API + front)  
- 🛡️ Base de données fonctionnelle + début microservices  
- 🏷️ Première release taggée sous GitLab (`v0.1.0b`)  

---

## 🐳 Déploiement local (Docker)

Lancer l’application en local :

```bash
docker compose build
docker compose up -d
``` 

## 🔌 Accès au projet

### Frontend disponible sur :

http://localhost:8080

### API disponible sur :

http://localhost:3000


---

## 📘 Technologies utilisées

- **Frontend** : React / Vue  
- **Backend** : Node.js + microservices  
- **Base de données** : SQL / NoSQL selon les modules  
- **Docker** : orchestration des containers  
- **GitLab** : CI/CD & releases  

---

## 📝 Notes

Cette release est une **bêta** : elle contient les fonctionnalités essentielles mais pas encore la totalité du workflow final.  
Elle sert de base pour stabiliser l’architecture, préparer les pipelines CI/CD et commencer la contribution externe.

---

## 📬 Contribution

Les issues et Merge Requests sont les bienvenues !  
Merci de préciser la version **v0.1.0b** dans vos rapports de bug.
>>>>>>> dc9681c4aec3e5796cc3dd8e9e2edb6df3fe53e6
