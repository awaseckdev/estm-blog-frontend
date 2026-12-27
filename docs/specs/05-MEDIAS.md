# Spec technique — Médias de publication

Statut : validé par l’utilisateur le 16 décembre 2026.

## Exigences produit

PRD R09. Une publication vidéo expose un choix d’extrait limité à 30 secondes depuis une source limitée à 60 secondes.

## Périmètre

**Inclus**

- lecture de `GET /api/v1/media/policy` ;
- sélection locale du moment ou état de média ;
- limites 60 secondes source et 30 secondes publié ;
- formats prévus et refus 413/415 ;
- médias indisponibles ou en traitement sans masque du texte.

**Exclus**

- mise à disposition d’un service de transfert non prévu ;
- stockage direct dans le dépôt ;
- compte ou clé publique ;
- médias réels dans les tests.

## Critères

- C1 : aucune source supérieure à 60 secondes n’est acceptée ;
- C2 : aucun extrait publié supérieur à 30 secondes n’est généré ;
- C3 : format refusé produit une explication ;
- C4 : indisponibilité conserve le texte lisible ;
- C5 : traitement n’affiche pas un succès permanent ;
- C6 : aucune donnée média sensible ou fichier réel n’est ajouté au dépôt.

## Vérification

- tests des contraintes existantes ;
- Playwright avec fichiers de démonstration générés localement ;
- vérification des états indisponible, refusé, traitement et succès.
