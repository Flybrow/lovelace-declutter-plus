# Declutter Plus

[![English](https://img.shields.io/badge/lang-English-lightgrey)](README.md) [![Français](https://img.shields.io/badge/lang-Fran%C3%A7ais-blue)](README.fr.md)

Templates de cartes Lovelace réutilisables pour Home Assistant — successeur
moderne et graphique de [decluttering-card](https://github.com/custom-cards/decluttering-card).

![Éditeur de la carte Declutter Plus](https://raw.githubusercontent.com/Flybrow/lovelace-declutter-plus/main/assets/editor.png)

## Fonctionnalités

- **Un template créé une fois, posé partout** : une carte Declutter Plus ne
  contient que le nom d'un template (et d'éventuelles valeurs de variables).
  Modifiez le template depuis n'importe quelle carte qui l'utilise : toutes
  suivent.
- **Éditeur guidé** : une nouvelle carte ouvre un écran d'accueil pour créer un
  template ou en utiliser un existant ; une carte existante n'affiche que ses
  propres réglages.
- **Tout se fait à la souris, sans écrire de YAML** : vous créez et modifiez vos
  templates avec les mêmes fenêtres et menus que pour n'importe quelle carte de
  Home Assistant, directement dans l'aperçu à droite. Aucune ligne de code
  n'est nécessaire.
  - **Ajouter une carte** : choisissez une carte dans la liste habituelle de
    Home Assistant, puis réglez-la avec ses menus. Toutes les cartes
    fonctionnent, y compris les cartes personnalisées comme Bubble Card.
  - **Importer une section** copie toutes les cartes et conteneurs d'une
    section, sauf ses cartes Declutter Plus.
  - Chaque carte du template a la barre d'édition de Home Assistant : modifier,
    dupliquer, copier, couper, supprimer (et coller à partir de Home Assistant
    2026.11). Faites glisser une carte pour réorganiser les cartes du template,
    comme dans une section.
- **Plusieurs cartes par template**, côte à côte sur une grille de 12 colonnes
  comme une section. La largeur et la hauteur se règlent dans l'onglet *Mise en
  page* de l'éditeur de chaque carte (pour un template à une seule carte, c'est la
  taille du template).
- Popup **Gérer les templates** : chaque template avec son aperçu, renommer (les
  cartes qui l'utilisent suivent sur tous les dashboards), dupliquer,
  description, variables, supprimer, où il est utilisé (liens vers les vues, autres
  templates), export / import, et une **corbeille** pour restaurer les templates
  supprimés ou modifiés.
- **Templates stockés dans les données système de Home Assistant** :
  utilisables sur tous les dashboards, plus de dashboard caché, inclus dans les
  sauvegardes Home Assistant, avec en plus une sauvegarde automatique.
- **Variables facultatives** avec de vrais sélecteurs (entité, icône, pièce…),
  pour réutiliser un template avec des valeurs différentes.
- **Pop-ups Bubble Card** masquées jusqu'à leur ouverture. Dans l'éditeur
  Declutter Plus, elles apparaissent sous forme d'encart réduit, et en entier
  seulement dans leur propre éditeur. Sur le dashboard en mode édition, les
  cartes masquées hors édition (pop-ups fermées, conditions de visibilité non
  remplies) sont écartées et résumées par une petite mention comme « +3 autre(s)
  carte(s) masquée(s) ».
- **Compatible** decluttering-card : syntaxe `[[variable]]`, `default`,
  `card` / `element`, et `decluttering_templates` existants.
- Anglais et français. Sans dépendance, sans build.

## Prérequis

- Home Assistant **2026.6** ou plus récent.
- Créer et modifier les templates demande un **administrateur** ; tous les
  utilisateurs peuvent les afficher.

## Installation

**HACS** : *HACS › ⋮ › Dépôts personnalisés* → `https://github.com/Flybrow/lovelace-declutter-plus`
(type *Dashboard*), installer, puis recharger le navigateur.

**Manuelle** : copier `declutter-plus.js` dans `/config/www/` et ajouter la
ressource `/local/declutter-plus.js` (type *Module JavaScript*).

La version et le numéro de build chargés s'affichent en bas de l'éditeur
Declutter Plus (et dans la console du navigateur). Après une mise à jour dans
HACS, l'éditeur affiche **Recharger** (équivalent de F5) dès que la nouvelle
version est installée.

## Démarrage

1. Modifier un dashboard › *Ajouter une carte* › **Declutter Plus**. L'écran
   d'accueil présente le plugin et propose deux choix.
2. **Créer un template** : lui donner un nom (lettres, chiffres, `_`, `-`) et une
   description facultative.
3. Dès que le nom est valide, le remplir depuis l'aperçu à droite : **Ajouter une
   carte** (sélecteur de cartes) ou **Importer une section** (toutes les cartes et
   conteneurs d'une section). Cliquer sur **Enregistrer** pour terminer : le
   template est créé, même vide, et la carte enregistrée. Modifier ensuite une
   carte avec son bouton d'édition dans l'aperçu.
4. Le réutiliser : ajouter une autre carte Declutter Plus et choisir
   **Utiliser un template existant**.

On peut aussi copier une carte (menu de la carte › *Copier*), puis choisir
**Declutter Plus : coller la carte copiée** dans *Ajouter une carte* : l'écran de
création s'ouvre et la carte copiée devient la première carte du nouveau
template.

**Les cartes d'origine ne sont jamais modifiées** : un template est une copie.
Supprimez vous-même les cartes d'origine si vous ne voulez garder que la version
Declutter Plus.

## Éditeur

| Écran | Quand | Contenu |
| --- | --- | --- |
| Accueil | nouvelle carte | explications, **Créer un template**, **Utiliser un template existant**, **Gérer les templates** ; propose de copier les templates decluttering-card ou 1.x trouvés |
| Nouveau template | depuis l'accueil | nom, description, comment remplir le template ; les cartes s'ajoutent depuis l'aperçu et **Enregistrer** crée le template |
| Choisir un template | depuis l'accueil ou **Changer de template** | galerie avec miniatures et recherche |
| Cette carte | carte existante | le template utilisé, un bouton **Gérer mes templates**, et **uniquement les valeurs des variables de cette carte** (bloc *Variables (facultatif)* replié) ; **Changer de template**, **Gérer les templates** |
| Gérer les templates | popup, depuis l'accueil ou Cette carte | tous les templates avec leur aperçu, leur nombre de cartes et d'utilisations : renommer, dupliquer, exporter, description, variables, où il est utilisé, supprimer ; **Tout exporter**, **Importer un fichier**, **Corbeille** ; **Déplacer vers le stockage système** pour les templates encore stockés dans un dashboard |

Dès qu'un template est choisi, ou qu'un nom valide est saisi sur l'écran de
création, l'aperçu à droite contient **Ajouter une carte**, **Importer une
section** et la barre d'édition de chaque carte ; faites glisser une carte pour
la déplacer (souris, ou appui long sur écran tactile). Sur les écrans d'accueil, de
choix et de gestion, rien n'y est proposé et le bouton **Enregistrer** de Home
Assistant est masqué : ces écrans font office de menu. Les modifications des
cartes d'un template sont enregistrées immédiatement ; dans *Gérer les
templates*, le nom, la description et les variables s'enregistrent avec le
bouton **Enregistrer**, qui apparaît quand une valeur a changé ; le bouton
*Enregistrer* de Home Assistant enregistre cette carte (choix du template et
valeurs des variables), après avoir attendu la fin d'une modification du template
encore en cours d'enregistrement.

Si un template change dans un autre onglet, ou par un autre administrateur, pendant
que vous le modifiez, les deux modifications sont réunies. Quand c'est impossible
(même carte, mêmes variables, template supprimé), une question est posée avant
d'enregistrer, et la version remplacée va dans la corbeille. Si le template y est renommé,
la carte ouverte prend le nouveau nom.

La carte est enregistrée à sa place dans la version actuelle du dashboard, même si celui-ci
a été modifié ailleurs ou si elle y a été déplacée entre-temps. Si elle y a été supprimée ou
modifiée, une question propose de l'ajouter de nouveau ou de réunir les deux changements ;
si le même réglage a changé des deux côtés, le vôtre est gardé.

Home Assistant remplace le dashboard, ou les templates, en entier : quand deux personnes
enregistrent au même moment, la dernière efface l'autre. L'éditeur vérifie donc pendant
quelques secondes que votre modification est toujours là, et la refait sinon ; gardez la page
ouverte pendant ce temps.

Si la connexion se coupe pendant un enregistrement, l'éditeur attend son retour,
vérifie si la modification a été faite, et la fait sinon. Au-delà de 15 secondes, un
message l'indique.

### Suppression

| Action | Effet |
| --- | --- |
| Supprimer la carte Declutter Plus du dashboard (menu de la carte) | Seule cette carte disparaît (Home Assistant propose *Annuler*). Le template est conservé. |
| Dans l'aperçu, supprimer ou couper une carte du template | La retire du template, **pour toutes les cartes qui l'utilisent** (confirmation). |
| Dans l'aperçu, supprimer la dernière carte, ou **Supprimer** dans *Gérer les templates* | Supprime le **template** (confirmation avec le nombre de cartes qui l'utilisent et les templates qui le contiennent). Il va dans la corbeille. Pour un template encore stocké dans ce dashboard, celui du même nom dans le stockage système est gardé. |

Renommer un template demande confirmation : les cartes Declutter Plus qui
l'utilisent passent au nouveau nom sur tous les dashboards (et dans les autres
templates, y compris ceux des autres bibliothèques). Les cartes decluttering-card et
les `decluttering_templates` ne sont jamais modifiés, ni les cartes d'un dashboard qui
a son propre template de ce nom (voir
[Mise à jour depuis la 1.x](#mise-à-jour-depuis-la-1x)). Un dashboard en mode YAML (la
question donne son nom), ou illisible à ce moment-là (un message le dit ensuite), ne peut pas
être mis à jour : une fois la page rechargée, ses cartes affichent *Template introuvable*
jusqu'à ce que le template soit à nouveau choisi.

### Corbeille

Le bloc **Corbeille**, en bas de *Gérer les templates*, garde les templates
supprimés et les versions remplacées des 20 dernières opérations. Un import qui
remplace plusieurs templates compte pour une seule opération.

- Plusieurs modifications rapprochées ne gardent que la version d'avant. La version
  remplacée est toujours gardée pour un import, une restauration, ou quand vous
  acceptez de remplacer un autre template ou une modification faite ailleurs.
- Si un template est renommé et modifié en même temps, sa version d'avant est gardée
  sous le nouveau nom.
- **Restaurer** remet un template dans sa bibliothèque d'origine, ou dans le
  dashboard où il était stocké (versions précédentes). Si un template de ce nom
  existe, il est remplacé après confirmation et la version actuelle va dans la
  corbeille. Un message indique quand ce dashboard garde son propre template de ce nom.
- Si la corbeille ne peut pas être enregistrée (connexion coupée…), le template
  n'est ni modifié ni supprimé, et un message l'indique.
- Elle est stockée dans les données système de Home Assistant, commune à tous les
  administrateurs. Au-delà d'environ 1 Mo, les versions les plus anciennes sont
  retirées plus tôt, sauf celles de la dernière opération.

### Export et import

- **Exporter** (un template) et **Tout exporter** téléchargent un fichier JSON
  (`declutter-plus-….json`), lisible aussi comme du YAML.
- **Importer un fichier** lit un export Declutter Plus, un objet JSON
  `{ "decluttering_templates": { … } }` ou un objet JSON `{ nom: template }`.
  Les entrées invalides sont ignorées. Pour les noms qui existent déjà avec un
  contenu différent, vous choisissez : les remplacer (les versions actuelles vont
  dans la corbeille) ou les importer sous un nouveau nom (suffixe `_import`), que
  suivent les templates du fichier qui les contiennent.
- **Dupliquer** crée une copie nommée `<nom>_copy`.

## Variables

Les variables sont **facultatives**. Sans elles, un template affiche toujours
les mêmes cartes. Elles servent à réutiliser un template avec des valeurs
différentes, par exemple une carte par pièce où seuls l'entité et le nom
changent.

- Dans *Gérer les templates › Modifier*, **Rendre un réglage variable…**
  transforme un réglage des cartes du template en variable ; sa valeur actuelle
  devient la valeur par défaut. ✕ retire une variable.
- Chaque carte Declutter Plus règle ses propres valeurs dans *Cette carte*, dans
  le bloc *Variables (facultatif)*, replié par défaut.
- Dans l'éditeur d'une carte du template, un réglage lié à une variable montre sa
  valeur par défaut, et c'est elle que vous modifiez. Si la variable sert aussi
  ailleurs dans le template, une question demande s'il faut changer la valeur partout
  ou seulement pour ce réglage, qui n'est alors plus lié à la variable. Sans valeur
  par défaut, c'est la valeur de cette carte Declutter Plus qui change.
- Les variables suivent leur réglage, même si les lignes d'une liste changent de
  place, et une carte dupliquée garde les siennes. Une variable qui ne sert plus,
  parce que son réglage ou sa carte a été supprimé, est retirée et un message donne
  son nom.

## Stockage des templates

Les templates sont stockés dans les **données système de Home Assistant**
(`.storage/frontend.system_data`) : utilisables sur tous les dashboards, lus une
fois au chargement de la page puis mis à jour en direct, et inclus dans les
sauvegardes Home Assistant. Il n'y a pas de stockage à choisir.

- Les templates sont aussi **sauvegardés automatiquement** dans les données
  utilisateur de l'administrateur. S'ils étaient effacés, l'éditeur propose
  **Restaurer les templates**, même si d'autres ont été créés depuis.
- Les templates supprimés et les versions remplacées vont dans la **corbeille**
  (données système aussi), restaurables depuis *Gérer les templates* (voir
  [Corbeille](#corbeille)).
- **Les templates encore stockés dans un dashboard** (versions précédentes)
  continuent de fonctionner. Dans *Gérer les templates*, **Déplacer vers le
  stockage système** les range au bon endroit ; les modifier les déplace aussi. Ils
  restent où ils sont si des cartes les utilisent avec l'option `library`, ou si un
  dashboard illisible empêche de le vérifier.
- **Les templates decluttering-card** (`decluttering_templates`) ne sont jamais
  modifiés : les déplacer ou les modifier les copie dans le stockage système, et
  la copie est ensuite utilisée. Si des cartes d'un autre dashboard affichent un
  template decluttering-card du même nom mais différent, une question est posée avant,
  car elles afficheraient la copie. De même quand un template est créé, renommé, importé
  ou restauré sous ce nom. Un template présent uniquement dans decluttering-card ne peut
  pas être supprimé depuis Declutter Plus.

### Mise à jour depuis la 1.x

Les versions 1.x stockaient les templates dans un dashboard caché. Rien n'est
converti automatiquement : ces templates continuent de fonctionner depuis ce
dashboard (et restent modifiables) aussi longtemps que vous le souhaitez.

Quand vous êtes prêt, l'écran d'accueil et *Gérer les templates* proposent
**Déplacer vers le nouveau stockage**. Les templates sont copiés dans les données
système de Home Assistant, la copie est relue et vérifiée, et seulement ensuite
l'ancien stockage est retiré. Si la vérification échoue, rien n'est retiré et un
message vous l'indique.

- Le dashboard n'est supprimé que s'il s'agit du dashboard de stockage créé par
  Declutter Plus 1.x (absent de la barre latérale, une seule vue, qui ne contient
  que les cartes générées).
- Sinon, par exemple quand l'option `library` vise un dashboard ordinaire, seule
  la clé `declutter_plus_templates` est retirée : le dashboard et ses vues sont
  conservés, et ses cartes qui utilisaient ces templates reçoivent l'option
  `library`.
- Si le déplacement est interrompu (connexion coupée…), **Terminer le déplacement**
  s'affiche au même endroit.
- Tant qu'un dashboard a son propre template, ses cartes affichent celui-là, et non
  celui du même nom dans le stockage système.

## Options de la carte

| Option | Type | Défaut | Description |
| --- | --- | --- | --- |
| `template` | texte | — | Nom du template |
| `variables` | objet ou liste | `{}` | Valeurs des variables (liste compatible decluttering) |
| `library` | texte | `declutter-plus` | Nom d'une bibliothèque de templates séparée (clé `declutter_plus_<nom>` des données système) |
| `paste` | config de carte | — | Posé par l'entrée « coller », retiré à la création du template |

```yaml
type: custom:declutter-plus-card
template: light_tile
variables:
  entity: light.cuisine
```

Aussi disponibles : `custom:declutter-plus-element` (picture-elements),
`custom:declutter-plus-row` (lignes de carte entités) et
`custom:declutter-plus-grid` (la grille de 12 colonnes des templates : liste
`cards:`, `title:` facultatif, largeur et hauteur données par les `grid_options` de
chaque carte).

## Format des templates

Les templates sont dans la clé `declutter_plus` des données système
(`{ version: 1, templates: { nom: template }, writes: […], renames: […] }`, où
`writes` numérote les dernières écritures et `renames` note les renommages qu'elles
ont faits, pour les autres pages ouvertes) ; ceux des versions précédentes stockés
dans un dashboard sont sous `declutter_plus_templates` dans sa configuration. Chaque
template a le format ci-dessous (le même dans les exports) ; l'éditeur l'écrit pour
vous :

```yaml
declutter_plus_templates:
  light_tile:
    description: Tuile avec variateur
    default:                # optionnel : valeurs par défaut des variables
      entity: light.cuisine
      name: "[[entity]]"    # un défaut peut utiliser une autre variable
    fields:                 # optionnel : sélecteurs de l'éditeur
      entity:
        label: Lumière
        selector:
          entity:
            domain: light
    grid_options:           # optionnel : taille de la carte Declutter Plus
      columns: 6
    card:                   # ou `element:` / `row:`
      type: custom:declutter-plus-grid
      cards:
        - type: tile
          entity: "[[entity]]"
          name: "[[name]]"
          grid_options:
            columns: 6      # et `rows` pour la hauteur
```

- Une valeur égale à `"[[var]]"` est remplacée par la valeur brute (liste,
  objet, nombre, booléen) ; dans un texte, elle est insérée comme texte.
- Une variable peut avoir n'importe quel nom sans crochet : accents, espaces et
  points sont acceptés, comme avec decluttering-card.
- Une valeur par défaut peut citer d'autres variables, mais pas elle-même : elle
  s'affiche alors telle quelle.
- Sans `fields`, le sélecteur est deviné (`entity`, `icon`, `area`, booléens,
  nombres, objets → YAML).
- Les anciens templates multi-cartes stockés en `vertical-stack` s'affichent en
  grille dès qu'une carte a une largeur, et sont convertis quand une carte est
  ajoutée, modifiée ou supprimée. Leur titre est conservé.
- Un template peut contenir des cartes Declutter Plus qui utilisent d'autres
  templates, mais pas lui-même : la carte affiche alors un message.
- Un template sans `card`, `element` ni `row` est signalé comme illisible ; *Gérer les
  templates* permet de le supprimer.
- Un template avec sélecteur d'entité est suggéré dans le sélecteur de cartes de
  Home Assistant quand on choisit une entité compatible.

## Migration depuis decluttering-card

**Proposition automatique** : à chaque ouverture de l'éditeur Declutter Plus par
un administrateur, le plugin recherche des `decluttering_templates` dans tous les
dashboards. S'il en trouve qui ne sont pas encore dans Declutter Plus, il propose
de les **Copier dans Declutter Plus** (stockage système, bibliothèque principale même si
la carte ouverte a l'option `library`).

- Rien n'est modifié côté decluttering-card : ses templates et ses cartes
  continuent de fonctionner. Supprimez-les vous-même si vous le souhaitez.
- Un template dont le nom existe déjà dans Declutter Plus avec un contenu
  différent, ou qui n'est pas le même selon les dashboards, est copié avec le suffixe
  `_decluttering`.
- Les templates déjà copiés ne sont plus proposés, même si vous modifiez la
  copie, sauf si l'original decluttering-card change. Cette mémoire est commune
  à tous les administrateurs (données système de Home Assistant).
- **Plus tard** redemandera à la prochaine ouverture ; cochez **Ne plus
  demander** pour arrêter la proposition (enregistré dans vos données
  utilisateur Home Assistant, sur tous vos appareils).
- Pour utiliser une copie, ajoutez une carte Declutter Plus et choisissez le
  template.

Les templates restés dans les `decluttering_templates` d'un dashboard sont aussi
lisibles directement par les cartes Declutter Plus de ce dashboard (affichés
comme *Ce dashboard (decluttering-card)*).
