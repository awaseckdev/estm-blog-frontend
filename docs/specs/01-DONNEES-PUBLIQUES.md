# Spec technique — Données publiques API

Statut : validé. Lancé pour développement.

## Exigences produit

PRD R01, R02, R03 et R10. Le visiteur lit les sujets et catégories publiés, ouvre un sujet et ses commentaires, retrouve une ressource masquée ou indisponible sans donnée fictive.

## Périmètre

**Inclus**

- `ESTM_BLOG_API_URL` côté serveur ;
- remplacement progressif du repository de démonstration ;
- résolution des liens vers les identifiants API ;
- catégories, liste, détail, commentaires et page introuvable ;
- états chargement, résultat vide, erreur et indisponibilité ;
- aucun exemple permanent lors d’une panne.

**Exclus**

- authentification ;
- inscription ;
- publication ;
- commentaires membres ;
- médias ;
- clé publique côté navigateur.

**Actions non autorisées**

- exposer `ESTM_BLOG_API_KEY` dans le JavaScript, les journaux ou une variable `NEXT_PUBLIC_*` ;
- envoyer une clé avec une session membre ;
- confirmer une écriture ou afficher des données fictives comme données réelles.

## Décisions techniques

- requêtes publiques sans clé sauf exigence technique démontrée ;
- contrat de lecture vérifié sur l’OpenAPI v0.5.1 publié le 16 décembre 2026 ;
- adapter les réponses API derrière les repositories ;
- garder les composants serveur ;
- maintenir les chemins locaux jusqu’au basculement validé ;
- conserver le retour arrière vers le repository local.

## Critères

- C1 : catégories et sujets distants remplacent les données locales configurées.
- C2 : une ouverture directe résout le sujet par identifiant.
- C3 : commentaires publics affichés ou état vide explicite.
- C4 : 404 retourne une page introuvable.
- C5 : indisponibilité affiche une erreur sans exemple fictif.
- C6 : auteur, commentaire et catégorie n’exposent aucune donnée privée.

## Vérification

- tests Vitest des repositories et adapters ;
- tests Playwright de liste, détail, direct link, introuvable et panne simulée ;
- variables serveur vérifiées sans lecture ni journalisation des valeurs.
