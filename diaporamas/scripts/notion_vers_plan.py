#!/usr/bin/env python3
"""Reconstruit un plan de cours (JSON, format de construire_diapos.py) depuis une page Notion.

Inverse de scripts/plan_vers_notion.py (relecteur.md, point 3 quater).

Usage : python3 notion_vers_plan.py <page> <plan.json> [--titre "Titre"] [--categorie Pathologie]
  <page> : résultat de notion-fetch, soit le JSON complet enregistré par l'outil
           (champ "text"), soit le texte de la page (Notion-flavored Markdown).
Affiche le nombre de blocs et les avertissements (bloc sans source, élément non reconnu).

Correspondance (notion.md, section 2) :
  encadré 🎓            -> titre (sous_titre, auteur, date « Version du … »)
  <table-of-contents /> -> plan (puces = titres des parties)
  ## Partie             -> section ; dépliant 🔬 -> section « Pour aller plus en profondeur »
  ### Titre             -> contenu / tableau / colonnes (selon ce qui suit)
  encadrés 🔁 ✅ 📌     -> retenir ; ⭐ -> phares ; dépliant 📚 -> references
  🔀 -> schéma flux ; colonnes de 📊 -> schéma chiffres ; image -> schéma image ; 👉 -> conclusion
  <p color="gray">Sources : … · …</p> -> sources
L'encadré 📄 (lien du PDF) et le dépliant ✅ Corrigé (enveloppe) sont ignorés.
"""
import json
import re
import sys


def nettoie(txt):
    """Notion -> texte du plan : <b> -> **, couleurs retirées, échappements retirés."""
    t = str(txt)
    t = re.sub(r"<br\s*/?>", "\n", t)
    t = re.sub(r"</?span[^>]*>", "", t)
    t = re.sub(r"</?(i|u|s|em|strong)>", "", t)
    t = re.sub(r"<b>(.*?)</b>", r"**\1**", t)
    t = re.sub(r"\[([^\]]*)\]\(([^)]*)\)", lambda m: m.group(2) if m.group(1) == m.group(2) else m.group(1), t)
    t = t.replace("&lt;", "<").replace("&gt;", ">").replace("&amp;", "&")
    t = re.sub(r"\\([\\<>|_*\[\]#~`$-])", r"\1", t)
    t = re.sub(r"\*\*\s*\*\*", "", t)
    return t.strip()


def sans_gras(txt):
    return nettoie(txt).replace("**", "")


def lire_page(chemin):
    brut = open(chemin, encoding="utf-8").read()
    titre = None
    try:
        j = json.loads(brut)
        brut = j.get("text", brut)
        titre = j.get("title")
    except ValueError:
        pass
    m = re.search(r"<content>\n?(.*?)</content>", brut, re.S)
    if m:
        brut = m.group(1)
    if titre is None:
        mt = re.search(r'"title":"([^"]*)"', brut)
        titre = mt.group(1) if mt else ""
    return titre, brut.split("\n")


def bloc_balise(lignes, i, ouvre, ferme):
    """Renvoie (contenu, index après la balise fermante), en gérant l'imbrication."""
    prof, j, contenu = 0, i, []
    while j < len(lignes):
        l = lignes[j].strip()
        if l.startswith(ouvre):
            prof += 1
        if l.startswith(ferme):
            prof -= 1
            if prof == 0:
                return contenu[1:], j + 1
        contenu.append(lignes[j])
        j += 1
    return contenu[1:], j


def icone(l):
    m = re.match(r'<callout icon="([^"]*)"', l.strip())
    return m.group(1) if m else None


def puces_de(lignes):
    out = []
    for l in lignes:
        if re.match(r"^\t+- ", l):
            out.append("- " + nettoie(l.strip()[2:]))
        elif l.startswith("- "):
            out.append(nettoie(l[2:]))
        elif re.match(r"^\d+\. ", l):
            out.append(nettoie(l))
    return out


def sources_de(lignes):
    txt = " ".join(x.strip() for x in lignes if x.strip())
    txt = re.sub(r"^Sources\s*:\s*", "", nettoie(txt).replace("**", ""))
    return [s.strip() for s in txt.split(" · ") if s.strip()]


