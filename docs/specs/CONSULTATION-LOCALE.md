---
Statut : validé.
---

# Spec technique — Consultation locale

## 1. Exigences produit

Cette version couvre R01–R03, R05–R06 du [PRD](../PRD.md) :

- un visiteur parcourt les sujets locaux et ouvre un sujet ;
- une catégorie nommée et identifiable accompagne chaque sujet ;
- les informations publiques des auteurs restent seules visibles ;
- la navigation clavier, le focus visible et les états utiles restent disponibles ;
- les pages restent lisibles à 375 px.

## 2. Périmètre

**Inclus**

- Liste des sujets de démonstration ;
- détail d’un sujet ;
- commentaires associés ou état vide ;
- page introuvable et retour vers la liste ;
- catégories conformes aux huit données de démonstration ;
- navigation clavier, focus visible et rendu à 375 px ;
- tests proches du comportement visé.

**Exclus**

- API distante et données réelles ;
- comptes, connexion et déconnexion ;
- création de sujets ou commentaires ;
- médias téléversés ;
- modération, administration et mise en ligne ;
- nouvelle direction graphique.

**Actions non autorisées**

- Ajouter des données personnelles réelles, secrets, jetons, mots de passe ou clés ;
- Ajouter une variable publique contenant une donnée sensible ;
- Implémenter une fonctionnalité hors des critères ci-dessous.

## 3. Décisions techniques

- Conserver les composants serveur par défaut ;
- Conserver les repositories locaux comme source des sujets ;
- Préserver les routes App Router existantes ;
- Ajouter uniquement l’interaction ou le test réellement nécessaire ;
- Ne pas ajouter de patron ou de dépendance en dehors d’un besoin reproductible ;
- Préserver le HTML sémantique, le lien de retour, les états visibles et les contrôles clavier.

## 4. Critères d’acceptation

1. **C1 — Parcours liste/détail**
   - Condition : les données locales contiennent des sujets ;
   - action : le visiteur parcourt la liste puis ouvre un sujet ;
   - résultat : le sujet affiche son titre, son contenu, sa catégorie, son auteur public et l’état des commentaires ;
   - preuve : test Vitest/Testing Library ou Playwright ciblé.

2. **C2 — Sujet introuvable**
   - Condition : l’utilisateur ouvre un slug absent ;
   - action : charger la route dynamique ;
   - résultat : la page introuvable propose un retour vers la liste ;
   - preuve : test de route ou Playwright.

3. **C3 — Catégories**
   - Condition : un sujet possède une catégorie ;
   - action : afficher son nom dans la liste et le détail ;
   - résultat : les huit catégories existantes restent conformes aux données de démonstration ;
   - preuve : test des données et du rendu.

4. **C4 — Données publiques**
   - Condition : une fiche sujet ou auteur est rendue ;
   - action : vérifier les informations affichées ;
   - résultat : aucune donnée personnelle réelle ou information sensible n’est ajoutée ;
   - preuve : inspection du contenu et des tests.

5. **C5 — Accessibilité et responsive**
   - Condition : les pages sont parcourues au clavier à 375 px ;
   - action : utiliser les liens, les titres et les retours ;
   - résultat : le focus est visible, les liens sont nommés, les états restent lisibles et aucune redistribution essentielle n’est bloquée ;
   - preuve : Playwright avec contrôles clavier et viewport mobile.

## 5. Limites et inconnues

- Hypothèse réversible : les données de démonstration restent suffisantes pour ce lot.
- Risque : les tests existants peuvent ne pas couvrir tous les états utilisateur ;
- Retour arrière : conserver les routes, composants et données actuels ; retirer uniquement les tests ou ajustements ajoutés par ce lot.
- Aucun raccordement distant n’est autorisé dans ce lot.

## 6. Validation

- Validée par la réponse « wii commencons par ca » le 16 décembre 2026.
- Périmètre : consultation locale R01–R03, R05–R06.

## 7. Vérification indépendante

- Bineta devra vérifier C1–C5 après l’implémentation de Haby.
- Les preuves locales, les défauts et les limites non vérifiées devront être distingués.
