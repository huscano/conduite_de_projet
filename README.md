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
