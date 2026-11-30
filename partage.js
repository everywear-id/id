// I_D — partage de tenues et fil de la communauté (script SQL 5)
// Chargé APRÈS app.js et embleme.js. Ne modifie aucun autre fichier :
// il se branche sur afficherTenues (bouton « partager ») et afficherCommunaute (le fil).

// ---------- Dessin d'une tenue partagée (mannequin) ----------

let ORDRE_ZONES_TENUE = [
    "tete", "cou", "buste", "brasG", "brasD", "taille", "bassin",
    "cuisseG", "cuisseD", "jambeG", "jambeD", "piedG", "piedD"
];

let SOUS_CAT_EXTERIEURES = ["Manteau", "Trench", "Parka", "Doudoune", "K-way", "Veste", "Blazer"];

function priorite_piece(p) {
    if (SOUS_CAT_EXTERIEURES.indexOf(p.sous_categorie) !== -1) { return 4; }
    if (p.categorie === "Haut") { return 3; }
    if (p.categorie === "Bas" || p.categorie === "Pièce entière") { return 2; }
    return 1;
}

function dessinerTenuePartagee(pieces) {
    let couleurs = {};
    let rangs = {};
    for (let i = 0; i < pieces.length; i++) {
        let p = pieces[i];
        let zones = zonesReelles(zonesDe(p.categorie, p.sous_categorie));
        let rang = priorite_piece(p);
        for (let j = 0; j < zones.length; j++) {
            if (rangs[zones[j]] === undefined || rang >= rangs[zones[j]]) {
                rangs[zones[j]] = rang;
                couleurs[zones[j]] = p.hsl || "hsl(0, 0%, 70%)";
            }
        }
    }
    let ns = "http://www.w3.org/2000/svg";
    let svg = document.createElementNS(ns, "svg");
    svg.setAttribute("viewBox", "0 0 200 380");
    svg.setAttribute("class", "dessin-tenue");
    for (let i = 0; i < ORDRE_ZONES_TENUE.length; i++) {
        let z = ORDRE_ZONES_TENUE[i];
        let chemin = document.createElementNS(ns, "path");
        chemin.setAttribute("d", zonesMannequin[z]);
        if (couleurs[z]) {
            chemin.setAttribute("class", "habille");
            chemin.setAttribute("fill", couleurs[z]);
        } else {
            chemin.setAttribute("class", "vide");
        }
        svg.appendChild(chemin);
    }
    return svg;
}

function lignesPieces(pieces) {
    let ul = document.createElement("ul");
    ul.className = "pieces-partagees";
    for (let i = 0; i < pieces.length; i++) {
        let p = pieces[i];
        let morceaux = [p.sous_categorie || p.categorie];
        if (p.teinte) { morceaux.push(String(p.teinte).replace(/-/g, " ")); }
        if (p.matiere) { morceaux.push(p.matiere); }
        let li = document.createElement("li");
        li.textContent = morceaux.filter(Boolean).join(" · ");
        if (p.marque) {
            let m = document.createElement("span");
            m.className = "marque-piece";
            m.textContent = " — " + p.marque;
            li.appendChild(m);
        }
        ul.appendChild(li);
    }
    return ul;
}

// ---------- Côté individuel : bouton « partager » dans Mes tenues ----------

let mesPartages = [];

async function chargerMesPartages() {
    let rep = await db.rpc("mes_tenues_partagees");
    mesPartages = rep.error ? [] : (rep.data || []);
}

function piecesDeTenue(tenue, avecMatiere, avecMarque) {
    let sortie = [];
    for (let i = 0; i < tenue.vetementIds.length; i++) {
        let v = vetements.find(function(x) { return x.id === tenue.vetementIds[i]; });
        if (!v) { continue; }
        sortie.push({
            categorie: v.categorie || null,
            sous_categorie: v.sousCategorie || null,
            teinte: v.teinte || null,
            hsl: couleurDeVetement(v),
            matiere: avecMatiere ? (v.matiere || null) : null,
            marque: avecMarque ? (v.marque || null) : null
        });
    }
    return sortie;
}

