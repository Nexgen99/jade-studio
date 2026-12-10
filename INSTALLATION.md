# Installer Jade Studio 0.1.4 sur Ubuntu

Ce guide déploie le ZIP sur le domaine `fm-tools.dev`. Le PC Windows sert à envoyer l’archive. Les commandes Linux s’exécutent sur le VPS, dans la session SSH. Prévoyez un accès SSH avec sudo, le ZIP téléchargé et un accès au projet Supabase Jade Studio.

**Site déjà en service :** commencez à l’étape 1, installez les fichiers à l’étape 2, puis vérifiez la configuration et le résultat aux étapes 4 et 5. L’étape 3 décrit une première installation de Nginx.

## 1. Envoyer le ZIP depuis Windows

Dans PowerShell, remplacez `IP_DU_VPS` par l’adresse publique du serveur et adaptez le nom du ZIP si le navigateur l’a renommé.

```powershell
$serveurJade = "ubuntu@IP_DU_VPS"
scp "$env:USERPROFILE\Downloads\Jade-Studio-0.1.4.zip" "${serveurJade}:~/"
ssh $serveurJade
```

## 2. Installer les fichiers depuis SSH Ubuntu

Si le domaine héberge déjà Jade Studio, sauvegardez ses fichiers avant la mise à jour. Cette archive couvre le dossier web. Les données du navigateur et du projet Supabase se gèrent séparément.

```bash
if [ -d /var/www/fm-tools.dev/public ]; then
  sudo tar -czf "$HOME/jade-public-$(date +%Y%m%d-%H%M%S).tar.gz" \
    -C /var/www/fm-tools.dev public
fi
sudo apt update && sudo apt install -y unzip
mkdir -p ~/jade-0.1.4
unzip -o ~/Jade-Studio-0.1.4.zip -d ~/jade-0.1.4
cd ~/jade-0.1.4
sudo bash install.sh
```

L’installateur copie les fichiers CSS et JavaScript puis `index.html` en mode 644. Le résultat attendu est `/var/www/fm-tools.dev/public/index.html`. Un site Nginx déjà configuré sert ces fichiers immédiatement.

## 3. Configurer un nouveau domaine sur Nginx

Créez un enregistrement DNS de type A pour `fm-tools.dev` pointant vers le VPS. Si un enregistrement AAAA existe, vérifiez aussi sa destination IPv6. Autorisez les ports TCP 80 et 443 sur le pare-feu du serveur et chez l’hébergeur.

```bash
sudo ss -ltnp '( sport = :80 or sport = :443 )'
sudo apt install -y nginx
sudo systemctl enable --now nginx
```

Si un autre service occupe ces ports, identifiez les sites qu’il dessert avant de modifier sa configuration. Pour un nouveau domaine, placez ce bloc dans `/etc/nginx/sites-available/fm-tools.dev`. Sur un site existant, conservez le bloc HTTPS et vérifiez son chemin `root`.

```nginx
server {
    listen 80;
    listen [::]:80;
    server_name fm-tools.dev;
    root /var/www/fm-tools.dev/public;
    index index.html;

    location / {
        try_files $uri $uri/ =404;
    }
}
```

Activez le domaine une seule fois, testez la configuration puis rechargez Nginx.

```bash
sudo ln -s /etc/nginx/sites-available/fm-tools.dev /etc/nginx/sites-enabled/fm-tools.dev
sudo nginx -t && sudo systemctl reload nginx
```

Pour une première installation de Certbot via les paquets Ubuntu, une fois le domaine accessible sur le port 80 :

```bash
sudo apt install -y certbot python3-certbot-nginx
sudo certbot --nginx -d fm-tools.dev --redirect
sudo certbot renew --dry-run
```

Si Certbot est déjà installé, utilisez cette installation pour gérer le certificat.

## 4. Vérifier Supabase Auth

Ouvrez le projet **Jade Studio** (référence `rnmiopmoeiqbtnnkqnxd`) dans l’organisation Facebook Marketing Tools.

1. Dans **Authentication → URL Configuration**, renseignez `https://fm-tools.dev` comme **Site URL** et autorisez `https://fm-tools.dev/` dans **Redirect URLs**.
2. Vérifiez que l’inscription par courriel et la confirmation du courriel sont activées.
3. Vérifiez l’expéditeur et le relais SMTP pour les courriels d’inscription et de récupération destinés à vos membres.
4. Le ZIP contient le client et la clé publiable du projet dans `public/`. Conservez les mots de passe SMTP et clés secrètes côté service. Les paramètres SMTP de l’ancien service SQLite sont indépendants de Supabase.

Pour utiliser un autre domaine, adaptez aussi le DNS, le certificat, le bloc Nginx, la destination de `install.sh` et `returnURL` dans `public/jade-auth.js`.

## 5. Vérifier le déploiement

```bash
sudo -u www-data test -r /var/www/fm-tools.dev/public/index.html && echo Lisible
curl -fsS https://fm-tools.dev/ | grep -o '0\.1\.4' | head -1
```

Ouvrez ensuite le site en navigation privée. Vérifiez l’accueil public, le numéro **0.1.4** dans le pied de page et les langues FR, EN, ES. Avec une adresse de test, inscrivez-vous, vérifiez le panneau de confirmation, ouvrez le courriel reçu et connectez-vous. Testez ensuite la récupération du mot de passe et le retour à l’accueil après déconnexion.

## Dépannage et retour arrière

| Symptôme | Vérification |
|---|---|
| `scp` ne trouve pas le ZIP | Vérifiez son nom dans Téléchargements et exécutez la commande depuis PowerShell sur le PC. |
| Nginx répond 403 | Contrôlez la lecture de `index.html` par `www-data` ainsi que les permissions des dossiers parents. Consultez `sudo tail -n 20 /var/log/nginx/error.log`. |
| Le mauvais site ou une ancienne version s’affiche | Vérifiez le DNS, le `server_name`, le `root` et la présence d’un dossier `public/public` créé par une extraction manuelle. |
| Le courriel manque ou le lien revient au mauvais domaine | Examinez les journaux Auth, les indésirables, l’expéditeur et les deux réglages d’URL du projet Jade Studio. |
| Les anciennes fiches sont absentes | Vérifiez le domaine, le compte et le profil de navigateur utilisés lors de la saisie. |

Pour revenir à la version précédente, réinstallez son ZIP depuis un dossier de travail distinct ou restaurez la sauvegarde du dossier web, puis contrôlez le pied de page. Un retour à une version antérieure à 0.0.9 nécessite aussi l’ancien service Python, sa base SQLite et le relais Nginx `/api/`.
