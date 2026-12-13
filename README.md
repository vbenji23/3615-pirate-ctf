# 3615 PIRATE

> Paris, hiver 1986. On raconte qu'un pirate, « le Fantôme », cache un serveur introuvable quelque part sur le réseau Télétel.

Un CTF rétro jouable dans le navigateur : tu es devant un **Minitel 1** simulé, avec son écran 40 colonnes et son clavier (SOMMAIRE, GUIDE, SUITE, RETOUR, ENVOI, CONNEXION/FIN…). À toi d'explorer les services, de fouiller les petites annonces, d'interroger l'annuaire et de remonter la piste jusqu'au BBS du Fantôme.

## Jouer

- En ligne : activer GitHub Pages sur la branche `main` puis ouvrir la page du dépôt. https://vbenji23.github.io/3615-pirate-ctf/
- En local : ouvrir `index.html` dans un navigateur, aucun serveur nécessaire.

Allume le Minitel avec **CONNEXION/FIN** (ou F9), compose un numéro, puis valide avec **ENVOI** (Entrée).

## Contenu

- 10 drapeaux au format `PIRATE{...}`, à valider dans le « Carnet du pirate »
- Un indice par étape, à ouvrir si tu bloques
- Progression enregistrée dans le navigateur

## Compétences travaillées

| Domaine | Ce que tu pratiques |
|---|---|
| Énumération | Touches cachées, identifiants d'annonces, pseudos, codes de service |
| Contournement de filtre | Recherche avec joker dans l'annuaire |
| Mots de passe par défaut | Documentation d'un logiciel serveur |
| Encodages anciens | Décodage d'une page Vidéotex brute (séquences de contrôle) |
| Crypto classique | Vigenère, XOR sur un octet |
| Confiance côté client | Score envoyé par le terminal au serveur |

Outils conseillés : la console du navigateur, [CyberChef](https://gchq.github.io/CyberChef/) ou un peu de Python.

## Règles

- Tout est fictif et tourne dans ton navigateur : aucun vrai service n'est visé.
- Le but est de jouer avec le Minitel. Lire directement le code source pour récupérer les drapeaux, ça marche, mais c'est beaucoup moins drôle.
- Pas de write-up publié : cherche, échoue, recommence.

## Structure

```
index.html        page du jeu
css/style.css     le Minitel et le carnet
js/minitel.js     le terminal et les services
js/data.js        contenu du serveur (encodé)
js/flags.js       empreintes SHA-256 des drapeaux
js/carnet.js      validation et progression
js/sha256.js      SHA-256 en JavaScript pur
```

---

Projet réalisé par [vbenji23](https://github.com/vbenji23) — Guardia Cyber School.
