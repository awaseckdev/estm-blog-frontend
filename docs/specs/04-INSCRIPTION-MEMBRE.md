# Spec technique — Inscription membre

Statut : validé par l’utilisateur le 16 décembre 2026.

## Exigences produit

PRD R08. Le visiteur demande une inscription et confirme son compte depuis le site sans fournir de clé.

## Précondition

La présence des routes `/api/v1/auth/signup` et `/api/v1/auth/signup/confirm` doit être vérifiée sur l’environnement API avant activation.

## Périmètre

**Inclus**

- demande d’inscription et confirmation ;
- texte neutre sur adresse disponible ou utilisée ;
- mot de passe d’au moins 12 caractères différent du nom et de l’adresse ;
- réponse 201 avec `role: member` comme confirmation ;
- réponses 400, 502 et 503 ;
- validation côté serveur.

**Exclus**

- clés techniques dans les formulaires ;
- rôles envoyés par le visiteur ;
- gestion des comptes depuis le site ;
- accès à l’annuaire central ;
- confirmation fictive.

## Critères

- C1 : une réponse 202 ne confirme pas la création ;
- C2 : une adresse déjà utilisée ne crée pas de deuxième compte ;
- C3 : 400 indique code invalide, expiré ou consommé ;
- C4 : 502/503 indique l’indisponibilité ;
- C5 : seul 201 avec `role: member` confirme ;
- C6 : les données fictives de recette ne sont pas réutilisées ou exposées.

## Vérification

- tests des machines d’état de l’inscription ;
- recette Playwright avec compte fictif ;
- vérification indépendante de l’unicité dans l’administration centrale si autorisée.
