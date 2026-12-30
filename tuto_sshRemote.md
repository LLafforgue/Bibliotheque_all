# Tutoriel – Se connecter à une VM Debian avec VS Code via SSH

## 1. Objectif

Utiliser Visual Studio Code installé sur Windows pour développer directement sur une machine virtuelle Debian.

L'objectif est de :
- Conserver VS Code sur Windows.
- Stocker les fichiers et projets sur Debian.
- Exécuter les commandes dans l'environnement Debian.
- Accéder aux outils installés sur Debian : Git, Node.js, Docker, MongoDB, etc.

**Architecture :**

```text
PC Windows
│
├── Visual Studio Code
│   └── Extension Remote - SSH
│
└── Connexion SSH
    │
    ▼
Machine virtuelle Debian
│
├── Serveur SSH
├── Fichiers et projets
├── Git
├── Node.js
├── Docker
└── MongoDB
```

---

## 2. Prérequis

### Sur Windows

- Visual Studio Code installé.
- Extension Microsoft Remote - SSH installée.
- Client SSH disponible (OpenSSH).

Vérifier la présence du client SSH dans PowerShell :

```powershell
ssh -V
```

### Sur Debian

- Une VM Debian opérationnelle.
- Un compte utilisateur.
- Un serveur SSH installé.

---

## 3. Préparer Debian

### 3.1 Identifier son utilisateur

Dans le terminal Debian :

```bash
whoami
```

Cette commande retourne le nom de l'utilisateur Debian.

Exemple : `ludovic`

Attention : il s'agit du compte utilisateur, pas du nom de la VM.

### 3.2 Installer le serveur SSH

Vérifier son état :

```bash
sudo systemctl status ssh
```

S'il n'est pas installé :

```bash
sudo apt update
sudo apt install openssh-server -y
```

Activer et démarrer le service :

```bash
sudo systemctl enable --now ssh
```

---

## 4. Configurer la redirection de port de la VM

Dans le gestionnaire de machines virtuelles (exemple : VirtualBox), configurer une règle de redirection de port sur l'adaptateur réseau NAT.

| Paramètre | Valeur |
|---|---|
| Nom | SSH |
| Protocole | TCP |
| IP hôte | Vide |
| Port hôte | 4242 |
| IP invité | Vide |
| Port invité | 4242 |

### Comprendre la configuration

- `127.0.0.1` désigne la machine locale Windows.
- `4242` est le port d'entrée sur Windows.
- Le port invité `4242` correspond au port d'entrée SSH sur Debian.

La redirection permet donc d'accéder au serveur SSH de Debian depuis Windows sans connaître l'adresse IP interne de la VM.

---

## 5. Tester la connexion SSH depuis Windows

Ouvrir PowerShell sur Windows.

Exécuter :

```powershell
ssh -p 4242 utilisateur@127.0.0.1
```

Remplacer `utilisateur` par le résultat de la commande `whoami` exécutée sur Debian.

Exemple :

```powershell
ssh -p 4242 ludovic@127.0.0.1
```

Lors de la première connexion :
- SSH demande de confirmer l'identité du serveur.
- Saisir `yes` après avoir vérifié son empreinte.
- Saisir le mot de passe de l'utilisateur Debian.

Si la connexion fonctionne, le terminal Windows affiche une session Debian.

Pour quitter la session :

```bash
exit
```

---

## 6. Comprendre et résoudre une erreur d'identification SSH

Il est possible de rencontrer le message :

```text
WARNING: REMOTE HOST IDENTIFICATION HAS CHANGED!
```

Cela signifie que la clé d'identification du serveur SSH ne correspond plus à celle enregistrée précédemment sur Windows.

Cela peut arriver après une réinstallation de Debian ou une régénération des clés SSH.

### 6.1 Vérifier l'empreinte sur Debian

```bash
sudo ssh-keygen -lf /etc/ssh/ssh_host_ed25519_key.pub
```

Comparer l'empreinte obtenue avec celle affichée dans le message d'erreur Windows.

Ne poursuivre que si l'on a vérifié que l'on se connecte bien à la VM attendue.

### 6.2 Supprimer l'ancienne empreinte sur Windows

Dans PowerShell :

```powershell
ssh-keygen -R "[127.0.0.1]:4242"
```

Cette commande supprime l'ancienne entrée correspondante dans :

```text
C:\Users\UTILISATEUR\.ssh\known_hosts
```

Recommencer ensuite la connexion SSH et vérifier la nouvelle empreinte avant de l'accepter.

---

## 7. Configurer VS Code sur Windows

### 7.1 Installer l'extension

Dans VS Code :

1. Ouvrir Extensions (`Ctrl + Shift + X`).
2. Rechercher `Remote - SSH`.
3. Installer l'extension publiée par Microsoft.

### 7.2 Ajouter la VM comme hôte SSH

1. Ouvrir la palette de commandes (`Ctrl + Shift + P`).
2. Rechercher `Remote-SSH: Add New SSH Host`.
3. Saisir la commande suivante :

```bash
ssh -p 4242 utilisateur@127.0.0.1
```

4. Sélectionner le fichier de configuration SSH proposé.

### 7.3 Se connecter à la VM

1. Ouvrir `Ctrl + Shift + P`.
2. Rechercher `Remote-SSH: Connect to Host`.
3. Sélectionner l'hôte configuré.
4. Choisir Linux si VS Code demande le type de système distant.
5. Attendre l'installation automatique du serveur VS Code sur Debian.

La connexion est établie lorsque VS Code affiche la connexion SSH en bas à gauche.

---

## 8. Travailler sur les fichiers Debian

Une fois connecté :

1. Ouvrir le menu `File`.
2. Sélectionner `Open Folder`.
3. Choisir le répertoire de travail sur Debian.

Exemple :

```text
/home/ludovic/projects/
```

Le terminal intégré de VS Code exécute désormais les commandes sur Debian.

Exemples :

```bash
whoami
```

```bash
git --version
```

```bash
docker --version
```

```bash
node --version
```

Les outils doivent être installés sur Debian pour être utilisés dans cet environnement distant.

---

## 9. Architecture finale et répartition des rôles

| Élément | Emplacement | Rôle |
|---|---|---|
| VS Code | Windows | Édition du code |
| Remote - SSH | Windows | Extension de connexion |
| Client SSH | Windows | Connexion au serveur |
| Serveur SSH | Debian | Accepte les connexions |
| Fichiers du projet | Debian | Stockage du code |
| Git | Debian | Gestion des versions |
| Docker | Debian | Exécution des conteneurs |
| Node.js | Debian | Exécution JavaScript |

### À retenir

**VS Code est installé sur Windows, mais le développement et l'exécution se font sur Debian.**

Il n'est donc pas nécessaire d'installer VS Code graphiquement sur la VM.

La connexion SSH permet de travailler à distance tout en conservant un environnement de développement centralisé sur Windows.