function ouvrirFormulairePartage(tenue, li) {
    let existant = li.querySelector(".formulaire-partage");
    if (existant) { existant.remove(); return; }

    let partage = mesPartages.find(function(p) { return Number(p.tenue_id) === Number(tenue.id); });

    let f = document.createElement("div");
    f.className = "formulaire-partage";

    let titre = document.createElement("p");
    titre.className = "titre-partage";
    titre.textContent = partage ? "Mettre à jour le partage" : "Partager cette tenue avec la communauté";
    f.appendChild(titre);

    let aide = document.createElement("p");
    aide.className = "aide-partage";
    aide.textContent = "Seul le dessin est partagé, jamais de photo. Ton nom d'emblème la signe ; ton compte reste invisible. Tu peux la retirer quand tu veux.";
    f.appendChild(aide);

    let zoneDessin = document.createElement("div");
    zoneDessin.className = "apercu-partage";
    f.appendChild(zoneDessin);

    function ajouterCase(texte, coche) {
        let l = document.createElement("label");
        l.className = "case-partage";
        let c = document.createElement("input");
        c.type = "checkbox";
        c.checked = coche;
        l.appendChild(c);
        l.appendChild(document.createTextNode(" " + texte));
        f.appendChild(l);
        return c;
    }
    let caseMatiere = ajouterCase("Montrer les matières", true);
    let caseMarque = ajouterCase("Montrer les marques", false);

    function ajouterChoix(texte, options) {
        let l = document.createElement("label");
        l.className = "choix-partage";
        l.appendChild(document.createTextNode(texte));
        let s = document.createElement("select");
        let vide = document.createElement("option");
        vide.value = "";
        vide.textContent = "— ne pas préciser";
        s.appendChild(vide);
        for (let i = 0; i < options.length; i++) {
            let o = document.createElement("option");
            o.value = options[i];
            o.textContent = options[i];
            s.appendChild(o);
        }
        l.appendChild(s);
        f.appendChild(l);
        return s;
    }
    let choixCarnation = ajouterChoix("Ma carnation (facultatif) ", ["Claire", "Mate", "Brune", "Foncée", "Très foncée"]);
    let choixSousTon = ajouterChoix("Mon sous-ton (facultatif) ", ["Chaud", "Froid", "Neutre"]);

    let note = document.createElement("textarea");
    note.className = "note-partage";
    note.maxLength = 200;
    note.rows = 2;
    note.placeholder = "Un mot sur la tenue, si tu veux (200 caractères max).";
    f.appendChild(note);

    let message = document.createElement("p");
    message.className = "message-partage";
    f.appendChild(message);

    let actions = document.createElement("div");
    actions.className = "actions-partage";
    let publier = document.createElement("button");
    publier.type = "button";
    publier.textContent = partage ? "Mettre à jour" : "Publier";
    let annuler = document.createElement("button");
    annuler.type = "button";
    annuler.textContent = "Fermer";
    actions.appendChild(publier);
    if (partage) {
        let retirer = document.createElement("button");
        retirer.type = "button";
        retirer.textContent = "Retirer le partage";
        retirer.addEventListener("click", async function() {
            retirer.disabled = true;
            let rep = await db.rpc("retirer_tenue_partagee", { p_id: partage.id });
            if (rep.error) {
                message.textContent = rep.error.message;
                retirer.disabled = false;
                return;
            }
            await chargerMesPartages();
            ajouterBoutonsPartage(tenues);
        });
        actions.appendChild(retirer);
    }
    actions.appendChild(annuler);
    f.appendChild(actions);

    function actualiserApercu() {
        zoneDessin.textContent = "";
        let pieces = piecesDeTenue(tenue, caseMatiere.checked, caseMarque.checked);
        zoneDessin.appendChild(dessinerTenuePartagee(pieces));
        zoneDessin.appendChild(lignesPieces(pieces));
    }
    caseMatiere.addEventListener("change", actualiserApercu);
    caseMarque.addEventListener("change", actualiserApercu);
    actualiserApercu();

    annuler.addEventListener("click", function() { f.remove(); });

    publier.addEventListener("click", async function() {
        publier.disabled = true;
        message.textContent = "";
        let rep = await db.rpc("partager_tenue", {
            p_tenue_id: tenue.id,
            p_pieces: piecesDeTenue(tenue, caseMatiere.checked, caseMarque.checked),
            p_occasion: tenue.occasion || null,
            p_registre: tenue.registre || null,
            p_eclat: tenue.eclat || null,
            p_saison: tenue.saison || [],
            p_carnation: choixCarnation.value || null,
            p_sous_ton: choixSousTon.value || null,
            p_note: note.value || null
        });
        if (rep.error) {
            message.textContent = rep.error.message;
            publier.disabled = false;
            return;
        }
        await chargerMesPartages();
        ajouterBoutonsPartage(tenues);
    });

    li.appendChild(f);
}

