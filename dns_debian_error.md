# Diagnostic et résolution d'un problème DNS sur Debian (VirtualBox NAT)

## 1. Contexte

La machine virtuelle **Debian 13 (Trixie)**, exécutée dans **VirtualBox
avec une carte réseau en mode NAT**, ne parvenait plus à accéder à
`github.com` :

-   depuis Firefox ;
-   depuis le terminal avec `curl` ;
-   lors d'une résolution DNS classique avec `nslookup`.

D'autres sites web restaient accessibles. Le problème est apparu après
la récupération d'un projet Git et la création d'images Docker. Cette
proximité temporelle a fait envisager une perturbation liée à Docker,
mais les tests n'ont pas établi de lien causal.

## 2. Symptômes et diagnostic

### 2.1 Résolution DNS directe : fonctionnelle

Les requêtes suivantes ont réussi :

``` bash
nslookup github.com 1.1.1.1
nslookup github.com 8.8.8.8
```

Les serveurs DNS publics ont renvoyé des adresses IPv4 de GitHub (les
adresses observées pendant le diagnostic étaient `140.82.121.3` et
`140.82.121.4`).

**Interprétation :** la VM pouvait joindre ces résolveurs DNS publics et
obtenir une réponse pour `github.com`.

### 2.2 Résolution DNS par défaut : en échec

La commande :

``` bash
nslookup github.com
```

utilise les serveurs DNS indiqués dans la configuration locale de la
machine.

Le fichier `/etc/resolv.conf` contenait :

``` text
nameserver 172.20.10.1
nameserver fd17:625c:f037:2::3
```

La requête directe vers le serveur IPv4 configuré échouait également :

``` bash
nslookup github.com 172.20.10.1
```

Résultat : délais d'attente (*timeouts*).

### 2.3 `curl` échouait avant la connexion HTTPS

La commande :

``` bash
curl -4 -I -v --connect-timeout 10 https://github.com
```

a renvoyé une erreur de résolution, avec un délai d'attente d'environ
dix secondes.

Cela signifie que `curl` n'avait pas encore obtenu l'adresse IP de
`github.com`. L'échec se produisait **avant l'établissement de la
connexion TCP/HTTPS** : ce n'était donc pas, à ce stade, une erreur de
certificat TLS ou une réponse HTTP de GitHub.

### 2.4 Informations complémentaires relevées

-   `/etc/resolv.conf` était un fichier ordinaire, et non un lien
    symbolique :

    ``` text
    -rw-r--r-- 1 root root ... /etc/resolv.conf
    ```

-   `systemd-resolved` n'était pas installé ou son unité de service
    était absente :

    ``` text
    Unit systemd-resolved.service could not be found.
    ```

-   `NetworkManager` et le service `networking` étaient tous deux
    actifs. Cela ne prouve pas qu'ils géraient simultanément la même
    interface : leur rôle exact n'a pas été déterminé.

-   Le serveur DNS `172.20.10.1` ne répondait pas aux requêtes testées.

**Diagnostic établi :** le résolveur DNS configuré par défaut dans
Debian ne répondait pas, alors que les DNS publics `1.1.1.1` et
`8.8.8.8` étaient joignables et répondaient correctement.

La provenance exacte des deux anciens serveurs DNS (DHCP, configuration
réseau ou autre mécanisme) n'a pas été identifiée pendant ce diagnostic.

## 3. Rappel : comment un nom de domaine devient une adresse IP

Un navigateur ou un client comme `curl` ne peut pas ouvrir une connexion
réseau à partir du seul nom `github.com`. Il doit d'abord obtenir une
adresse IP.

Le DNS (*Domain Name System*) est un système distribué qui permet
d'associer des noms de domaine à des informations réseau, notamment des
adresses IP.

Exemple simplifié :

``` text
github.com  →  140.82.121.3
```

Cette adresse est un exemple observé pendant le diagnostic ; les
adresses IP d'un service peuvent changer et être différentes selon le
moment ou le lieu.

