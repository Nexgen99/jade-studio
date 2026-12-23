# Tests Playwright de Jade Studio

Depuis la racine du dépôt, avec Node.js 22 ou plus récent et Google Chrome installé, exécuter les commandes suivantes dans PowerShell.

```powershell
npm.cmd ci
npm.cmd test
```

Pour cibler un parcours, utiliser `npm.cmd test -- e2e/auth.spec.mjs --project=desktop-fr`. Les deux autres profils sont `mobile-en` et `mobile-es`. Ces profils simulent des écrans tactiles dans Chrome.

Les tests utilisent https://dev.jade-studio.ca sans serveur local. L’accueil, les scripts déployés et la redirection des visiteurs anonymes sont vérifiés en ligne. Le test membre charge la structure HTML du dépôt et simule les réponses de session et de sauvegarde en mémoire. Le test d’inscription intercepte les envois. Les courriels réels et la persistance Django nécessitent une validation distincte.

Ouvrir `playwright-report/index.html` après la commande pour consulter les résultats. Les captures d’échec et les rapports restent hors du dépôt.
