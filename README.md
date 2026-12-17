# ICC Evry-Courcouronnes — Tableau de bord 2026

Tableau de bord interactif de suivi des activités de l'Impact Centre Chrétien d'Évry-Courcouronnes, de janvier à novembre 2026.

## Indicateurs suivis

- Assistance aux cultes (adultes et enfants)
- Nouveaux visiteurs et réponses à l'appel du salut
- Baptêmes
- STAR (bénévoles, par mois et par ministère)
- Familles d'impact

## Fonctionnalités

- Filtres par période (mois de début et de fin)
- Vue par semaine ou par mois, choix de l'indicateur de la courbe
- Case pour écarter le pic exceptionnel d'octobre
- Infobulles au survol des graphiques ; clic sur un mois pour voir ses semaines
- Points d'attention détectés automatiquement (données manquantes, totaux incohérents)
- Tableau de détail semaine par semaine
- Affichage adapté au téléphone

## Structure

```
index.html          Page et styles
app.js              Calculs et graphiques
vendor/d3.min.js    Bibliothèque de graphiques D3 (incluse, aucune dépendance externe)
data/
  hebdo.csv         Données hebdomadaires
  mensuel.csv       STAR et familles d'impact par mois
  ministeres.csv    STAR par ministère
  icc-logo.png      Logo
```

Site 100 % statique : aucune installation ni étape de build.

## Voir en local

Les données sont chargées par le navigateur, il faut donc un petit serveur local (un double-clic sur `index.html` ne suffit pas) :

```bash
python3 -m http.server 8000
```

Puis ouvrir http://localhost:8000

## Mettre sur GitHub

```bash
git init
git add -A
git commit -m "Tableau de bord ICC Evry 2026"
git branch -M main
git remote add origin https://github.com/VOTRE-COMPTE/icc-evry-dashboard.git
git push -u origin main
```

## Déployer

**Vercel** : sur vercel.com, « Add New » → « Project », importer le dépôt GitHub, laisser les réglages par défaut (Framework Preset : Other) et cliquer sur « Deploy ».

**GitHub Pages** (alternative) : dans le dépôt, Settings → Pages → Source : « Deploy from a branch », branche `main`, dossier `/ (root)`.

## Mettre à jour les données

Remplacer les fichiers CSV du dossier `data/` en gardant les mêmes noms de colonnes, puis pousser sur GitHub : le site se met à jour tout seul.

## Source des données

Google Sheet « Evry_France_FRA_Stats - 2026 », onglets mensuels de janvier à novembre. Les données sont une copie figée au 16 décembre 2026.

Usage interne ICC Evry-Courcouronnes.