async function ajouterBoutonsPartage(items) {
    if (!document.getElementById("liste-tenues")) { return; }
    await chargerMesPartages();
    let boutons = document.querySelectorAll("#liste-tenues .btn-modifier-tenue");
    for (let i = 0; i < boutons.length; i++) {
        let li = boutons[i].closest("li");
        if (!li) { continue; }
        let ancien = li.querySelector(".btn-partager-tenue");
        if (ancien) { ancien.remove(); }
        let ouvert = li.querySelector(".formulaire-partage");
        if (ouvert) { ouvert.remove(); }
        let id = Number(boutons[i].getAttribute("data-id"));
        let tenue = tenues.find(function(t) { return t.id === id; });
        if (!tenue) { continue; }
        let partage = mesPartages.find(function(p) { return Number(p.tenue_id) === id; });
        let b = document.createElement("button");
        b.type = "button";
        b.className = "btn-partager-tenue";
        b.textContent = partage ? (partage.statut === "masque" ? "partagée (masquée)" : "partagée ✓") : "partager";
        b.addEventListener("click", function() { ouvrirFormulairePartage(tenue, li); });
        boutons[i].insertAdjacentElement("afterend", b);
    }
}

let afficherTenuesOrigine = afficherTenues;
afficherTenues = function(items) {
    afficherTenuesOrigine(items);
    ajouterBoutonsPartage(items);
};

// ---------- Côté communauté : le fil ----------

let filFiltres = { occasion: "", registre: "" };

function nomCourt(dateTexte) {
    let d = new Date(dateTexte);
    return d.toLocaleDateString("fr-BE", { day: "numeric", month: "long" });
}

function carteTenueFil(t, rafraichir) {
    let carte = document.createElement("article");
    carte.className = "tenue-fil";

    carte.appendChild(dessinerTenuePartagee(t.pieces));

    let corps = document.createElement("div");
    corps.className = "corps-tenue-fil";

    let sig = document.createElement("div");
    sig.className = "signature-tenue";
    sig.textContent = t.signature + " · " + nomCourt(t.cree_le);
    corps.appendChild(sig);

    let qualifs = [t.occasion, t.registre, t.eclat].concat(t.saison || []).filter(Boolean);
    if (qualifs.length) {
        let q = document.createElement("div");
        q.className = "qualifs-tenue";
        q.textContent = qualifs.join(" · ");
        corps.appendChild(q);
    }
    if (t.carnation) {
        let c = document.createElement("div");
        c.className = "carnation-tenue";
        c.textContent = "Carnation " + t.carnation.toLowerCase() + (t.sous_ton ? ", sous-ton " + t.sous_ton.toLowerCase() : "");
        corps.appendChild(c);
    }

    corps.appendChild(lignesPieces(t.pieces));

    if (t.note) {
        let n = document.createElement("p");
        n.className = "note-tenue";
        n.textContent = t.note;
        corps.appendChild(n);
    }

    let actions = document.createElement("div");
    actions.className = "actions-conseil";
    if (t.le_mien) {
        let retirer = document.createElement("button");
        retirer.type = "button";
        retirer.textContent = "Retirer";
        retirer.addEventListener("click", async function() {
            retirer.disabled = true;
            let rep = await db.rpc("retirer_tenue_partagee", { p_id: t.id });
            if (rep.error) { alert(rep.error.message); retirer.disabled = false; return; }
            rafraichir();
        });
        actions.appendChild(retirer);
    } else {
        let signaler = document.createElement("button");
        signaler.type = "button";
        signaler.textContent = t.signale ? "Signalée" : "Signaler";
        signaler.disabled = !!t.signale;
        signaler.addEventListener("click", async function() {
            signaler.disabled = true;
            let rep = await db.rpc("signaler_tenue", { p_id: t.id });
            if (rep.error) { alert(rep.error.message); signaler.disabled = false; return; }
            signaler.textContent = "Signalée";
        });
        actions.appendChild(signaler);
    }
    corps.appendChild(actions);

    carte.appendChild(corps);
    return carte;
}

