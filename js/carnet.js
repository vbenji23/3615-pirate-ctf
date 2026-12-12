// Carnet du pirate : validation des drapeaux (empreintes SHA-256)
(function () {
  "use strict";
  const ETAPES = [
    { t: "La page jamais finie", h: "Chaque touche du Minitel a une fonction. As-tu essayé celles qu'on n'utilise jamais ? Et le Vidéotex savait cacher du texte…" },
    { t: "L'annonce retirée", h: "Le sysop dit que la numérotation commence à 1. Les programmeurs, eux, comptent souvent à partir de…" },
    { t: "Liste rouge", h: "La recherche exacte est filtrée. Est-ce que toutes les façons de chercher passent par ce filtre ?" },
    { t: "Le serveur introuvable", h: "Le serveur affiche fièrement le logiciel qu'il utilise. Quelqu'un vend ce logiciel… avec sa notice." },
    { t: "Écran cassé", h: "Les octets de commande ne sont pas du texte. Retire-les proprement (et ce qu'ils emportent avec eux) avant de convertir en ASCII." },
    { t: "Message chiffré", h: "La clé est un nom propre que tu as déjà lu. Seules les lettres sont chiffrées." },
    { t: "Appel direct", h: "Un BBS ne passe pas par le kiosque. Le numéro s'écrit en toutes lettres quelque part." },
    { t: "Record imbattable", h: "Qui calcule le score : le serveur ou ton terminal ? Ouvre la console du navigateur." },
    { t: "Le trésor", h: "XOR sur un octet, et l'octet est donné en décimal. CyberChef ou trois lignes de Python." },
    { t: "Le coffre", h: "Le code du coffre est caché avec le trésor." },
  ];
  const KEY = "pirate3615_progress";
  let done = [];
  try { done = JSON.parse(localStorage.getItem(KEY) || "[]"); } catch (e) { done = []; }

  const list = document.getElementById("flagList");
  const scoreEl = document.getElementById("score");
  const msg = document.getElementById("flagMsg");

  function render() {
    list.innerHTML = "";
    ETAPES.forEach((e, i) => {
      const li = document.createElement("li");
      if (done.includes(i)) li.className = "ok";
      li.innerHTML = '<span class="titre"></span><details><summary>Indice</summary><p></p></details>';
      li.querySelector(".titre").textContent = (i + 1) + ". " + e.t;
      li.querySelector("p").textContent = e.h;
      list.appendChild(li);
    });
    scoreEl.textContent = done.length;
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(done)); } catch (e) { /* stockage indisponible */ } }

  document.getElementById("flagForm").addEventListener("submit", ev => {
    ev.preventDefault();
    const v = document.getElementById("flagInput").value.trim();
    const i = window.FLAG_HASHES.indexOf(window.sha256(v));
    if (i < 0) { msg.textContent = "Ce n'est pas un drapeau valide."; msg.style.color = "#e0806f"; return; }
    if (done.includes(i)) { msg.textContent = "Déjà trouvé : étape " + (i + 1) + "."; msg.style.color = "#bdb5a2"; }
    else {
      done.push(i); save();
      msg.textContent = done.length === 10 ? "10/10. Le Fantôme n'a plus de secrets pour toi." : "Bien joué ! Étape " + (i + 1) + " validée.";
      msg.style.color = "#5dff7a";
    }
    document.getElementById("flagInput").value = "";
    render();
  });
  document.getElementById("reset").addEventListener("click", () => {
    if (confirm("Effacer toute ta progression ?")) { done = []; save(); render(); msg.textContent = ""; }
  });
  render();
})();
