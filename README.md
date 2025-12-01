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