async function afficherFil() {
    let zone = zoneCommunaute();
    let ligne = zone.querySelector(".ligne-embleme");
    if (!ligne) { return; }
    let ancien = zone.querySelector(".fil-communaute");
    if (ancien) { ancien.remove(); }

    let fil = document.createElement("section");
    fil.className = "fil-communaute";
    ligne.insertAdjacentElement("afterend", fil);

    let titre = document.createElement("h3");
    titre.textContent = "Tenues partagées";
    fil.appendChild(titre);

    let filtres = document.createElement("div");
    filtres.className = "filtres-fil";
    function ajouterFiltre(cle, libelle, options) {
        let s = document.createElement("select");
        let vide = document.createElement("option");
        vide.value = "";
        vide.textContent = libelle;
        s.appendChild(vide);
        for (let i = 0; i < options.length; i++) {
            let o = document.createElement("option");
            o.value = options[i];
            o.textContent = options[i];
            if (filFiltres[cle] === options[i]) { o.selected = true; }
            s.appendChild(o);
        }
        s.addEventListener("change", function() {
            filFiltres[cle] = s.value;
            afficherFil();
        });
        filtres.appendChild(s);
    }
    ajouterFiltre("occasion", "Toutes les occasions", ["Quotidien", "Travail", "Date", "Soiree", "Sophistiqué", "Sport"]);
    ajouterFiltre("registre", "Tous les registres", ["Décontracté", "Intermédiaire", "Habillé"]);
    fil.appendChild(filtres);

    let liste = document.createElement("div");
    liste.className = "liste-fil";
    fil.appendChild(liste);

    let pied = document.createElement("div");
    pied.className = "pied-fil";
    fil.appendChild(pied);

    let curseur = null;

    async function charger() {
        pied.textContent = "";
        let rep = await db.rpc("lire_fil", {
            p_avant: curseur,
            p_limite: 12,
            p_occasion: filFiltres.occasion || null,
            p_registre: filFiltres.registre || null
        });
        if (rep.error) {
            pied.textContent = "Impossible de charger le fil : " + rep.error.message;
            return;
        }
        if (!fil.isConnected) { return; }
        let d = rep.data;
        for (let i = 0; i < d.tenues.length; i++) {
            liste.appendChild(carteTenueFil(d.tenues[i], afficherFil));
        }
        if (d.tenues.length) {
            curseur = d.tenues[d.tenues.length - 1].cree_le;
        }
        if (!liste.children.length) {
            let p = document.createElement("p");
            p.className = "fil-vide";
            p.textContent = d.peut_partager
                ? "Aucune tenue partagée pour l'instant. Dans Mes tenues, le bouton « partager » publie la première."
                : "Aucune tenue partagée pour l'instant. Valide ton emblème pour pouvoir partager les tiennes.";
            pied.appendChild(p);
        }
        if (d.plus) {
            let b = document.createElement("button");
            b.type = "button";
            b.className = "voir-plus-fil";
            b.textContent = "Voir plus";
            b.addEventListener("click", charger);
            pied.appendChild(b);
        }
    }
    await charger();
}

// Le fil est accroché à chaque dessin de l'écran de l'emblème (ouverture de Découvrir,
// relance, validation) : il ne peut donc plus être effacé par un redessin.
let dessinerEcranEmblemeOrigine = dessinerEcranEmbleme;
dessinerEcranEmbleme = async function() {
    await dessinerEcranEmblemeOrigine();
    try {
        await afficherFil();
    } catch (err) {
        console.log("Fil indisponible :", err);
    }
};