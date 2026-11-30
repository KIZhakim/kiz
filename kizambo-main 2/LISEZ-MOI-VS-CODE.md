# KIZAMBO dans Visual Studio Code

Prérequis : Visual Studio Code, Node.js (22 ou 24 recommandé) et npm. Décompressez le ZIP, puis ouvrez le dossier `kizambo-main` dans VS Code, celui qui contient `package.json`.

Dans le terminal intégré, exécutez une première fois :

```bash
npm ci --ignore-scripts --no-audit --no-fund
```

Puis lancez :

```bash
npm run dev -- --host 127.0.0.1 --port 5173 --strictPort
```

Ouvrez [KIZAMBO en local](http://127.0.0.1:5173/). Pour arrêter, utilisez `Ctrl+C` dans le terminal. Les mêmes commandes figurent sous **Terminal → Exécuter la tâche** dans VS Code. Pour vérifier ou compiler, lancez `npm run typecheck` et `npm run build`.

Aucun fichier de données d’élèves, ni licence de test, ni clé privée n’est livré. Cette version demande une licence KIZAMBO valide. Elle stocke les dossiers dans le navigateur du poste, pas dans le ZIP.

**Usage de test uniquement pour l’instant.** Les comptes individuels avec droits par rôle ne sont pas en place. La restauration d'une sauvegarde rétablit désormais élèves, notes et présences même sans disciplines, et indique le nombre d'éléments restaurés. Ces limitations n’ont pas été modifiées dans ce paquet.
