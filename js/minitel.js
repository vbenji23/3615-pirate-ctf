// =====================================================================
//  Terminal Minitel simulé — 3615 PIRATE
//  Tout tourne dans le navigateur. Bonne chasse.
// =====================================================================
(function () {
  "use strict";

  // Décodage du contenu du serveur
  const D = (function () {
    const b = atob(window.__TLM.split("").reverse().join(""));
    const u = Uint8Array.from(b, c => c.charCodeAt(0));
    return JSON.parse(new TextDecoder().decode(u));
  })();

  const W = 40, ROWS = 24;
  const screenEl = document.getElementById("screen");

  const st = { scr: "off", p: {}, input: "", status: "", hist: [], service: "" };

  // ---------- outils d'affichage ----------
  const esc = s => s.replace(/[&<>]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" }[c]));
  const center = t => " ".repeat(Math.max(0, Math.floor((W - t.length) / 2))) + t;
  const hdr = t => "§i" + center(t).padEnd(W) + "§0";
  const line = (n = W) => "§d" + "─".repeat(n) + "§0";

  function markup(s) {
    let out = "", open = false;
    const parts = s.split(/(§[idmbh0])/);
    for (const part of parts) {
      const m = part.match(/^§([idmbh0])$/);
      if (m) {
        if (open) { out += "</span>"; open = false; }
        const cls = { i: "inv", d: "dim", m: "mid", b: "big", h: "masque" }[m[1]];
        if (cls) { out += '<span class="' + cls + '">'; open = true; }
      } else out += esc(part);
    }
    if (open) out += "</span>";
    return out;
  }

  function draw() {
    const scr = SCREENS[st.scr];
    const r = scr.render(st.p) || {};
    const lines = (r.lines || []).slice(0, ROWS - 1);
    while (lines.length < ROWS - 1) lines.push("");
    const status = (st.status || r.label || st.service || "").slice(0, W);
    let html = '<div class="row"><span class="status">' + esc((" " + status).padEnd(W)) + "</span></div>";
    for (const l of lines) html += '<div class="row">' + markup(l) + "</div>";
    if (r.prompt !== undefined) {
      const shown = r.secret ? "*".repeat(st.input.length) : st.input;
      html += '<div class="row">' + esc(r.prompt + shown) + '<span class="cur">█</span></div>';
    } else html += '<div class="row"></div>';
    screenEl.innerHTML = html;
    screenEl.classList.toggle("bbs", !!scr.bbs);
  }

  function go(name, p = {}, push = true) {
    if (push && st.scr !== "off") st.hist.push({ scr: st.scr, p: st.p });
    st.scr = name; st.p = p; st.input = ""; st.status = "";
    if (SCREENS[name].service) st.service = SCREENS[name].service;
    draw();
  }
  function back() {
    const h = st.hist.pop();
    if (!h) { say("DEBUT DU SERVICE"); return; }
    st.scr = h.scr; st.p = h.p; st.input = ""; st.status = ""; draw();
  }
  function say(msg) { st.status = msg; draw(); }
  function hangup() {
    st.hist = []; st.service = "";
    go("off", { bye: true }, false);
  }

  function pageOf(lines, page, per) {
    const pages = Math.max(1, Math.ceil(lines.length / per));
    const pg = Math.min(page, pages - 1);
    return { lines: lines.slice(pg * per, pg * per + per), pg, pages };
  }

  // ---------- écrans ----------
  const SCREENS = {
    off: {
      render(p) {
        return { label: "", lines: [
          "", "", "", "", "",
          "§b" + center("M I N I T E L") + "§0",
          "", "",
          p.bye ? center("FIN DE CONNEXION") : "",
          "", "",
          "§m" + center("Appuyez sur CONNEXION/FIN") + "§0",
          "", "", "", "", "",
          "§d" + center("Affiche vue dans le metro :") + "§0",
          center("« 3615 BROCANTEL »"),
          "§d" + center("les petites annonces de Paris") + "§0",
        ] };
      },
    },

    dial: {
      service: "TELETEL",
      render() {
        return { label: "TELETEL - NUMEROTATION", lines: [
          hdr("NUMEROTATION"), "",
          " Composez le numero du service",
          " puis appuyez sur ENVOI.",
          "", "§d GUIDE : numeros utiles§0",
        ], prompt: " NUMERO : " };
      },
      envoi(t) {
        const n = t.replace(/[\s.\-]/g, "");
        if (n === "3611") go("annuaire");
        else if (n === "3615") go("kiosque");
        else if (n === D.bbsNum) go("bbsLogin");
        else if (n === "3614" || n === "3613" || n === "3616" || n === "3617") say("SERVICE INDISPONIBLE EN 1986");
        else say("NUMERO NON ATTRIBUE");
      },
      guide: () => go("dialGuide"),
    },

    dialGuide: {
      render() {
        return { lines: [
          hdr("NUMEROS UTILES"), "",
          " 3611  Annuaire electronique",
          " 3615  Kiosque Teletel (services)",
          "", line(),
          " Les BBS amateurs ne passent pas par",
          " le kiosque : on les appelle en",
          " direct, a leur numero, via modem.",
          "", "§d RETOUR pour revenir§0",
        ] };
      },
    },

    kiosque: {
      service: "TELETEL 3615",
      render() {
        return { lines: [
          hdr("TELETEL 3615 - KIOSQUE"), "",
          " Tapez le code du service",
          " puis ENVOI.", "",
          "§d Exemple : le nom inscrit sur§0",
          "§d la publicite du service.§0",
        ], prompt: " CODE : " };
      },
      envoi(t) {
        const c = t.toUpperCase().trim();
        if (c === "BROCANTEL") go("broc");
        else if (c === "OMBRE") go("ombreLogin", { step: 0 });
        else say("SERVICE INCONNU : " + c.slice(0, 20));
      },
    },

    // ------------------- 3615 BROCANTEL -------------------
    broc: {
      service: "3615 BROCANTEL",
      home: true,
      render() {
        return { lines: [
          hdr("3615 BROCANTEL"),
          "§m" + center("Les petites annonces de Paris") + "§0",
          "", line(), "",
          "   §b1§0  Consulter les annonces",
          "", "   §b2§0  Jeux : QUIZ 86",
          "", line(), "",
          "§d Tapez votre choix puis ENVOI§0",
          "§d GUIDE : aide du service§0",
          "", "", "",
          "§d Sysop : MARCEL - depuis 1985§0",
        ], prompt: " CHOIX : " };
      },
      envoi(t) {
        if (t.trim() === "1") go("annList", { page: 0 });
        else if (t.trim() === "2") go("quiz", { i: 0, score: 0 });
        else say("CHOIX INCORRECT");
      },
      guide: () => go("brocGuide"),
    },

    brocGuide: {
      render() {
        return { lines: [
          hdr("GUIDE - BROCANTEL"), "",
          " Aide en construction.",
          " Le sysop n'a jamais fini cette",
          " page...", "",
          " §h" + D.guideMasque + "§0",
          "", "",
          "§d RETOUR pour revenir§0",
        ] };
      },
    },

    annList: {
      render(p) {
        const per = 4, pages = Math.ceil(D.annonces.length / per);
        const L = [hdr("ANNONCES  page " + (p.page + 1) + "/" + pages), ""];
        D.annonces.slice(p.page * per, p.page * per + per).forEach((a, k) => {
          const n = p.page * per + k + 1;
          L.push(" §b" + String(n).padStart(2) + "§0 " + a.t.slice(0, 35));
          L.push("§d    par " + a.a + "§0", "");
        });
        L.push(line(), "§d SUITE/RETOUR : pages§0", "§d N° + ENVOI : lire l'annonce§0");
        return { lines: L, prompt: " N° ANNONCE : " };
      },
      envoi(t, p) {
        const v = t.trim().toUpperCase();
        if (v === "NOTICE") return go("notice");
        if (!/^\d+$/.test(v)) return say("NUMERO INVALIDE");
        const n = parseInt(v, 10);
        if (n === 0) go("annDetail", { a: D.annonceZero, n: 0 });
        else if (n <= D.annonces.length) go("annDetail", { a: D.annonces[n - 1], n });
        else say("ANNONCE " + n + " INEXISTANTE");
      },
      suite(p) {
        if ((p.page + 1) * 4 >= D.annonces.length) return say("DERNIERE PAGE");
        p.page++; draw();
      },
      retour(p) {
        if (p.page === 0) return back();
        p.page--; draw();
      },
    },

    annDetail: {
      render(p) {
        const a = p.a;
        return { lines: [
          hdr("ANNONCE N° " + p.n), "",
          "§b " + a.t.slice(0, 38) + "§0", "",
          ...a.c.map(x => " " + x), "",
          "§d Signe : " + a.a + "§0", "", line(),
          "§d RETOUR : liste des annonces§0",
        ], prompt: " > " };
      },
      envoi(t) {
        if (t.trim().toUpperCase() === "NOTICE") go("notice");
        else say("COMMANDE INCONNUE");
      },
    },

    notice: {
      render() {
        return { lines: [hdr("NOTICE TELEMATIC 2000"), "", ...D.notice.map(x => " " + x), "", "§d RETOUR pour revenir§0"] };
      },
    },

    quiz: {
      render(p) {
        const q = D.quiz[p.i];
        return { lines: [
          hdr("QUIZ 86  question " + (p.i + 1) + "/" + D.quiz.length), "",
          " " + q.q, "",
          ...q.r.map((r, k) => "   §b" + (k + 1) + "§0  " + r), "",
          line(),
          "§d Score actuel : " + p.score + "§0",
        ], prompt: " REPONSE : " };
      },
      envoi(t, p) {
        const k = parseInt(t.trim(), 10) - 1;
        const q = D.quiz[p.i];
        if (!(k >= 0 && k < q.r.length)) return say("TAPEZ 1, 2 OU 3");
        if (k === q.ok) p.score++;
        p.i++;
        if (p.i >= D.quiz.length) {
          // Le terminal envoie le score au serveur à la fin de la partie.
          // TODO sysop : recalculer le score côté serveur un jour...
          window.Telematic.envoyerScore(p.score);
        } else { st.input = ""; draw(); }
      },
    },

    quizEnd: {
      service: "3615 BROCANTEL",
      render(p) {
        const record = p.score > 9999;
        const L = [hdr("QUIZ 86 - RESULTAT"), "", " Score recu par le serveur : §b" + p.score + "§0", "", line(),
          "§b MEILLEURS SCORES§0", "",
          record ? "  1. VOUS ............ " + p.score : "  1. LE FANTOME ...... 9999",
          "  2. ZAZOU ............... 5",
          "  3. PROF_JO ............. 4", "", line(), ""];
        if (record) L.push(" Nouveau record !", " " + D.quizFlag);
        else L.push(" Personne ne bat le Fantome.", "§d (il parait qu'il trichait...)§0");
        L.push("", "§d SOMMAIRE : retour au service§0");
        return { lines: L };
      },
    },

    // ------------------- 3611 ANNUAIRE -------------------
    annuaire: {
      service: "3611 ANNUAIRE",
      home: true,
      render() {
        return { lines: [
          hdr("ANNUAIRE ELECTRONIQUE"), "",
          " Recherche d'un abonne par son nom.", "",
          "§d Les abonnes en liste rouge ne§0",
          "§d sont jamais communiques.§0", "",
          "§d GUIDE : aide a la recherche§0",
        ], prompt: " NOM : " };
      },
      envoi(t) {
        const q = t.trim().toUpperCase();
        if (!q) return say("SAISISSEZ UN NOM");
        const all = D.annuaire.concat([D.annuaireRouge]);
        let res;
        if (q.includes("*")) {
          // recherche avec joker
          const re = new RegExp("^" + q.replace(/[.+?^${}()|[\]\\]/g, "\\$&").replace(/\*/g, ".*") + "$");
          res = all.filter(e => re.test(e.n));
        } else {
          if (q === D.annuaireRouge.n) return say("LISTE ROUGE - RECHERCHE REFUSEE");
          res = D.annuaire.filter(e => e.n === q);
        }
        if (!res.length) return say("AUCUN ABONNE TROUVE");
        go("annuaireRes", { res, page: 0 });
      },
      guide: () => go("annuaireGuide"),
    },

    annuaireGuide: {
      render() {
        return { lines: [hdr("GUIDE - ANNUAIRE"), "",
          " Tapez le nom exact de l'abonne.", "",
          " Vous ne connaissez pas", " l'orthographe ? Le joker * est",
          " accepte : DUP* trouve DUPONT.", "", "§d RETOUR pour revenir§0"] };
      },
    },

    annuaireRes: {
      render(p) {
        const L = [];
        p.res.forEach(e => {
          L.push("§b " + e.n + " " + e.p + "§0", "   " + e.v, "§m   " + e.i + "§0");
          if (e.f) L.push("   " + e.f);
          L.push("");
        });
        const pg = pageOf(L, p.page, 18);
        p.page = pg.pg;
        return { lines: [hdr("RESULTATS  " + (pg.pg + 1) + "/" + pg.pages), "", ...pg.lines, "§d SUITE/RETOUR : pages§0"] };
      },
      suite(p) { p.page++; draw(); },
      retour(p) { if (p.page === 0) return back(); p.page--; draw(); },
    },

    // ------------------- 3615 OMBRE -------------------
    ombreLogin: {
      service: "3615 OMBRE",
      home: true,
      render(p) {
        return { lines: [
          hdr("3 6 1 5   O M B R E"), "",
          "§m" + center("serveur prive - acces restreint") + "§0",
          "", "", "", "", "", "", "",
          "§d" + center("propulse par TELEMATIC 2000") + "§0",
          "", "", p.step === 1 ? " Pseudo : " + p.user : "",
        ], prompt: p.step === 0 ? " PSEUDO : " : " MOT DE PASSE : ", secret: p.step === 1 };
      },
      envoi(t, p) {
        const v = t.trim().toUpperCase();
        if (p.step === 0) {
          if (!D.ombreUsers.includes(v)) return say("PSEUDO INCONNU");
          p.step = 1; p.user = v; st.input = ""; draw();
        } else {
          if (p.user === D.ombreLogin[0] && v === D.ombreLogin[1]) go("ombreHome", {}, false);
          else { p.step = 0; st.input = ""; say("MOT DE PASSE ERRONE"); }
        }
      },
    },

    ombreHome: {
      service: "3615 OMBRE",
      home: true,
      render() {
        return { lines: [
          hdr("3615 OMBRE - ADMINISTRATION"), "",
          " Bienvenue SYSOP.", "",
          " " + D.ombreFlag, "", line(), "",
          "   §b1§0  Messagerie (" + D.messages.length + " messages)", "",
          line(),
        ], prompt: " CHOIX : " };
      },
      envoi(t) { if (t.trim() === "1") go("msgList"); else say("CHOIX INCORRECT"); },
    },

    msgList: {
      render() {
        const L = [hdr("MESSAGERIE SYSOP"), ""];
        D.messages.forEach((m, k) => L.push(" §b" + (k + 1) + "§0 " + m.de.padEnd(11) + m.s.slice(0, 24), ""));
        L.push(line(), "§d N° + ENVOI : lire le message§0");
        return { lines: L, prompt: " N° : " };
      },
      envoi(t) {
        const k = parseInt(t.trim(), 10) - 1;
        if (D.messages[k]) go("msgRead", { k, page: 0 });
        else say("MESSAGE INEXISTANT");
      },
    },

    msgRead: {
      render(p) {
        const m = D.messages[p.k];
        const pg = pageOf(m.c, p.page, 17);
        p.page = pg.pg;
        return { lines: [hdr("MESSAGE " + (p.k + 1) + "  " + (pg.pg + 1) + "/" + pg.pages),
          "§m De : " + m.de + "§0", "§m Objet : " + m.s + "§0", "",
          ...pg.lines.map(x => " " + x), "", "§d SUITE/RETOUR§0"] };
      },
      suite(p) { p.page++; draw(); },
      retour(p) { if (p.page === 0) return back(); p.page--; draw(); },
    },

    // ------------------- BBS DU FANTOME -------------------
    bbsLogin: {
      service: "FANTOME BBS - 1200 BAUDS",
      bbs: true,
      render(p) {
        return { lines: [
          "", "  ___  _   _  _ _____ ___  __  __ ___",
          " | __|/_\\ | \\| |_   _/ _ \\|  \\/  | __|",
          " | _|/ _ \\| .` | | || (_) | |\\/| | _|",
          " |_|/_/ \\_\\_|\\_| |_| \\___/|_|  |_|___|",
          "", center("B B S   -   N O D E   1"), "",
          " CONNECT 1200", "",
          p.err ? " " + p.err : "",
          "", p.step === 1 ? " Utilisateur : FANTOME" : "",
        ], prompt: p.step === 1 ? " MOT DE PASSE : " : " UTILISATEUR (NOUVEAU = invite) : ", secret: p.step === 1 };
      },
      envoi(t, p) {
        const v = t.trim().toUpperCase();
        if (p.step === 1) { p.step = 0; p.err = "ACCES REFUSE."; st.input = ""; return draw(); }
        if (v === "NOUVEAU") go("bbsShell", { buf: ["Session invite ouverte.", "Tapez AIDE pour la liste des", "commandes.", ""], mode: "" }, false);
        else if (v === "FANTOME") { p.step = 1; p.err = ""; st.input = ""; draw(); }
        else { p.err = "UTILISATEUR INCONNU."; st.input = ""; draw(); }
      },
    },

    bbsShell: {
      service: "FANTOME BBS - 1200 BAUDS",
      bbs: true,
      render(p) {
        return { lines: p.buf.slice(-22), prompt: p.mode === "coffre" ? "CODE DU COFFRE : " : "C:\\FANTOME> ", secret: p.mode === "coffre" };
      },
      envoi(t, p) {
        const out = x => p.buf.push(...x);
        const raw = t.trim();
        if (p.mode === "coffre") {
          p.mode = "";
          if (raw.toUpperCase() === D.coffre) out(["Le coffre s'ouvre...", "", "Bravo, pirate. Tu as trouve le", "Fantome. Maintenant, raccroche :", "la facture France Telecom arrive.", "", D.coffreFlag, ""]);
          else out(["Code incorrect. Le coffre reste", "ferme.", ""]);
          st.input = ""; return draw();
        }
        p.buf.push("C:\\FANTOME> " + raw);
        const [cmd, ...args] = raw.toUpperCase().split(/\s+/);
        const arg = args.join(" ");
        if (cmd === "AIDE" || cmd === "HELP" || cmd === "?") out(["DIR          liste des fichiers", "TYPE <fich>  afficher un fichier", "COFFRE       ouvrir le coffre", "CLS          effacer l'ecran", "QUITTER      raccrocher", ""]);
        else if (cmd === "DIR" || cmd === "LS") out([" LISEZMOI.TXT     ", " NOTES.TXT        ", " TRESOR.BIN       ", " 3 fichier(s)", ""]);
        else if (cmd === "TYPE" || cmd === "CAT") {
          const f = D.bbsFiles[arg];
          if (f) out([...f, ""]); else out(["Fichier introuvable.", ""]);
        }
        else if (cmd === "COFFRE") p.mode = "coffre";
        else if (cmd === "CLS") p.buf = [];
        else if (cmd === "QUITTER" || cmd === "EXIT") return hangup();
        else if (cmd) out(["Commande inconnue. Tapez AIDE.", ""]);
        st.input = ""; draw();
      },
    },
  };

  // ---------- clavier ----------
  function key(k) {
    const scr = SCREENS[st.scr];
    if (k === "CNX") return st.scr === "off" ? go("dial", {}, false) : hangup();
    if (st.scr === "off") return;
    switch (k) {
      case "ENVOI": if (scr.envoi) { const t = st.input; st.input = ""; scr.envoi(t, st.p); } else say("PAS DE SAISIE ICI"); break;
      case "CORRECTION": st.input = st.input.slice(0, -1); draw(); break;
      case "ANNULATION": st.input = ""; draw(); break;
      case "REPETITION": st.status = ""; draw(); break;
      case "GUIDE": if (scr.guide) scr.guide(st.p); else say("PAS DE GUIDE SUR CETTE PAGE"); break;
      case "SUITE": if (scr.suite) scr.suite(st.p); else say("PAS DE PAGE SUIVANTE"); break;
      case "RETOUR": if (scr.retour) scr.retour(st.p); else back(); break;
      case "SOMMAIRE": {
        if (scr.bbs) return say("TAPEZ AIDE");
        const i = st.hist.findIndex(h => SCREENS[h.scr].home && SCREENS[h.scr].service === st.service);
        if (i >= 0) { const h = st.hist[i]; st.hist = st.hist.slice(0, i); st.scr = h.scr; st.p = h.p; st.input = ""; st.status = ""; draw(); }
        else if (scr.home) draw();
        else back();
        break;
      }
    }
  }

  document.getElementById("keys").addEventListener("click", e => {
    const b = e.target.closest("button[data-k]");
    if (b) { key(b.dataset.k); screenEl.focus(); }
  });

  document.addEventListener("keydown", e => {
    if (e.target.closest && e.target.closest(".carnet")) return;
    const map = { Enter: "ENVOI", Backspace: "CORRECTION", Escape: "ANNULATION", F1: "GUIDE", PageDown: "SUITE", PageUp: "RETOUR", Home: "SOMMAIRE", F9: "CNX" };
    if (map[e.key]) { e.preventDefault(); return key(map[e.key]); }
    if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey && st.scr !== "off") {
      if (st.input.length < 30) { st.input += e.key.toUpperCase(); draw(); }
      e.preventDefault();
    }
  });

  // ---------- API du terminal ----------
  window.Telematic = {
    version: "TELEMATIC 2000 - terminal v1.3",
    envoyerScore(n) {
      const score = Number(n) || 0;
      st.service = "3615 BROCANTEL";
      go("quizEnd", { score });
      return score > 9999 ? "NOUVEAU RECORD" : "Score enregistre : " + score;
    },
  };

  draw();
  screenEl.focus();
})();
