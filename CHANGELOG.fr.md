# Journal des modifications

🇬🇧 **[English version](CHANGELOG.md)**

## 2.0.8 — 26 décembre 2026

- **Cartes qui se chevauchent** dans un template à plusieurs cartes : la hauteur réglée dans un
  template placé parmi elles est maintenant un minimum, la carte grandit si son contenu est plus
  haut (défaut de la 2.0.7).
- Les **hauteurs décimales** (2,4 rangées, avec Bubble Card) sont respectées : elles étaient
  arrondies, et la carte débordait sur la suivante.

## 2.0.7 — 26 décembre 2026

### Enregistrement

- **Deux enregistrements au même moment** (deux onglets, deux administrateurs) : les
  cartes, les templates et la corbeille gardent les deux modifications, même si la connexion
  se coupe juste après (la dernière effaçait l'autre). Une question est posée si elles
  touchent la même carte.
- **Carte déplacée** dans une autre section ou une autre vue pendant qu'elle est ouverte
  ou qu'elle s'enregistre : elle est enregistrée à sa nouvelle place (un message disait
  qu'elle n'était plus là).
- **Carte supprimée** ou **modifiée** ailleurs pendant qu'elle est ouverte : une question
  propose de l'ajouter de nouveau, ou de réunir les deux changements, variable par variable
  et, dans une pile, carte par carte (rien n'était enregistré).
- **Section supprimée** ailleurs pendant qu'une de ses cartes est ouverte : la carte n'est plus
  mise dans une autre section du même genre, où elle pouvait remplacer une carte identique ;
  un message le dit.
- **Carte de l'en-tête d'une vue** : une autre carte mise là entre-temps n'est plus
  remplacée ; un message le dit.
- **↶ de Home Assistant** retire la carte qui vient d'être enregistrée, et rien d'autre (il
  fallait parfois plusieurs pressions, une carte refusée pouvait revenir, ou un changement
  fait ailleurs être effacé). Après un renommage, les cartes affichent encore leur template
  (*Template introuvable* s'affichait).
- **Carte native** ajoutée ou modifiée juste après une carte Declutter Plus : ce qui a
  changé ailleurs entre-temps est gardé (il était effacé, et la carte pouvait en remplacer
  une autre).
- **Annuler** pendant un enregistrement : *Enregistré* ne s'affiche qu'une fois la carte
  enregistrée (il s'affichait aussitôt, même si le serveur refusait ensuite).
- L'échec d'une modification demandée depuis une autre carte n'empêche plus d'enregistrer
  celle qui est ouverte.

### Templates

- **Renommer** : la question nomme les dashboards en mode YAML, qui ne peuvent pas être mis
  à jour, et les templates partagés qui en afficheront un autre du même nom.
- **Template renommé ailleurs** (autre onglet, autre administrateur) : une carte ouverte le
  suit et s'enregistre, vous pouvez continuer à le modifier, et un écran déjà ouvert
  (tablette) affiche encore ses cartes, sans attendre *Actualiser* (*Template introuvable*
  s'affichait, et rien n'était enregistré). Les pages restées ouvertes depuis une version
  d'avant doivent d'abord être rechargées.
- **Restaurer** un template supprimé depuis la carte ouverte : elle le retrouve, avec ses
  valeurs (il fallait le choisir de nouveau).
- **Créer un template** pendant une coupure de connexion, puis recommencer : il n'est créé
  qu'une fois, même s'il a été modifié ailleurs entre-temps (une erreur disait que son nom
  était pris, ou il était créé deux fois).
- Une variable citée seulement par la valeur qu'une carte donne à une autre garde sa valeur
  par défaut, et reste réglée quand vous changez de template (la carte affichait
  `[[variable]]`).
- La **hauteur** réglée dans un template est respectée quand il est placé parmi les cartes
  d'un autre template.
- Pop-up **Bubble Card** : ses cartes suivent un template renommé depuis l'une d'elles, même
  si l'ancien nom sert ensuite à un autre template (elles affichaient celui-ci).

## 2.0.6 — 26 décembre 2026

### Enregistrement

- **Connexion coupée** pendant un enregistrement : l'éditeur attend son retour,
  vérifie si la modification a été faite, et la fait sinon (une erreur s'affichait, et
  recommencer pouvait ajouter une carte, une section ou un template en double).
- **Enregistrer** ou **Annuler** cliqué pendant qu'une modification du template est
  encore en cours d'enregistrement : elle va à son terme, et les réglages de la carte
  sont gardés (ils pouvaient être perdus). Si elle échoue, la fenêtre reste ouverte avec
  le message ; si elle est déjà fermée, une notification le dit.
- **Autre carte ouverte** pendant ce temps : la fenêtre garde cette carte et ce que vous
  y tapez (la précédente pouvait prendre sa place).
- **Autre dashboard ouvert** : une modification en cours se termine dans le sien, et
  l'éditeur n'y propose que ses propres templates (ceux du dashboard précédent restaient
  dans la liste).
- **Dashboard modifié ailleurs** (autre onglet, autre administrateur) pendant que
  l'éditeur est ouvert : la carte est enregistrée à sa place, et le reste du dashboard est
  gardé (l'autre modification était effacée). Si cette carte a été supprimée, déplacée ou
  remplacée entre-temps, un message le dit et rien n'est enregistré.
- **Dashboard modifié avec Home Assistant** (carte ajoutée, déplacée ou supprimée) pendant
  qu'une carte s'enregistre, ou qu'un template est modifié ou renommé : les deux
  modifications sont gardées (l'une effaçait l'autre).
- **Carte rouverte** alors qu'elle s'enregistre encore : la fenêtre montre ses derniers
  réglages (les anciens revenaient, et Enregistrer les gardait). Un bouton de l'aperçu
  cliqué pendant ce temps est ignoré.
- **Ajouter au tableau de bord** depuis la page d'un appareil : ce qui a changé entre-temps
  dans ce dashboard est gardé.
- Carte Declutter Plus dans l'en-tête d'une vue : un enregistrement qui échoue est
  annoncé, même si la vue a été supprimée entre-temps.
- Ajouter une carte : **Enregistrer** ne fait plus revenir les templates 1.x supprimés,
  renommés ou déplacés depuis la même fenêtre.
- Un template modifié en même temps dans un autre onglet, ou par un autre
  administrateur, garde les deux modifications (la dernière effaçait l'autre). Si
  elles ne peuvent pas être réunies (même carte, template supprimé…), une question
  est posée avant d'enregistrer, et la version remplacée va dans la corbeille.
- Un template créé ailleurs entre-temps sous le même nom n'est plus écrasé sans
  question (création, renommage, duplication, import d'une section).
- **Sauvegarde automatique** : après un effacement du stockage, créer un template ne la
  remplace plus. Les templates perdus sont proposés même si d'autres ont été créés
  depuis, et vous choisissez de les restaurer ou de les abandonner. Elle n'est
  réécrite que si un template a changé, et non plus à chaque page ouverte.

### Cartes d'un template

- Plusieurs cartes Declutter Plus dans une pile : les boutons de l'aperçu agissent sur
  la bonne carte (ils changeaient, ou supprimaient, le template de la première).
- La **hauteur** choisie dans l'onglet *Mise en page* d'une carte du template est
  respectée, tout comme les **conditions de visibilité** d'une pile ou d'une grille.
- Retirer une carte pour n'en garder qu'une conserve la largeur variable, le titre et
  les conditions de visibilité (ils étaient perdus, et un titre variable pouvait
  abîmer le template).
- **Dupliquer** une carte du template garde ses variables (la copie prenait des
  valeurs fixes).
- Les cartes **Carte**, **Page web**, **Calendrier** et **Activité** ont la même hauteur
  dans un template que directement dans une section (elles étaient presque plates).
- La taille d'un template à une seule carte s'affiche, se change et se réinitialise
  dans l'onglet *Mise en page* de l'éditeur de sa carte ; copier cette carte garde
  sa taille.
- **Importer une section** garde la taille des cartes des anciens dashboards, et
  indique les cartes Declutter Plus qui n'ont pas été copiées. La touche *Retour* du
  téléphone ferme aussi sa fenêtre.
- Carte, ou liste de cartes, donnée par une variable : les boutons de l'aperçu disent
  quelle variable changer (ils pouvaient abîmer le template).
- Supprimer dans l'aperçu une carte déjà retirée ailleurs ne propose plus de
  supprimer tout le template.
- En mode YAML, copier une carte ou importer une section annonce le résultat.

### Création d'un template

- **Ajouter une carte** puis Annuler, ou passer par l'onglet *Visibilité*, revient à
  l'écran de création avec le nom et la description (« Template introuvable »
  s'affichait et la saisie était perdue).
- Enregistrer pendant l'import d'une section attend la fin de l'import (un template
  vide était créé).
- Si l'enregistrement ou l'import échoue, l'écran de création reste ouvert et le
  message dit pourquoi (l'écran se fermait, ou le message était vide).
- Ajouter une carte Declutter Plus dans un template en cours de création ne fait plus
  que ce template se contient lui-même.
- Deux templates créés dans la même pile sont enregistrés tous les deux.
- Carte collée : **Modifier**, **Dupliquer** et **Supprimer** fonctionnent dans
  l'aperçu, et **Enregistrer comme template** relie la carte au nouveau template en
  gardant ses conditions de visibilité (elle restait sans template).
- Carte dont le template a disparu : ouvrir **Créer un template** puis revenir en
  arrière ne la vide plus.
- **Choisir un template** : le bouton *Enregistrer* de Home Assistant est masqué, comme
  sur l'écran d'accueil.

### Variables

- Modifier un réglage lié à une variable sans valeur par défaut change seulement cette
  carte (toutes les cartes changeaient, ou la valeur était perdue). Si la valeur par
  défaut est un objet, ou cite une autre variable, le réglage reste lié lui aussi.
- Modifier un réglage lié à une variable qui sert aussi ailleurs dans le template :
  une question demande s'il faut changer sa valeur partout ou seulement pour ce
  réglage (le changement s'appliquait partout, ou était perdu, sans message).
- Si cette carte a sa propre valeur, un message indique que seule la valeur par
  défaut a changé.
- Retirer le réglage lié à une variable encore citée dans un texte ne fait plus
  perdre sa valeur par défaut (le texte affichait `[[variable]]`). De même quand vous
  saisissez `[[variable]]` à la place de sa valeur.
- Retirer ou couper une carte : les variables qui partent avec elle sont nommées.
- Les noms de variables avec un accent, un espace ou un point fonctionnent, comme avec
  decluttering-card.
- Une variable utilisée seulement dans `grid_options`, ou dans la valeur par défaut
  d'une autre, peut être réglée sur chaque carte, et une largeur saisie dans un champ
  texte est prise en compte.
- Une variable laissée vide exprès sur une carte le reste quand vous en changez une
  autre ; vider un champ lui redonne sa valeur par défaut.
- **Gérer les templates** montre toutes les variables, même celles sans valeur.

### Gérer les templates

- La fenêtre s'ouvre même sans aucun template, pour importer un fichier ou restaurer
  depuis la corbeille.
- Les templates dont le nom contient un accent, un espace ou un point (venus de
  decluttering-card) se modifient, s'exportent et se réimportent.
- **Renommer**, même plusieurs fois de suite, met aussi à jour les autres cartes de la
  pile, ou du dashboard pendant l'ajout d'une carte (Enregistrer leur redonnait l'ancien
  nom).
- **Renommer** ne change plus les cartes des dashboards qui ont leur propre template du
  même nom, et refuse un nouveau nom que l'un d'eux utilise déjà.
- **Renommer** ne modifie plus jamais `decluttering_templates` : si une carte Declutter
  Plus s'y trouve, un message l'indique.
- **Renommer** met aussi à jour les templates des autres bibliothèques (`library`) qui
  contiennent celui-ci. Si un dashboard n'a pas pu être mis à jour, ses cartes le sont
  quand vous enregistrez l'une d'elles.
- **Corbeille** : restaurer un par un les templates d'un gros import n'en fait plus
  disparaître. La version d'avant est aussi gardée quand un template est renommé et
  modifié en même temps, remplacé par un autre du même nom, ou changé entre-temps dans un
  autre onglet.
- **Importer un fichier** sous un nouveau nom : les templates du fichier qui contiennent
  celui-ci suivent. Si l'import s'arrête en route, le message dit ce qui a été importé.
- Un double clic sur **Renommer**, **Supprimer** ou **Restaurer** ne compte qu'une fois
  (la question s'affichait deux fois).
- **Utilisations** : les autres templates qui contiennent le template sont indiqués
  (il était annoncé comme inutilisé), et les cartes placées dans les options d'une
  stratégie de dashboard sont comptées. Celles qui affichent un autre template du même
  nom (autre bibliothèque, ou propre à leur dashboard) ne le sont plus. Les nombres sont
  recomptés après chaque modification (ils pouvaient dater de 30 secondes).
- Chaque template a sa miniature (il n'y en avait plus après le 24e).
- Un template sans carte (écrit à la main) est listé et peut être supprimé ; sa carte dit
  pourquoi rien ne s'affiche.
- La saisie n'est plus interrompue quand le comptage des utilisations se termine ou
  qu'un template change ailleurs.

### Templates 1.x et decluttering-card

- Un template 1.x modifié depuis son propre dashboard de stockage y reste (il
  disparaissait). De même s'il est utilisé ailleurs avec l'option `library`, y compris
  quand il est importé ou restauré.
- Un template 1.x supprimé est restauré dans le dashboard où il était.
- Un template 1.x modifié, déplacé ou renommé reste affiché par toutes les cartes de son
  dashboard, même celles qui nomment une autre bibliothèque.
- **Supprimer** un template 1.x ne supprime plus celui du même nom dans le stockage
  système.
- **Déplacer vers le nouveau stockage** : le résultat est annoncé, un déplacement
  interrompu peut être terminé, et les cartes du dashboard d'origine trouvent toujours
  leurs templates.
- **Restaurer** ou **Importer un fichier** quand un template 1.x du même nom est
  encore stocké dans ce dashboard : la version restaurée ou importée est bien
  utilisée (l'ancienne restait affichée), et l'ancienne va dans la corbeille. Si le
  stockage système en a un autre, différent, une question est posée avant de le remplacer.
  Si celui de ce dashboard doit y rester, le template restauré l'est pour les autres
  dashboards, et un message le dit.
- Créer un template pendant que l'ancien stockage est illisible ne masque plus les
  templates 1.x.
- Un template decluttering-card copié par **Déplacer** ou par une modification n'est plus
  reproposé, **Plus tard** ne le repropose qu'à la prochaine ouverture, et la proposition
  reste affichée si la copie échoue.
- Templates decluttering-card différents mais du même nom sur plusieurs dashboards : ils
  sont tous copiés, et une question est posée avant qu'une modification, un import ou une
  restauration ne change ce qu'affichent les cartes d'un autre dashboard. De même quand un
  template enregistré dans une bibliothèque 1.x (`library`) prendrait la place d'un autre
  sur son dashboard. Un nom choisi automatiquement évite ceux qui sont déjà pris ainsi.
- Proposition de copie acceptée depuis une carte qui a l'option `library` : les templates
  vont dans la bibliothèque principale, où les autres cartes les trouvent.
- Avec **Ne plus demander**, l'éditeur ne lit plus tous les dashboards à chaque
  ouverture.

### Bubble Card et card-mod

- Template modifié ou renommé depuis une carte d'une **pop-up Bubble Card** : toutes les
  cartes de la pop-up suivent quand vous l'enregistrez (elles affichaient « Template
  introuvable », ou l'ancien template revenait).
- **Annuler** pendant que la carte d'une pop-up s'enregistre ne ferme plus la pop-up, dont
  les autres changements étaient perdus.
- Une carte Declutter Plus garde son style **card-mod** quand vous modifiez son template
  depuis l'aperçu.

### Affichage

- Un template dont les variables se citent en chaîne, ou elles-mêmes, ne bloque plus la
  page : si le contenu est trop gros, un message le dit.
- Une carte personnalisée lente à se charger reçoit sa taille, et la section suit quand
  un template est redimensionné ailleurs.
- Un élément `picture-elements` a la bonne position dès le premier affichage.
- Dashboard en mode édition : une carte seule dans son template et masquée par ses
  conditions de visibilité est remplacée par « +1 autre(s) carte(s) masquée(s) »,
  comme dans une grille (elle restait affichée).
- *Ajouter une carte* › entité : un template n'est suggéré que si son sélecteur
  accepte l'entité (classe, intégration, liste).
- L'éditeur suit un changement de l'option `library` fait dans le code de la carte, et une
  bibliothèque nommée `trash` n'efface plus la corbeille.
- Fichier déclaré deux fois dans les ressources : une seule entrée dans *Ajouter une
  carte*, et un avertissement dans la console du navigateur.

## 2.0.5 — 25 décembre 2026

### Home Assistant 2026.11 et plus récent

- **Ajouter une carte** fonctionne à nouveau dans un template : le sélecteur de
  cartes ne s'ouvrait plus, et une carte ajoutée ensuite au dashboard pouvait être
  écrite dans le template.
- **Copier** une carte du template la copie vraiment (le message « Carte copiée »
  s'affichait pour rien), **Couper** fonctionne à nouveau, et **Coller**, nouveau
  dans Home Assistant, ajoute la carte copiée après celle choisie.
- Les miniatures de *Gérer les templates* affichent à nouveau toutes les cartes
  natives (bouton, jauge, Markdown… étaient vides).

### Éditeur de carte

- Fermer l'éditeur d'une carte du template avec Échap, un clic à côté ou le bouton
  Retour ramène à la carte Declutter Plus, comme **Annuler** (tout se fermait, et
  l'ancienne fenêtre pouvait réapparaître plus tard). Cela vaut aussi pour un
  template dans un template et dans une pop-up Bubble Card.
- Échap dans *Gérer les templates* ou *Importer une section* ne ferme plus que
  cette fenêtre (l'éditeur de carte se fermait aussi).
- Carte Declutter Plus placée dans une pile : modifier une carte du template après
  avoir changé une variable ne remplace plus toute la pile (les autres cartes
  étaient perdues), et y créer un template fonctionne.
- Une carte dont l'ajout a échoué (connexion coupée…) n'est plus ajoutée deux fois
  quand on réessaie ; l'erreur s'affiche aussi pour une carte suggérée.
- En mode YAML, **Enregistrer comme template** relie la carte au nouveau template.
- La carte collée (`paste`) est retirée de la configuration une fois le template
  créé par son nom.
- Supprimer la seule carte d'un template decluttering-card explique pourquoi c'est
  impossible (rien ne se passait).

### Variables

- Une variable posée sur une ligne de liste (carte entités, coup d'œil…) suit sa
  ligne quand une autre est ajoutée, retirée ou déplacée (elle passait à la ligne
  suivante). Si sa ligne est supprimée, un message donne le nom de la variable.
- Le libellé et le sélecteur d'une variable utilisée seulement dans
  `grid_options` ne sont plus perdus quand le template est modifié.
- Le titre d'un ancien template `vertical-stack` est conservé quand il est
  converti en grille.

### Gérer les templates

- **Corbeille** : un import ou une restauration garde toujours la version
  remplacée (elle était perdue si le template venait d'être modifié). Les 20
  dernières **opérations** sont gardées : un import qui remplace plus de 20
  templates n'en perd aucun.
- Si la corbeille ne peut pas être enregistrée, le template n'est ni modifié ni
  supprimé, et un message l'indique (il était supprimé sans copie).
- Modifier ou supprimer un template encore stocké dans un dashboard met sa version
  dans la corbeille, même si le stockage système en a un du même nom.
- **Restaurer** remet un template dans sa bibliothèque d'origine (option
  `library`), et non dans celle de la carte ouverte.
- **Importer un fichier** : enregistrer ensuite un template resté ouvert dans la
  liste n'efface plus la version importée.
- **Renommer** met à jour toutes les cartes des très grands dashboards (les
  dernières étaient oubliées, sans message). Les dashboards qui n'ont pas pu être
  mis à jour sont nommés, et rien n'est renommé si leur liste est illisible.
- **Utilisations** : un comptage impossible ou incomplet est signalé (il affichait
  0), et un dashboard par défaut personnalisé n'est plus compté deux fois.
- **Déplacer vers le nouveau stockage** (templates 1.x), relancé depuis un autre
  onglet, ne vide plus les templates déjà déplacés.

### Affichage

- Pendant une coupure de connexion, les cartes gardent les templates déjà lus. Si
  aucun n'a pu l'être, elles l'expliquent au lieu d'afficher « Template
  introuvable », puis se rétablissent seules.
- Les erreurs de connexion sont lisibles (« [object Object] » s'affichait).
- Un template qui se contient lui-même affiche un message (la page se bloquait).
- Une carte dont on change l'option `library` suit les modifications de sa
  nouvelle bibliothèque.

## 2.0.4 — 23 octobre 2026

### Corrections

- **Déplacer vers le nouveau stockage** (templates 1.x) ne supprime plus un
  dashboard ordinaire. Quand l'option `library` visait un dashboard contenant
  des templates 1.x, ce dashboard entier et ses vues étaient supprimés une fois
  la copie vérifiée. Le dashboard n'est désormais supprimé que s'il s'agit du
  dashboard de stockage créé par Declutter Plus 1.x (absent de la barre
  latérale, une seule vue avec uniquement les cartes générées) ; sinon, ou en
  cas de doute, seule la clé `declutter_plus_templates` est retirée. Merci à
  @frenck pour le signalement.
- Si rien n'a pu être retiré, le message ne conseille plus de supprimer le
  dashboard : il indique où restent les templates 1.x.

## 2.0.3 — 26 septembre 2026

### Nouveau dans Gérer les templates

- **Corbeille** : les 20 derniers templates supprimés et versions remplacées (la
  version d'avant chaque session de modifications) peuvent être restaurés.
  Commune à tous les administrateurs.
- **Dupliquer** un template (`<nom>_copy`).
- **Utilisé dans** : les dashboards et vues où un template est utilisé, avec des
  liens.
- **Renommer** met à jour les cartes Declutter Plus qui utilisent le template
  sur tous les dashboards et dans les autres templates (les cartes
  decluttering-card ne sont jamais modifiées) ; les dashboards qui n'ont pas pu
  être mis à jour sont signalés.
- **Exporter** un template ou tous dans un fichier JSON, et **Importer un
  fichier** (export Declutter Plus ou `decluttering_templates`), avec le choix de
  remplacer les templates existants ou de les importer sous un nouveau nom.

### Changements

- Dans l'aperçu de l'éditeur de carte, les cartes d'un template se
  réorganisent par glisser-déposer, comme dans une section (souris, ou appui
  long sur écran tactile). Les variables suivent leur carte.
- Détection des mises à jour : après une mise à jour dans HACS, l'éditeur
  affiche **Recharger** dès que la nouvelle version est installée (il compare la
  ressource Lovelace au fichier chargé). Le lien **Recharger sans cache** est
  retiré.

### Corrections

- Supprimer un template ne retire plus l'original decluttering-card du
  dashboard : les templates decluttering-card ne sont jamais modifiés. Un
  template présent uniquement dans decluttering-card ne peut plus être supprimé
  depuis Declutter Plus.
- L'aperçu se comporte comme une carte native : redimensionner un template à une
  seule carte fonctionne, la carte restante garde sa largeur quand on retire les
  autres, et une section importée garde la largeur et la visibilité de chaque
  carte (la première ne fixe plus la largeur de tout le template).
- Copier ou ajouter une carte ne laisse plus d'élément caché dans la page quand
  l'éditeur de cartes de Home Assistant ne peut pas être préparé.
- Les miniatures de templates affichées après défilement suivent maintenant
  l'état des entités comme les autres ; le cache des miniatures est limité.
- Enregistrer, Importer et les actions de l'aperçu sont désactivés pendant
  l'écriture d'un template (plus de double écriture sur un double clic).
- En mode YAML, une erreur d'enregistrement depuis l'aperçu s'affiche en
  notification Home Assistant (elle n'était pas affichée).
- Quand le stockage système est vidé depuis un autre onglet ou appareil, les
  onglets ouverts suivent (ils gardaient les anciens templates jusqu'au
  rechargement).
- Les templates decluttering-card déjà copiés sont mémorisés pour tous les
  administrateurs (données système) et non plus par utilisateur : un autre
  administrateur ne se voit plus reproposer la copie (doublons `_decluttering_2`).
- Un template `element` (picture-elements) ne garde plus les styles de position
  du template précédent quand on change de template.
- Les textes ne parlent plus de choix de stockage : les templates sont dans le
  stockage système.

### Performances

- Saisir le nom d'un template ne reconstruit plus toutes les cartes Declutter
  Plus du dashboard : seules les cartes concernées sont rafraîchies, et un
  enregistrement dans un dashboard ne redessine que les cartes modifiées.
- Le comptage des utilisations (confirmations) est réutilisé 30 secondes au lieu
  de relire tous les dashboards à chaque fois.

## 2.0.2 — 19 septembre 2026

### Corrections

- En mode YAML, l'éditeur de code affiche bien le code de la carte ouverte, puis
  à nouveau celui de la carte Declutter Plus au retour (il gardait l'ancien code).

## 2.0.1 — 19 septembre 2026

### Corrections

- En mode YAML de l'éditeur de carte, un clic sur une carte du template dans
  l'aperçu ouvre bien l'éditeur de cette carte, au lieu de l'erreur *no
  Declutter Plus editor*.

### Documentation

- Les README changent de langue avec des badges en haut de page.

## 2.0.0 — 17 septembre 2026

### Stockage dans les données système de Home Assistant

- Les templates sont désormais stockés uniquement dans les **données système de
  Home Assistant** (lisibles par tous les utilisateurs, écrites par les
  administrateurs, mises à jour en direct, incluses dans les sauvegardes Home
  Assistant), utilisables sur tous les dashboards. Plus de stockage à choisir ni
  de dashboard caché.
- Les templates encore stockés dans un dashboard continuent de fonctionner ;
  *Gérer les templates* propose **Déplacer vers le stockage système**, et les
  modifier les déplace aussi. Les templates decluttering-card ne sont jamais
  modifiés : ils sont copiés, et la copie est ensuite utilisée.
- **Déplacement depuis la 1.x, jamais automatique** : les templates de l'ancien
  dashboard caché continuent d'y fonctionner (lus et modifiés) aussi longtemps
  que vous le souhaitez. Les écrans d'accueil et *Gérer les templates* proposent
  **Déplacer vers le nouveau stockage** : les templates sont copiés, la copie est
  relue et vérifiée, et seulement ensuite l'ancien dashboard est supprimé
  (conservé, avec un message, si la vérification échoue).
- L'option `library` désigne désormais une bibliothèque de templates séparée.

### Éditeur guidé

- **Écran d'accueil** pour une nouvelle carte : ce que fait le plugin,
  **Créer un template**, **Utiliser un template existant**, **Gérer les
  templates**. L'aperçu ne propose ni *Ajouter une carte* ni *Importer une
  section* tant qu'aucun template n'est choisi ou créé.
- **Écran de création** : nom, description, et comment remplir le template. Dès que le nom est valide, des cartes s'ajoutent depuis l'aperçu
  (*Ajouter une carte*, *Importer une section*) ; la première carte crée le
  template. Pas de bouton de création séparé : le bouton **Enregistrer** de Home
  Assistant crée le template (même vide) et enregistre la carte. Coller une carte
  copiée ouvre cet écran avec la carte comme première carte.
- Le bouton **Enregistrer** de Home Assistant est masqué tant que la carte n'a pas
  de template (accueil, choix, gestion, nom pas encore valide) : ces écrans font
  office de menu.
- **Cette carte** : une carte existante n'affiche que le template qu'elle
  utilise et ses propres valeurs de variables, avec un bouton **Gérer mes
  templates** à côté du nom du template, et les liens **Changer de template** /
  **Gérer les templates**.
- **Gérer les templates**, dans une popup au-dessus de l'éditeur de la carte :
  tous les templates avec leur aperçu, leur nombre de cartes et d'utilisations ; renommer (avec avertissement pour les autres cartes),
  description, variables, supprimer (avec confirmation). Les modifications
  restent en brouillon et s'enregistrent avec un bouton **Enregistrer**, affiché
  seulement quand une valeur a changé.
- Les variables sont repliées par défaut et marquées *(facultatif)*, sur la carte
  et dans *Gérer les templates*.

### decluttering-card

- À chaque ouverture de l'éditeur par un administrateur, les
  `decluttering_templates` de tous les dashboards qui ne sont pas encore dans
  Declutter Plus sont proposés à la copie dans les templates partagés. Les
  originaux ne sont jamais modifiés.
- **Plus tard** redemande à la prochaine ouverture ; **Ne plus demander** arrête
  la proposition (enregistré dans les données utilisateur Home Assistant).
- Un nom déjà pris par un template différent reçoit le suffixe `_decluttering`.
- Les templates copiés sont mémorisés : ils ne sont plus proposés, même si la
  copie est modifiée ensuite, sauf si l'original decluttering-card change.

### Corrections

- **Copier** dans la barre d'édition d'une carte du template passe désormais par
  Home Assistant lui-même : la carte peut être collée tout de suite n'importe où
  dans Home Assistant (Home Assistant garde son presse-papiers de cartes en
  mémoire).

### Dashboard en mode édition

- Les cartes masquées hors mode édition (pop-ups Bubble Card fermées, cartes dont
  les conditions de visibilité ne sont pas remplies) ne sont plus affichées ; une
  petite mention indique combien sont masquées (« +3 autre(s) carte(s)
  masquée(s) »). L'aperçu de l'éditeur ne change pas.

### Mises à jour et cache

- Un numéro de build est affiché à côté de la version (bas de l'éditeur et
  console du navigateur), pour savoir quel fichier est chargé quand la version ne
  change pas.
- À l'ouverture de l'éditeur, le plugin relit son fichier en contournant le
  cache : si un build plus récent existe, il propose **Recharger**. Un lien
  **Recharger sans cache** est toujours disponible en bas de l'éditeur. Le
  rechargement retire aussi le fichier des caches du service worker ; sur certains
  appareils (application mobile), vider le cache de l'app peut rester nécessaire.

### Documentation

- README réécrit pour la 2.0.0, en indiquant clairement que tout se fait
  graphiquement, sans YAML à écrire.

## 1.8.2 — 13 septembre 2026

### Documentation

- README réécrit pour correspondre au plugin actuel (éditeur, suppression,
  variables facultatives, stockage, pop-ups Bubble Card, prérequis) ; retrait
  des fonctions qui n'existent plus (import decluttering-card en un clic, partir
  d'une carte du dashboard).
- Nouvelle illustration de l'éditeur actuel dans le README.
- Version minimale de Home Assistant fixée à **2026.6.0** dans `hacs.json` : le
  plugin s'appuie sur des fonctions d'édition des versions récentes.

## 1.8.1 — 13 septembre 2026

### Corrections

- Après la modification d'une carte du template, le bouton **Enregistrer** de
  l'éditeur Declutter Plus restait grisé (la modification étant déjà enregistrée
  dans le template, Home Assistant ne voyait rien à enregistrer). Il est
  désormais actif et enregistre normalement ; **Annuler** ferme toujours sans
  demander d'abandonner les modifications.

## 1.8.0 — 13 septembre 2026

### Protection des templates partagés

- Le dashboard de stockage est renommé **⚠ Declutter Plus – Templates (ne pas
  supprimer)** pour que l'avertissement apparaisse dans *Paramètres › Tableaux
  de bord*.
- Supprimer un dashboard qui stocke des templates Declutter Plus demande
  confirmation, avec le nombre de templates. Au mieux : uniquement dans un onglet
  où Declutter Plus est chargé.
- Les templates partagés sont sauvegardés automatiquement dans les données
  utilisateur Home Assistant de l'administrateur. Quand le dashboard de stockage
  est introuvable, l'éditeur propose **Restaurer les templates** (le dashboard
  est recréé et rempli).

### Performances

- Éditeur beaucoup plus léger : les miniatures des templates ne sont créées que
  lorsqu'elles sont visibles, réutilisées d'un rendu à l'autre et rafraîchies au
  plus une fois par minute au lieu d'à chaque changement d'état (mesuré : 300 → 0
  redessins de miniatures pour 100 changements d'état, 12 → 3 cartes créées pour
  3 rafraîchissements). L'éditeur ne se redessine plus quand les templates n'ont
  pas changé, et affiche au plus 24 miniatures.

## 1.7.0 — 13 septembre 2026

### Changements

- **Plus de variables automatiques** : ajouter une carte, importer une section ou
  coller une carte garde les valeurs telles quelles. Les variables sont
  facultatives et se créent à la demande avec **Rendre un réglage variable…**.
  Les variables existantes sont conservées ; les retirer avec ✕ si inutiles.
- L'éditeur s'ouvre avec le panneau **Template** déplié et **Variables** replié,
  et retient les panneaux ouverts ou fermés.

## 1.6.1 — 13 septembre 2026

### Corrections

- Les pop-ups Bubble Card d'un template se comportent comme dans une section :
  - dashboard en mode édition : affichées réduites (encart de Bubble) au lieu
    d'être masquées, le mode édition étant désormais transmis aux cartes du
    template ;
  - éditeur Declutter Plus : affichées en encart réduit (hash et indication) au
    lieu de la pop-up complète ; la pop-up complète n'apparaît que dans son
    propre éditeur, quand on modifie cette carte.

## 1.6.0 — 13 septembre 2026

- **Importer une section** : un nouveau bouton sous **Ajouter une carte** dans
  l'aperçu liste les sections du dashboard et copie toutes les cartes de celle
  choisie dans le template (ou crée un template portant le nom de la section), en
  gardant la largeur des cartes. L'entité de chaque carte devient une variable.
  La section d'origine n'est pas modifiée.

## 1.5.6 — 13 septembre 2026

### Corrections

- Ajouter une pop-up Bubble Card à un template masquait toute la carte Declutter
  Plus après enregistrement : une pop-up fermée masque le conteneur de carte le
  plus proche, qui était la carte Declutter Plus elle-même. Chaque carte d'un
  template a désormais son propre conteneur de carte Home Assistant (comme dans
  une section) : la pop-up ne masque que sa case. Les conditions `visibility`
  par carte fonctionnent aussi.
- Les templates partagés sont toujours relus depuis le stockage (plus de template
  périmé jusqu'au vidage du cache), et l'éditeur les recharge à chaque ouverture.
- La version chargée est affichée en bas de l'éditeur, pour repérer un ancien
  fichier gardé en cache par le navigateur.

## 1.5.5 — 13 septembre 2026

### Corrections

- Les templates stockés en `vertical-stack` dont des cartes ont une largeur
  (`grid_options.columns`) s'affichent désormais toujours en grille, dans
  l'éditeur comme sur les dashboards, sans devoir les modifier. Les piles sans
  largeur de carte (par exemple issues de decluttering-card) restent empilées.

## 1.5.4 — 13 septembre 2026

### Corrections

- Les cartes des templates créés en 1.3.0 (stockés en `vertical-stack`) restaient
  empilées même après avoir réglé leur largeur. Modifier ou redimensionner une
  de leurs cartes convertit désormais le template en grille : les largeurs
  s'appliquent.

## 1.5.3 — 13 septembre 2026

### Corrections

- Régression de la 1.5.1 : enregistrer, fermer ou annuler l'éditeur d'une carte
  fermait aussi l'éditeur Declutter Plus derrière. Il n'est désormais rouvert
  qu'une fois l'éditeur de carte complètement fermé par Home Assistant.

## 1.5.2 — 13 septembre 2026

### Corrections

- Régression de la 1.5.1 : dans un dashboard en sections, l'aperçu de l'éditeur
  perdait les barres d'édition par carte et le bouton « Ajouter une carte »
  (l'aperçu est rendu dans une section, prise à tort pour le dashboard).

## 1.5.1 — 13 septembre 2026

### Corrections

- Modifier une carte depuis l'aperçu pouvait ne rien faire (constaté sur
  mobile). L'éditeur de carte s'ouvre désormais directement avec les paramètres
  actuels de Home Assistant, sans la section fantôme dont il dépendait.
- L'ajout d'une carte ouvre directement le sélecteur de cartes si la section
  fantôme n'est pas disponible.
- Si l'éditeur ne peut pas s'ouvrir, une notification Home Assistant en donne la
  raison (le panneau de gauche peut être hors écran sur mobile).
- La détection de l'aperçu de l'éditeur est recalculée à chaque rendu.

## 1.5.0 — 13 septembre 2026

- Le dashboard de stockage partagé affiche désormais chaque template partagé :
  une section par template avec son nom, sa description et la carte rendue avec
  ses valeurs par défaut. Il est reconstruit à chaque modification des templates,
  et mis à jour quand un administrateur ouvre Declutter Plus (les dashboards
  existants vides se remplissent).

## 1.4.0 — 13 septembre 2026

### Nouveautés

- **Cartes côte à côte** : les templates à plusieurs cartes utilisent une grille
  de 12 colonnes, comme une section. Chaque carte prend sa largeur (taille par
  défaut, onglet *Mise en page* de son éditeur ou poignées de redimensionnement
  de la barre d'édition).
- Nouvelle carte `custom:declutter-plus-grid`, qui stocke les templates
  multi-cartes. Les templates existants en `vertical-stack` sont convertis dès
  qu'une carte est ajoutée, dupliquée, supprimée, modifiée ou redimensionnée
  (1.5.4).

### Corrections

- Modifier la deuxième carte d'un template ouvrait la première : le calque
  d'édition de la première carte recouvrait toutes les cartes.
- Sur le dashboard en mode édition, les cartes Declutter Plus affichaient le
  bouton « Ajouter une carte » et les barres d'édition par carte ; ils
  n'apparaissent plus que dans la popup d'édition de la carte.

## 1.3.0 — 13 septembre 2026

- **Plusieurs cartes par template** : **Ajouter une carte** reste désormais sous
  les cartes de l'aperçu et ajoute une carte au template affiché. Chaque carte a
  sa barre d'édition : modifier, dupliquer, copier, supprimer.
- Un template à plusieurs cartes est stocké en `vertical-stack` natif (toujours
  compatible decluttering-card) ; revenu à une seule carte, la pile est retirée.
- L'entité de chaque carte ajoutée devient une nouvelle variable (`entity_2`,
  `entity_3`…).
- Supprimer la dernière carte supprime le template.
- Confirmations plus claires : supprimer un template, ou en retirer une carte,
  indique qu'il s'agit d'un template Declutter Plus, où il est stocké et combien
  de cartes Declutter Plus l'utilisent sur l'ensemble des dashboards, car elles
  sont aussi concernées.

### Corrections

- Un template supprimé pouvait rester dans la galerie quand une autre copie du
  même nom existait (copie partagée et template decluttering-card d'origine) :
  la suppression retire désormais le nom de tous les stockages.
- Déplacer un template échoue maintenant avec une erreur, au lieu de laisser un
  doublon, si l'ancienne copie ne peut pas être retirée du dashboard.

## 1.2.0 — 13 septembre 2026

### Éditeur repensé, façon Bubble Card

- Le panneau de gauche ne contient plus que les réglages de la carte : galerie
  de templates, nom, stockage, description, valeurs et réglages des variables.
- Toutes les actions passent dans l'aperçu à droite :
  - **Ajouter une carte** ouvre la **popup du sélecteur de cartes** de Home
    Assistant, puis l'éditeur de la carte choisie ; l'enregistrement crée le
    template.
  - La carte affiche la **barre d'édition** de Home Assistant : le crayon ouvre
    l'éditeur de la carte (visuel ou code) et l'enregistrement met à jour le
    template ; le menu permet aussi de dupliquer, copier ou supprimer le
    template.
- Les templates importés (par exemple des templates Bubble Card issus de
  decluttering-card) se retravaillent désormais dans leur propre éditeur.
- Renommer un template ou changer son stockage s'applique immédiatement.

### Retiré

- Le panneau « Créer ou modifier un template » et l'éditeur de template séparé.

### Corrections

- Le presse-papiers de cartes de Home Assistant est aussi lu dans `sessionStorage`.

## 1.1.0 — 13 septembre 2026

### Nouveautés

- **Ajouter une carte** sous l'aperçu ouvre désormais le **sélecteur de cartes**
  de Home Assistant, puis **l'éditeur visuel de la carte choisie**, avec
  l'aperçu en direct à droite. On choisit quels réglages deviennent des
  variables (l'entité est proposée automatiquement).
- **Stockage par template** : *Ce dashboard* ou *Partagé* avec tous les
  dashboards. Le local est prioritaire à nom égal ; changer le stockage déplace
  le template.

### Changements

- « Bibliothèque » renommée **Stockage des templates**, avec une explication dans
  l'éditeur. Le dashboard caché de stockage s'intitule *Declutter Plus – Templates*.
- Le stockage partagé devient facultatif : on peut créer des templates sans lui.

### Corrections

- L'éditeur ne voyait pas le dashboard courant (templates decluttering-card
  locaux et liste « copier une carte de ce dashboard » vides).

## 1.0.0 — 13 septembre 2026

Première version.

- Templates de cartes, d'éléments d'image et de lignes d'entités.
- Bibliothèque partagée dans un dashboard dédié, rechargée en direct.
- Éditeur graphique : panneaux d'options repliables, galerie de templates avec
  miniatures en direct, formulaire de variables avec sélecteurs, éditeur YAML
  dont le brouillon s'affiche dans l'aperçu de Home Assistant, bouton
  **Ajouter une carte** sous l'aperçu.
- Coller une carte native copiée depuis *Ajouter une carte*, ou partir d'une
  carte du dashboard courant (`entity` devient `[[entity]]`).
- Compatibilité decluttering-card et import en un clic.
- Variables typées, défauts référençant d'autres variables, taille en vue sections.
- Suggestions de templates dans le sélecteur de cartes (Home Assistant 2026.6+).
- Anglais et français.