def convertir(titre_page, lignes, titre_cours=None, categorie=""):
    diapos, avert, sections = [], [], []
    courant = None

    def poser(sc):
        """Range un visuel sans écraser celui du bloc (cas du 513, puis du 110 : image + chiffres)."""
        for cle in ("schema", "schema2"):
            if not courant.get(cle):
                courant[cle] = sc
                return
        avert.append(f"3e visuel non repris dans « {courant['titre'][:30]} » : {sc['type']} {sc.get('url', '')[:60]}")

    def fermer():
        nonlocal courant
        if courant is not None:
            if courant["type"] == "contenu" and not courant.get("puces"):
                courant.pop("puces", None)
            diapos.append(courant)
        courant = None

    i = 0
    while i < len(lignes):
        l = lignes[i]
        s = l.strip()
        ic = icone(s)
        if not s or s == "---" or s == "</toggle>":
            i += 1
            continue
        if s.startswith("<table-of-contents"):
            fermer()
            diapos.append({"type": "plan", "titre": "Plan", "puces": None})
            i += 1
            continue
        if ic == "🎓":
            fermer()
            corps, i = bloc_balise(lignes, i, "<callout", "</callout>")
            morceaux = [nettoie(x) for x in re.split(r"<br\s*/?>|\\$", "\n".join(corps).replace("\\\n", "<br />")) if x.strip()]
            morceaux = [m.replace("**", "").strip() for m in "\n".join(morceaux).split("\n") if m.strip()]
            date = next((m.replace("Version du", "").strip() for m in morceaux if m.startswith("Version du")), "")
            autres = [m for m in morceaux if not m.startswith("Version du")]
            diapos.append({"type": "titre", "titre": titre_page, "sous_titre": autres[0] if autres else "",
                           "auteur": autres[1] if len(autres) > 1 else "", "date": date})
            continue
        if ic == "📄":
            _, i = bloc_balise(lignes, i, "<callout", "</callout>")
            continue
        if s.startswith("<toggle"):
            fermer()
            entete = lignes[i + 1].strip() if i + 1 < len(lignes) else ""
            if "profondeur" in entete.lower():
                diapos.append({"type": "section", "titre": "Pour aller plus en profondeur"})
                sections.append("Pour aller plus en profondeur")
                i += 2
                continue
            if entete.startswith("📚"):
                corps, i = bloc_balise(lignes, i, "<toggle", "</toggle>")
                diapos.append({"type": "references", "titre": nettoie(entete[1:]).strip(),
                               "puces": [sans_gras(x[2:]) for x in corps if x.startswith("- ")]})
                continue
            i += 2  # enveloppe (Corrigé, diaporama…) : on garde le contenu
            continue
        if s.startswith("## "):
            fermer()
            t = nettoie(s[3:])
            diapos.append({"type": "section", "titre": t})
            sections.append(t)
            i += 1
            continue
        if s.startswith("### "):
            fermer()
            courant = {"type": "contenu", "titre": nettoie(s[4:]), "puces": []}
            i += 1
            continue
        if ic in ("🔁", "✅", "📌"):
            fermer()
            corps, i = bloc_balise(lignes, i, "<callout", "</callout>")
            corps = [x for x in corps]
            t = nettoie(corps[0]).replace("**", "") if corps else ""
            reste = [x for x in corps[1:] if x.strip()]
            message = next((nettoie(x) for x in reste if not x.startswith("- ")), "")
            courant = {"type": "retenir", "titre": t, "message": message, "puces": puces_de(reste)}
            continue
        if ic == "⭐":
            fermer()
            corps, i = bloc_balise(lignes, i, "<callout", "</callout>")
            t = sans_gras(corps[0]) if corps else "Articles phares"
            diapos.append({"type": "phares", "titre": t, "puces": [sans_gras(x[2:]) for x in corps[1:] if x.startswith("- ")]})
            continue
        if s.startswith('<p color="gray">'):
            corps, i = bloc_balise(lignes, i, "<p", "</p>") if s == '<p color="gray">' else ([s[len('<p color="gray">'):].replace("</p>", "")], i + 1)
            if courant is None:
                avert.append(f"sources sans bloc : {' '.join(corps)[:60]}")
            else:
                courant["sources"] = sources_de(corps)
                fermer()
            continue
        if courant is None:
            avert.append(f"ligne hors bloc ignorée : {s[:70]}")
            i += 1
            continue
        # contenu d'un bloc ###
        if ic == "🔀":
            corps, i = bloc_balise(lignes, i, "<callout", "</callout>")
            corps = [x.strip() for x in corps if x.strip()]
            sc = {"type": "flux", "sens": "horizontal",
                  "etapes": [nettoie(e) for e in corps[0].split(" → ")] if corps else []}
            leg = [x for x in corps[1:] if x.startswith("<i>")]
            if leg:
                sc["legende"] = nettoie(leg[0])
            poser(sc)
            continue
        if ic == "👉":
            corps, i = bloc_balise(lignes, i, "<callout", "</callout>")
            courant["conclusion"] = " ".join(nettoie(x) for x in corps if x.strip())
            continue
        if s.startswith("<columns>"):
            corps, i = bloc_balise(lignes, i, "<columns>", "</columns>")
            texte = "\n".join(corps)
            if '<callout icon="📊"' in texte:
                elems = re.findall(r'<callout icon="📊"[^>]*>\s*(.*?)\s*</callout>', texte, re.S)
                el = []
                for e in elems:
                    parts = re.split(r"<br\s*/?>|\\\n", e, maxsplit=1)
                    el.append([sans_gras(parts[0]), nettoie(parts[1]) if len(parts) > 1 else ""])
                poser({"type": "chiffres", "elements": el})
            else:
                cols = []
                for c in re.findall(r"<column>(.*?)</column>", texte, re.S):
                    cl = c.strip().split("\n")
                    ct = sans_gras(cl[0]) if cl and cl[0].startswith("<b>") else ""
                    cols.append({"titre": ct, "puces": puces_de(cl[1:] if ct else cl)})
                courant["type"] = "colonnes"
                courant["colonnes"] = cols
                courant.pop("puces", None)
            continue
        if s.startswith("|"):
            rangs = []
            while i < len(lignes) and lignes[i].strip().startswith("|"):
                r = lignes[i].strip()
                if not re.match(r"^\|(\s*:?-+:?\s*\|)+$", r):
                    cells = re.split(r"(?<!\\)\|", r.strip("|"))
                    rangs.append([nettoie(c.strip()) for c in cells])
                i += 1
            courant["type"] = "tableau"
            courant["lignes"] = rangs
            if not courant.get("puces"):
                courant.pop("puces", None)
            continue
        m = re.match(r"^!\[(.*?)\]\((\S+?)\)$", s) or None
        mi = re.match(r'^<image source="([^"]+)">(.*?)</image>$', s)
        if m or mi:
            url, cap = (m.group(2), m.group(1)) if m else (mi.group(1), mi.group(2))
            poser({"type": "image", "url": url, "credit": nettoie(cap)})
            i += 1
            continue
        if s.startswith("- ") or re.match(r"^\d+\. ", s) or re.match(r"^\t+- ", l):
            courant.setdefault("puces", []).extend(puces_de([l]))
            i += 1
            continue
        avert.append(f"ligne non reconnue dans « {courant['titre'][:30]} » : {s[:70]}")
        i += 1
    fermer()
    for d in diapos:
        if d["type"] == "plan":
            d["puces"] = [x for x in sections if x not in ("Testez-vous",)]
    for n, d in enumerate(diapos, 1):
        if d["type"] not in ("titre", "plan", "section", "phares", "references") and not d.get("sources"):
            avert.append(f"bloc {n} sans source : {d.get('titre', '')[:50]}")
    plan = {"titre": titre_cours or re.sub(r"^[\d,\.]+\s*·\s*", "", titre_page), "categorie": categorie, "diapos": diapos}
    return plan, avert


def main():
    a = sys.argv[1:]
    titre = categorie = None
    if "--titre" in a:
        k = a.index("--titre"); titre = a[k + 1]; del a[k:k + 2]
    if "--categorie" in a:
        k = a.index("--categorie"); categorie = a[k + 1]; del a[k:k + 2]
    titre_page, lignes = lire_page(a[0])
    plan, avert = convertir(titre_page, lignes, titre, categorie or "")
    json.dump(plan, open(a[1], "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    print(f"{len(plan['diapos'])} blocs")
    for x in avert:
        print("AVERTISSEMENT :", x)


if __name__ == "__main__":
    main()
