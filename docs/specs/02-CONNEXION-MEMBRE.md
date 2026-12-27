# Spec technique — Connexion membre

Statut : validé par l’utilisateur le 16 décembre 2026.

## Exigences produit

PRD R04. Depuis le site, un membre se connecte, retrouve la page demandée, accède à son compte, se déconnecte et doit ouvrir une nouvelle session après expiration.

## Périmètre

**Inclus**

- formulaires serveur Next.js ;
- `POST /api/v1/auth/login` ;
- `GET /api/v1/auth/me` ;
- `POST /api/v1/auth/logout` ;
- cookie HttpOnly, Secure en HTTPS et SameSite adapté ;
- redirection vers la page demandée ;
- états 401, 403, 429 et indisponibilité ;
- protection CSRF des mutations.

**Exclus**

- gestion administrative des comptes ;
- inscription ;
- création de sujet ou commentaire ;
- clé technique dans le navigateur ;
- affichage des informations privées.

## Critères

- C1 : identifiants transmis uniquement à l’API serveur ;
- C2 : la session vaut uniquement pour le membre courant ;
- C3 : une connexion réussie restaure la destination demandée ;
- C4 : expiration et 401 nécessitent une nouvelle connexion ;
- C5 : déconnexion invalide la session ;
- C6 : échec et indisponibilité restent distincts ;
- C7 : aucun mot de passe n’est conservé dans le journal ou le stockage navigateur.

## Vérification

- tests unitaires des réponses d’authentification ;
- tests Playwright avec compte fictif ;
- vérification du cookie, du refus 401, du retour après connexion et de la déconnexion.
