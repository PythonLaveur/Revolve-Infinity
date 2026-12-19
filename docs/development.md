# Développement

## Lancer le jeu

Le navigateur doit charger les ES modules via HTTP. Avec Node.js, lancer `npm start`; sans Node.js, exécuter `py -m http.server 8000` et visiter `http://localhost:8000/`. Ne pas ouvrir la page depuis le système de fichiers.

## Où modifier quoi

- Les valeurs de balance vont dans `stats/` et les constantes générales/carte dans `stats/constants/` et `stats/maps/`.
- Le comportement propre à un héros est sous `heroes/<id>/`; sa fiche de stats et sa description joueur restent sous `stats/heroes/<id>/`.
- Les règles partagées de combat et d'effets vont dans `combat/`; les règles de navigation/carte dans `map/`.
- Les monstres neutres sont séparés entre orchestration `jungle/`, comportement par espèce `jungle/minor_monsters/`, feuilles `stats/monsters/` et descriptions correspondantes.
- L'Académie, les ressources, les menus et le rendu de leurs mains ont chacun leur domaine (`academy/`, `resources/`, `menu/`).
- Les règles destinées au joueur vont dans `rules/`; les décisions techniques et guides de contribution dans `docs/`.

Une modification d'une règle de gameplay doit mettre à jour à la fois son code propriétaire et la fiche de `rules/` correspondante. Une valeur de balance ne doit pas être copiée depuis la feuille stats vers un autre module : importer la source unique.

## Vérification

Lancer `npm test` pour toutes les suites Node (`node:test`). Lancer `npm run test:jungle` pour le sous-ensemble des tests jungle et `npm run check` pour la vérification syntaxique du point d'entrée. Les tests couvrent les interfaces des domaines et les règles gameplay de non-régression; en ajouter lorsqu'une correction révèle une règle implicite ou une interaction entre systèmes.
