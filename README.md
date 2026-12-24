<p align="center">
  <img src="favicon.svg" width="88" height="88" alt="Logo de Jade Studio">
</p>

<h1 align="center">Jade Studio</h1>

<p align="center">
  Préparez le lancement d’un webinaire ou d’une formation,<br>
  organisez vos campagnes et simulez les commissions de votre réseau d’affiliés.
</p>

<p align="center">
  <a href="https://dev.jade-studio.ca"><strong>Essayer sur le site de développement</strong></a> ·
  <a href="https://github.com/Nexgen99/jade-studio/wiki">Guides du wiki</a> ·
  <a href="FAQ.md">Questions fréquentes</a>
</p>

## Que pouvez-vous faire avec Jade Studio ?

| Votre objectif | Ce que vous pouvez faire aujourd’hui |
| --- | --- |
| [Préparer une offre](#vente-et-affiliation) | Créer une fiche de produit numérique et reprendre ses informations dans une publicité. |
| [Organiser une campagne](#marketing) | Planifier les publications de la semaine, rechercher et noter des groupes Facebook, classer les tags, créer un lien UTM et télécharger son code QR. |
| [Animer une communauté](#communauté) | Préparer des messages, des invitations et des réponses à copier, puis tenir un carnet privé d’entraide. |
| [Suivre un réseau d’affiliés](#vente-et-affiliation) | Associer manuellement une vente à un code d’affilié et comparer des plans de rémunération sur un à cinq niveaux. |
| [Organiser sa journée](#espace-personnel) | Consulter l’horaire, cocher les tâches et choisir l’outil à ouvrir après la connexion. |

**Sans compte**, vous pouvez [rédiger une annonce](https://dev.jade-studio.ca/#offre), [créer un lien de campagne](https://dev.jade-studio.ca/#campagne) ou [simuler des commissions](https://dev.jade-studio.ca/#affiliation).

**Avec un compte**, retrouvez vos fiches et vos campagnes dans votre espace membre. La diffusion sur les réseaux sociaux reste manuelle. Jade Studio ne traite pas les paiements et ne verse pas les commissions.

![Tableau de bord avec agenda hebdomadaire, tâches et raccourcis](docs/tableau-de-bord.png)

*Aperçu de l’espace membre avec des données fictives. Depuis cette capture, « Publication hebdomadaire » est devenu « Gestionnaire de publications multiréseaux » et le menu est personnalisable.*

## Sommaire

- [État du projet](#état-du-projet)
- [Démarrage rapide](#démarrage-rapide)
- [Un parcours concret](#un-parcours-concret)
- [Outils publics](#outils-publics)
- [Espace membre](#espace-membre)
- [Langues](#langues)
- [Comptes et stockage](#comptes-et-stockage)
- [Limites actuelles](#limites-actuelles)
- [Repères techniques](#repères-techniques)
- [Liens utiles](#liens-utiles)

## État du projet

Jade Studio est en développement. Chaque composant a sa propre version.

| Composant | Version |
| --- | --- |
| Site | 0.0.4 |
| Extension Jade Studio pour Chrome | [0.0.15](https://dev.jade-studio.ca/Jade-Studio-0.0.15.zip) |
| Module Groupes Facebook de l’extension | 0.0.10 |
| Module Liaison Facebook de l’extension | 0.0.7 |

| Adresse | Contenu |
| --- | --- |
| [dev.jade-studio.ca](https://dev.jade-studio.ca) | Version active de développement, décrite dans ce document |
| [jade-studio.ca](https://jade-studio.ca) | Site de production, qui affiche « Bientôt en ligne » |

Le dossier `/accueil/` contient un ancien aperçu en français. Il est indépendant de la version active et ne sert pas de référence pour cette documentation.

## Démarrage rapide

### Sans compte

1. Ouvrez [dev.jade-studio.ca](https://dev.jade-studio.ca).
2. Choisissez une carte dans la section « Les outils ».
3. Créez un lien UTM, préparez une annonce ou simulez des commissions.

### Avec un compte

1. Cliquez sur « Inscription », puis remplissez le formulaire.
2. Ouvrez le courriel de confirmation dans les 24 heures et suivez son lien.
3. Sur le site, cliquez sur « Confirmer mon adresse ».
4. Connectez-vous pour accéder au tableau de bord.

En cas de difficulté, consultez les rubriques [Compte et connexion](FAQ.md#compte-et-connexion) et [Dépannage](FAQ.md#dépannage) de la FAQ.

## Un parcours concret

Voici comment préparer la promotion d’une formation à 100 $ depuis l’espace membre.

1. Dans **Mes produits**, ajoutez la formation, son prix et son lien.
2. Dans **Liens UTM et QR**, créez un lien avec la source `instagram` et le canal `social`.
3. Depuis ce lien, cliquez sur **Créateur de publicités**. Le lien de campagne est repris dans l’annonce, qu’il reste à compléter.
4. Dans la colonne du jour choisi, ouvrez **Options**, cliquez sur **Gestionnaire de publications multiréseaux** et choisissez une date.
5. Le jour venu, copiez le texte et publiez-le vous-même. Passez ensuite la fiche à l’état « Publiée ».
6. Depuis la fiche produit, ouvrez **Plans de rémunération**. Avec les taux proposés de 20 %, 5 % et 2 %, il reste 73 $ au vendeur avant taxes et frais.
7. Après une vente, inscrivez-la dans **Ventes** avec sa référence de commande.

## Outils publics

Ces trois outils sont accessibles depuis l’accueil, sans inscription.

| Outil | Utilité | Aide |
| --- | --- | --- |
| [Générateur de liens UTM](https://dev.jade-studio.ca/#campagne) | Ajouter la source, le canal et la campagne à l’adresse d’une page | [Voir](FAQ.md#générateur-de-liens-utm) |
| [Préparer une annonce](https://dev.jade-studio.ca/#offre) | Composer un court texte avec le format, le titre, le prix et le lien du produit | [Voir](FAQ.md#préparer-une-annonce) |
| [Simuler les commissions](https://dev.jade-studio.ca/#affiliation) | Répartir le montant d’une vente sur un à cinq niveaux d’affiliation | [Voir](FAQ.md#simuler-les-commissions) |

## Espace membre

Le tableau de bord réunit l’agenda, les tâches, quatre compteurs et l’accès aux outils. Le raccourci <kbd>Ctrl</kbd> + <kbd>K</kbd>, ou <kbd>⌘</kbd> + <kbd>K</kbd> sur Mac, ouvre la recherche d’outils. **Personnaliser le menu** permet de déplacer les outils et les sections. L’ordre choisi reste dans le navigateur utilisé.

### Espace personnel

Le menu du compte affiche **Administration** uniquement pour les administrateurs. Le répertoire en lecture seule permet de rechercher un compte par prénom ou courriel, de filtrer les rôles et les états, puis de consulter les dates d’inscription et de dernière connexion.

Cliquez sur votre prénom ou votre initiale en haut à droite. **Profil** affiche votre prénom et le nombre de tâches, de publications et de produits enregistrés. **Paramètres** permet de choisir la page de démarrage sur ce navigateur. **Déconnexion** ferme votre session.

| Outil | Utilité | Aide |
| --- | --- | --- |
| Tableau de bord | Voir l’essentiel et accéder rapidement aux outils | [Voir](FAQ.md#tableau-de-bord) |
| Mes tâches | Ajouter, modifier, cocher et supprimer des tâches | [Voir](FAQ.md#mes-tâches) |
| Horaire | Noter des activités et les consulter par semaine avec les publications datées | [Voir](FAQ.md#horaire) |

### Marketing

**Groupes Facebook** recherche des groupes par mot-clé à l’aide de l’extension Chrome, jusqu’à 1 000 par scan. Les 273 premiers sont répartis sur la semaine et les suivants vont en réserve. Une note sur 100 combine le potentiel du groupe et vos résultats. Le scan a été vérifié par simulation et un essai réel complet sur Facebook reste à faire. Consultez le [guide illustré](FAQ.md#groupes-facebook).

**Liaison Facebook** affiche l’état de la session, vos profils et vos Pages. Un clic sur un nom [change de profil Facebook](FAQ.md#comment-changer-de-profil-facebook-). Cette fonction a été testée par simulation, sans changement de profil réel.

Dans **Liens UTM et QR**, enregistrez une campagne puis sélectionnez **Créer un lien court**. Donnez un nom à la publication et, si nécessaire, choisissez un produit, un affilié, un code personnalisé et une date d’expiration. Conservez le code affilié du vendeur dans l’adresse de destination. Le choix d’un affilié sert au classement interne.

Partagez le lien ou le QR de la section **Suivi des publications**. Créez un lien par diffusion pour comparer les clics par source, campagne, publication, produit ou affilié. Cliquez sur une barre pour afficher le détail. Un repartage reste attribué au lien d’origine. Les clics peuvent inclure des robots et ne confirment ni une visite unique ni une vente.

Un lien court conserve la destination choisie à sa création. Pour arrêter les redirections, désactivez-le dans la liste des liens courts.

| Outil | Utilité | Aide |
| --- | --- | --- |
| Créateur de publicités | Préparer une image, un texte et un profil par jour, du lundi au dimanche | [Voir](FAQ.md#créateur-de-publicités) |
| Gestionnaire de publications multiréseaux | Planifier des textes et suivre leur état, avec répétition possible sur quatre semaines | [Voir](FAQ.md#gestionnaire-de-publications-multiréseaux) |
| Groupes Facebook | Rechercher, noter et répartir des groupes sur la semaine | [Voir](FAQ.md#groupes-facebook) |
| Tags | Classer des mots-clés et copier ceux qui sont affichés | [Voir](FAQ.md#tags) |
| Liens UTM et QR | Enregistrer des liens de campagne et télécharger leur code QR | [Voir](FAQ.md#liens-utm-et-qr) |

### Communauté

| Outil | Utilité | Aide |
| --- | --- | --- |
| Messages | Rédiger des messages personnalisés à copier | [Voir](FAQ.md#messages) |
| Invitations | Préparer des invitations et noter leur état | [Voir](FAQ.md#invitations) |
| Commentaires | Conserver des commentaires et des réponses | [Voir](FAQ.md#commentaires) |
| Entraide | Tenir un carnet privé de demandes, de réponses et de résolutions | [Voir](FAQ.md#entraide) |

### Vente et affiliation

| Outil | Utilité | Aide |
| --- | --- | --- |
| Mes produits | Préparer des fiches, puis les reprendre dans une annonce ou une simulation | [Voir](FAQ.md#mes-produits) |
| Ventes | Inscrire des commandes et consulter les totaux sur 7, 30 ou 90 jours | [Voir](FAQ.md#ventes) |
| Mon réseau | Tenir un répertoire d’affiliés et associer les ventes à leur code | [Voir](FAQ.md#mon-réseau) |
| Plans de rémunération | Enregistrer des simulations de commissions sur un à cinq niveaux | [Voir](FAQ.md#plans-de-rémunération) |

## Langues

L’interface est offerte en français, en anglais et en espagnol. Elle suit la langue principale du navigateur et utilise l’anglais pour toute autre langue. La version active n’a pas de sélecteur de langue.

Les courriels de confirmation et de réinitialisation existent aussi dans ces trois langues. Les textes que vous saisissez ne sont pas traduits.

## Comptes et stockage

- **Sans compte**, le brouillon d’annonce enregistré reste dans le navigateur. Les liens UTM et les simulations publiques ne sont pas conservés.
- **Avec un compte**, les éléments de l’espace membre sont enregistrés sur le serveur et associés à ce compte.
- Le brouillon public peut être importé dans le Créateur de publicités depuis le même navigateur.
- Un nouveau mot de passe doit compter au moins 12 caractères, dont une majuscule et un caractère spécial.
- Le lien de confirmation est valable 24 heures et le lien de réinitialisation 20 minutes.

Pour en savoir plus, consultez la rubrique [Données et stockage](FAQ.md#données-et-stockage).

## Limites actuelles

- Aucun paiement, versement de commission ou envoi de produit n’est effectué.
- Les outils marketing ne publient et n’envoient aucun contenu automatiquement. Les courriels de confirmation et de réinitialisation de compte sont envoyés par le site.
- Les données d’un compte ne sont pas partagées entre membres.
- Les ventes et les affiliés sont saisis à la main. Un clic sur un lien UTM ne crée ni vente ni commission.
- Les visiteurs uniques et les ventes issues des liens courts ne sont pas mesurés.
- L’Horaire n’envoie pas de rappel et ne se synchronise pas avec un agenda externe.
- L’interface ne propose ni exportation globale des données, ni suppression du compte.

## Repères techniques

L’interface active utilise du HTML, du CSS et du JavaScript sans étape de compilation. Les éléments serveur présents sont écrits en Python pour Django.

| Fichier ou dossier | Rôle |
| --- | --- |
| `index.html`, `style.css`, `tools.css` | Structure et présentation de l’accueil |
| `app-004.js` | Textes de l’accueil en trois langues |
| `tools.js` | Outils publics |
| `auth.js` | Inscription, connexion, confirmation et réinitialisation |
| `language.js` | Détection de la langue du navigateur |
| `dashboard.html`, `member/` | Interface de l’espace membre |
| `extension-jade/` | Extension Chrome et ses modules Groupes Facebook et Liaison Facebook |
| `server/` | Mots de passe, sauvegarde de l’espace membre, suivi des liens courts et répertoire d’administration |
| `transactional_mail/` | Modèle et textes des courriels de compte |
| `accueil/` | Ancien aperçu |

Les fichiers `app.js`, `dashboard.js`, `dashboard-004.js` et le dossier `langues/` ne sont pas chargés par les pages actives.

> [!IMPORTANT]
> Le serveur privé ne figure pas au complet dans ce dépôt. Un clone permet de lire l’interface, mais pas d’installer un service autonome avec comptes et courriels.

Le dépôt ne contient pas de licence générale. Les composants tiers conservent leurs propres conditions, dont celles du [générateur de codes QR](member/qr-LICENSE.txt) et de la [police Manrope](accueil/assets/Manrope-LICENSE.txt).

## Liens utiles

- [FAQ et mode d’emploi](FAQ.md)
- [Site de développement](https://dev.jade-studio.ca)
- [Site de production](https://jade-studio.ca)
- [Signalements et suivi sur GitHub](https://github.com/Nexgen99/jade-studio/issues)

Les signalements GitHub sont publics. N’y inscrivez aucun mot de passe, lien reçu par courriel ou renseignement sur vos clients.
