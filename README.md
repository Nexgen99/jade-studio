# Jade Studio

Jade Studio est une plateforme de marketing de réseau qui réunit vos partenaires, contacts, tunnels de vente et campagnes courriel dans un même espace. L’interface est disponible en français, en anglais et en espagnol.

**Distribution 0.1.4.** Cette édition réunit le site et ses deux guides Markdown. Pour déployer le ZIP sur un VPS Ubuntu, suivez le [guide d’installation](INSTALLATION.md).

## Du visiteur au membre

L’accueil public présente d’abord le réseau MLM, puis les outils de marketing. « S’abonner » et « Se connecter » ouvrent une fenêtre à deux onglets au-dessus de la page. L’inscription demande un prénom, un courriel et un mot de passe confirmé d’au moins 12 caractères. Le nom de famille est facultatif.

Après l’inscription, un panneau invite le membre à ouvrir le lien reçu par courriel. Le même panneau apparaît lors d’une tentative de connexion avant confirmation. Après validation, le membre peut accéder à son tableau de bord. « Mot de passe oublié ? » lance la récupération par courriel. « Se déconnecter » ramène à l’accueil.

## Fonctions disponibles

| Rubrique | Ce que le membre peut faire |
|---|---|
| Mon réseau | Ajouter ou modifier un partenaire, son parrain et son niveau. |
| Commissions | Consigner un montant en dollars canadiens, un partenaire et un statut. |
| Contacts | Tenir une liste de noms, de courriels et de statuts. |
| Tunnels de vente | Décrire les étapes d’un parcours de vente et son état. |
| Campagnes e-mail | Préparer le nom, l’objet et le statut de chaque campagne. |

Les indicateurs du tableau de bord sont actuellement fixés à zéro. Les listes permettent la saisie manuelle. Le calcul des commissions, le versement de paiements, l’envoi de campagnes marketing et la publication de pages de vente restent à développer.

## Comptes et stockage

Supabase Auth gère les comptes et les sessions. Les **fiches métier** sont enregistrées dans le stockage local du navigateur, par domaine et identité connectée. Se connecter sur un autre appareil donne accès au compte, mais les fiches du premier appareil restent sur celui-ci. Effacer les données du site peut supprimer ces fiches.

Depuis la version 0.0.9, les nouvelles connexions utilisent Supabase. Les anciens comptes SQLite nécessitent une migration distincte.

## Organisation du ZIP

- `public/` contient le site statique, les traductions et le client Supabase. Aucun outil de compilation n’est requis.
- `install.sh` copie les fichiers web vers `/var/www/fm-tools.dev/public`.
- `INSTALLATION.md` décrit le transfert, Nginx, HTTPS, Supabase et la vérification du déploiement. `INSTALLATION.txt` fournit un rappel court.
- `documentation/` contient le manuel historique 0.1.2 en PDF et Word. La 0.1.3 a déplacé la section MLM avant les outils de marketing. La 0.1.4 ajoute les guides Markdown.

Le pied de page indique la version installée. Chaque nouveau ZIP incrémente la version, avec passage de 0.0.9 à 0.1.0, puis de 0.9.9 à 1.0.0.