### Schéma général : résolution DNS puis connexion au site

``` mermaid
flowchart TD
    A["Utilisateur saisit https://github.com"] --> B["Navigateur / système doit résoudre github.com"]
    B --> C{"Adresse déjà en cache ?"}
    C -- "Oui" --> G["Adresse IP disponible"]
    C -- "Non" --> D["Consulter le résolveur DNS configuré"]
    D --> E["Serveur DNS récursif"]
    E --> F["Recherche DNS et réponse : adresse IP"]
    F --> G
    G --> H["Connexion réseau vers l'adresse IP"]
    H --> I["Connexion TCP puis négociation TLS (HTTPS)"]
    I --> J["Échange HTTP avec GitHub"]
```

Le cache peut se trouver à plusieurs endroits : navigateur, système
d'exploitation ou résolveur DNS. Sa présence et sa durée de conservation
dépendent des logiciels et des réponses DNS.

## 4. Qui gère les DNS sur la VM ?

### 4.1 Rôle de `/etc/resolv.conf`

Sur cette Debian, les applications qui utilisent la résolution de noms
du système consultent la configuration DNS locale, notamment
`/etc/resolv.conf`.

Exemple :

``` text
nameserver 1.1.1.1
nameserver 8.8.8.8
```

Ces lignes indiquent les serveurs auxquels le système peut adresser ses
requêtes DNS. Elles ne constituent pas une table de correspondance
locale entre tous les noms de domaine et toutes les adresses IP.

### 4.2 Rôle des différents composants

  -----------------------------------------------------------------------
  Composant                           Rôle
  ----------------------------------- -----------------------------------
  `/etc/resolv.conf`                  Indique les serveurs DNS utilisés
                                      par les applications via le
                                      mécanisme de résolution système.

  `NetworkManager`                    Peut gérer les interfaces réseau et
                                      recevoir/configurer des paramètres
                                      DNS.

  `networking`                        Service Debian traditionnel de
                                      configuration des interfaces,
                                      notamment via
                                      `/etc/network/interfaces`.

  DHCP                                Peut fournir à la VM une adresse
                                      IP, une passerelle et des serveurs
                                      DNS.

  `systemd-resolved`                  Service de résolution DNS local
                                      possible, mais absent dans le cas
                                      observé.

  VirtualBox NAT                      Fournit à la VM un accès réseau
                                      sortant via le mécanisme NAT de
                                      VirtualBox.

  Docker                              Configure des réseaux et des règles
                                      réseau pour les conteneurs ; son
                                      rôle dans cet incident n'a pas été
                                      démontré.
  -----------------------------------------------------------------------

**Important :** le fait que `NetworkManager` et `networking` soient
actifs ne suffit pas à conclure qu'ils se concurrencent. Il faut
examiner leur configuration et l'interface concernée avant de désactiver
un service.

### Schéma simplifié de la configuration observée

``` mermaid
flowchart TD
    A["Application : Firefox, curl, etc."] --> B["Résolution de nom du système"]
    B --> C["/etc/resolv.conf"]
    C --> D["Serveur DNS configuré"]
    D --> E["Réponse : adresse IP"]
    E --> F["Connexion au serveur web"]
    G["VirtualBox en mode NAT"] -. "transport réseau sortant" .-> D
    G -. "transport réseau sortant" .-> F
    H["DHCP / gestionnaire réseau"] -. "peut fournir les paramètres réseau et DNS" .-> C
```

Ce schéma est conceptuel : il ne signifie pas que VirtualBox écrit
directement dans `/etc/resolv.conf`. La configuration DNS peut être
transmise par DHCP puis appliquée par un gestionnaire réseau.

## 5. Pourquoi GitHub était inaccessible alors que d'autres sites semblaient fonctionner ?

Le point essentiel est que **la résolution DNS est effectuée pour chaque
nom de domaine**, et non une seule fois pour l'ensemble d'Internet.

