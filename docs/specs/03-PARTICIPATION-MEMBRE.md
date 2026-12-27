# Spec technique — Publication et commentaires

Statut : validé par l’utilisateur le 16 décembre 2026.

## Exigences produit

PRD R07. Un membre authentifié crée un sujet dans une catégorie existante et commente une discussion. Son nom accompagne sa contribution.

## Périmètre

**Inclus**

- `POST /api/v1/topics` ;
- `POST /api/v1/topics/{topic_id}/comments` ;
- formulaires côté site ;
- conservation du texte lors d’un refus ;
- erreurs 422, 401, 403, 429 et indisponibilité ;
- stratégie explicite contre les doublons ;
- validation du contenu côté serveur.

**Exclus**

- modération administrative ;
- médias ;
- comptes administrateurs ;
- changement des droits du membre ;
- imports ou opérations en masse.

## Critères

- C1 : utilisateur déconnecté ne peut pas soumettre ;
- C2 : catégorie et contenu sont validés ;
- C3 : auteur correspond à la session membre ;
- C4 : une nouvelle tentative après refus conserve le texte ;
- C5 : une nouvelle soumission valide ne crée pas un doublon ;
- C6 : un succès rend la contribution visible et nommée ;
- C7 : aucune clé technique n’est utilisée avec la session membre.

## Vérification

- tests unitaires et intégration des mutations ;
- tests Playwright avec compte fictif ;
- recette de refus, conservation du texte, reconnexion et absence de doublon.
