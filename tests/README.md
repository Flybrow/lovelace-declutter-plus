# Tests de Declutter Plus

Ce dossier vérifie `declutter-plus.js` avant chaque publication. HACS ne le télécharge pas, et rien
ici ne se connecte à une vraie installation de Home Assistant.

## Lancer les tests

Une seule fois, avec Node 22 ou plus récent : `npm ci` dans ce dossier. Ensuite :

| Commande | Ce qu'elle vérifie | Durée |
| --- | --- | --- |
| `npm test` | Tous les bugs déjà corrigés, et des milliers de gestes tirés au hasard | 6 min |
| `npm run compare` | Tout ce qui se comporte autrement que dans la dernière version publiée | 2 min |
| `npm run lint` | Les erreurs de code visibles sans l'exécuter | 10 s |
| `npm run check` | Les trois à la suite | 8 min |
| `npm run interfaces` | Les vraies interfaces de Home Assistant 2026.6, 2026.10, 2026.12 et 2027.1, dans un navigateur sans fenêtre | 10 min |

**Avant de publier : `npm run check` puis `npm run interfaces`, sans aucun échec.**

`npm run interfaces` télécharge une fois chaque interface officielle depuis PyPI (environ 120 Mo par
version, empreinte vérifiée). Il lui faut Edge, Chrome ou Chromium.

## Corriger un bug

1. Écrire d'abord un test qui le montre, dans `regression/`, et vérifier qu'il échoue. Si le bug est
   déjà signalé comme défaut connu, ce test existe.
2. Corriger. Le test d'un défaut connu échoue alors avec « Défaut corrigé » : remplacer `knownBug`
   par `verdict` (ou retirer sa ligne de `random/known.js`). Le défaut ne peut plus revenir.
3. Lancer `npm run check`. La comparaison montre tout ce que la correction a changé d'autre.

## Changement signalé par la comparaison

Chaque changement est rangé dans un groupe, par exemple `remove | questions`.

```sh
node compare/compare.js --show "remove | questions"
node compare/compare.js --accept "remove | questions" --reason "pourquoi c'est voulu"
```

Un changement voulu s'approuve avec sa raison, gardée dans `compare/accepted.json`. Un changement qui
n'est pas voulu est un bug : il se corrige. Une approbation ne vaut que pour les cas examinés : si le
groupe change, il est de nouveau signalé. Toutes les approbations expirent à la publication suivante.

## Contenu

- `simulated/` : faux Home Assistant en mémoire (serveur, boîtes de dialogue, cartes, et ce que
  Bubble Card et card-mod changent à ces boîtes) et utilisateur simulé, qui n'agit que par ce qui se
  voit à l'écran.
- `regression/` : un test par bug corrigé ou connu.
- `random/` : gestes tirés au hasard, comparés à un modèle indépendant du code : parcours complets
  (`model.js`), les mêmes avec des coupures de connexion, création de templates, rangement des
  templates (système, 1.x, decluttering-card, bibliothèques), templates du même nom sur plusieurs
  dashboards (`namesakes.js`), plusieurs gestes dans la même boîte de dialogue (`sessions.js`), ou
  sans attendre la fin du précédent (`hurry.js`), cartes enregistrées pendant que leur dashboard
  change (`places.js`), même carte changée par deux personnes (`merge.js`), deux onglets à la fois,
  affichage.
- `compare/` : mêmes gestes joués avec deux versions.
- `browser/` : vraies interfaces ; un fichier par scénario dans `scenarios/`. Leur serveur est le même
  faux Home Assistant, avec les mêmes données.

Le faux Home Assistant copie le vrai : les fichiers sources imités sont cités en tête de chaque
fichier. S'il se trompe, le corriger d'abord, en vérifiant dans `browser/`.

## Options

Variables d'environnement, à mettre devant une commande :

- `DETAILS=1` : ce qui a été observé pour chaque défaut connu.
- `SEED=1000` : d'autres cas au hasard ; `CASES=5` : cinq fois plus.
- `PLUGIN_FILE=chemin` : tester une autre version de l'extension.
- `BROWSER=chemin` : navigateur à utiliser, s'il n'est pas trouvé.

Un seul fichier : `node --test regression/rename.test.js`. Un seul scénario, sur une seule version :
`node browser/run.js piles 2026.12`. Une capture d'écran est gardée dans `.cache/captures` quand une
étape s'interrompt.