Quand une application veut joindre `github.com`, elle doit obtenir une
adresse correspondant à ce nom. Si le résolveur configuré ne répond pas,
cette nouvelle résolution peut échouer.

D'autres sites peuvent néanmoins sembler fonctionner dans certaines
situations :

1.  **Cache DNS :** l'adresse IP d'un site consulté récemment peut être
    encore en cache. Le navigateur ou le système peut alors la
    réutiliser sans interroger immédiatement le serveur DNS défaillant.
2.  **Connexion déjà ouverte :** une connexion existante peut continuer
    à fonctionner sans nouvelle résolution DNS.
3.  **Résolveur différent :** un navigateur ou une application peut
    utiliser un mécanisme DNS distinct (par exemple un DNS sécurisé/DoH
    dans le navigateur), tandis que `curl` utilise généralement la
    résolution du système.
4.  **Résolution déjà effectuée :** certains outils ou applications
    peuvent conserver temporairement des résultats de résolution.

Ces explications sont des possibilités générales. **Les tests réalisés
ne permettent pas de déterminer laquelle explique précisément l'accès
aux autres sites dans cette VM.**

En revanche, le test de `curl` a montré que, pour `github.com`, la
résolution demandée par le système expirait avant toute connexion HTTPS.

## 6. Correction appliquée

La commande suivante a remplacé le contenu de `/etc/resolv.conf` :

``` bash
echo -e "nameserver 1.1.1.1\nnameserver 8.8.8.8" | sudo tee /etc/resolv.conf
```

Le fichier contient désormais :

``` text
nameserver 1.1.1.1
nameserver 8.8.8.8
```

-   `1.1.1.1` : résolveur DNS public de Cloudflare.
-   `8.8.8.8` : résolveur DNS public de Google.

`tee`, exécuté avec `sudo`, écrit le contenu dans le fichier avec les
privilèges nécessaires.

Cette modification a résolu le problème d'accès à GitHub.

### Vérifications à effectuer

``` bash
cat /etc/resolv.conf
```

Tester la résolution système :

``` bash
getent hosts github.com
```

Tester la connexion HTTPS :

``` bash
curl -4 -I https://github.com
```

Tester également Firefox.

## 7. Attention : rendre la correction persistante

La modification directe de `/etc/resolv.conf` peut être temporaire. Un
renouvellement DHCP, un redémarrage ou un gestionnaire réseau peut
réécrire ce fichier.

Il faut donc vérifier après redémarrage :

``` bash
cat /etc/resolv.conf
```

Si les anciens DNS réapparaissent, il faudra identifier le composant qui
les fournit ou les réécrit avant de modifier la configuration
durablement.

Pistes de diagnostic :

``` bash
ls -l /etc/resolv.conf
```

``` bash
ip addr
ip route
```

``` bash
nmcli device status
nmcli device show
```

``` bash
cat /etc/network/interfaces
```

Ne pas désactiver arbitrairement `NetworkManager` ou `networking` : il
faut d'abord savoir lequel configure l'interface réseau de la VM.

## 8. À retenir

-   **DNS :** traduit un nom de domaine en adresse IP.
-   **`/etc/resolv.conf` :** indique au système quels serveurs DNS
    interroger.
-   **VirtualBox NAT :** fournit le chemin réseau sortant de la VM ; il
    ne remplace pas le besoin d'un résolveur DNS fonctionnel.
-   **Docker :** possède ses propres mécanismes réseau pour les
    conteneurs, distincts de la résolution DNS de l'hôte. Son
    implication dans cet incident n'a pas été prouvée.
-   **Erreur de résolution :** si le nom ne peut pas être traduit en
    adresse IP, le client ne peut généralement pas commencer la
    connexion HTTPS vers le serveur.

**Conclusion :** l'incident a été résolu en remplaçant les serveurs DNS
injoignables configurés dans Debian par `1.1.1.1` et `8.8.8.8`. La
correction fonctionne, mais sa persistance doit encore être vérifiée et
la provenance des anciens DNS reste à identifier.
