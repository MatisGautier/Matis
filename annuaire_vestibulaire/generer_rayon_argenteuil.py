#!/usr/bin/env python3
"""Fiche PDF : kinés vestibulaires à moins de 7,5 km du CH Victor Dupouy (Argenteuil),
départements 92, 93 et 95, puis la totalité des Yvelines (78).

Données : praticiens_rayon_argenteuil.json (rayon, distances haversine depuis l'hôpital)
et praticiens_sffrv_92_78_95.json (78). Source : annuaire SFFRV.
Usage : python3 generer_rayon_argenteuil.py  ->  kines_vestibulaires_argenteuil_7-5km_78.pdf
"""
import json
from datetime import date

from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.units import mm
from reportlab.platypus import BaseDocTemplate, Frame, FrameBreak, PageTemplate, Paragraph, Spacer

from generer_annuaire import (BLEU, GLOSSAIRE, ICI, VILLES, bloc, st_dep, st_glo, st_sous, st_titre, st_txt)

st_sousdep = ParagraphStyle("sousdep", parent=st_dep, fontSize=10.5, leading=13, spaceBefore=4, spaceAfter=3)

RAYON = ICI / "praticiens_rayon_argenteuil.json"
TOUS = ICI / "praticiens_sffrv_92_78_95.json"
SORTIE = ICI / "kines_vestibulaires_argenteuil_7-5km_78.pdf"


def km(x: float) -> str:
    return f"{x:.1f}".replace(".", ",")


def main() -> None:
    r = json.loads(RAYON.read_text(encoding="utf-8"))
    tous = json.loads(TOUS.read_text(encoding="utf-8"))
    consulte = date.fromisoformat(r["consulte_le"]).strftime("%d/%m/%Y")
    rayon = km(r["rayon_km"])

    marge = 16 * mm
    larg, haut = A4
    entete_h, pied_h = 26 * mm, 22 * mm
    col_w = (larg - 2 * marge - 8 * mm) / 2
    corps_h = haut - 2 * marge - entete_h - pied_h
    y0 = marge + pied_h
    kw = dict(leftPadding=0, rightPadding=0, topPadding=0, bottomPadding=0)
    cadres = [Frame(marge, y0, col_w, corps_h, id="g", **kw),
              Frame(marge + col_w + 8 * mm, y0, col_w, corps_h, id="d", **kw)]

    def decor(c, doc):
        c.saveState()
        p = Paragraph("Kinésithérapie vestibulaire", st_titre)
        p.wrapOn(c, larg - 2 * marge, 30)
        p.drawOn(c, marge, haut - marge - 20)
        s = Paragraph(f"Praticiens à moins de {rayon} km du Centre hospitalier Victor Dupouy (Argenteuil) "
                      f"dans le 92 et le 95, cabinet le plus proche du 93, et ensemble des Yvelines (78). Distances à vol d'oiseau. "
                      f"Source : annuaire de la SFFRV (sffrv.com), consulté le {consulte}.", st_sous)
        s.wrapOn(c, larg - 2 * marge, 40)
        s.drawOn(c, marge, haut - marge - 20 - s.height - 3)
        c.setStrokeColor(BLEU)
        c.setLineWidth(1)
        c.line(marge, haut - marge - entete_h + 2 * mm, larg - marge, haut - marge - entete_h + 2 * mm)
        c.setLineWidth(0.4)
        c.line(marge, marge + pied_h - 3 * mm, larg - marge, marge + pied_h - 3 * mm)
        g = Paragraph("<b>Abréviations du matériel :</b> " + " · ".join(f"<b>{a}</b> {b}" for a, b in GLOSSAIRE)
                      + ". Liste non exhaustive ; coordonnées à vérifier par téléphone avant rendez-vous.", st_glo)
        g.wrapOn(c, larg - 2 * marge, 40)
        g.drawOn(c, marge, marge + pied_h - 5 * mm - g.height)
        c.restoreState()

    doc = BaseDocTemplate(str(SORTIE), pagesize=A4, title=f"Kinésithérapie vestibulaire – {rayon} km d'Argenteuil + 78",
                          author="SFFRV (données)")
    doc.addPageTemplates([PageTemplate(id="p", frames=cadres, onPage=decor)])

    h = [Paragraph(f"À MOINS DE {rayon} KM DU CH D'ARGENTEUIL", st_dep),
         Paragraph("<font size='8' color='#555555'>Par département, du plus proche au plus éloigné</font>",
                   st_txt),
         Spacer(1, 3)]
    for code, libelle in (("92", "92 – Hauts-de-Seine"), ("95", "95 – Val-d'Oise")):
        liste = sorted((p for p in r["praticiens"] if p["cp"].startswith(code)), key=lambda p: p["distance_km"])
        if liste:
            h.append(Paragraph(libelle, st_sousdep))
            h += [bloc(p, note=f"<font color='#1F3A5F'>≈ {km(p['distance_km'])} km de l'hôpital</font>")
                  for p in liste]
    ajout = r.get("ajout_93_hors_rayon", [])
    if ajout:
        h += [Paragraph("93 – SEINE-SAINT-DENIS", st_dep),
              Paragraph(f"<font size='8' color='#555555'>Aucun praticien du 93 à moins de {rayon} km ; "
                        "cabinet le plus proche, hors rayon</font>", st_txt),
              Spacer(1, 5)]
        h += [bloc(p, note=f"<font color='#1F3A5F'>≈ {km(p['distance_km'])} km de l'hôpital</font>")
              for p in ajout]
    h += [FrameBreak(), Paragraph("78 – YVELINES", st_dep)]
    y78 = sorted((p for p in tous["praticiens"] if p["cp"].startswith("78")),
                 key=lambda p: (VILLES.get(p["ville"], p["ville"]), p["nom"]))
    h += [bloc(p) for p in y78]
    doc.build(h)
    print(f"{SORTIE.name} : {len(r['praticiens'])} dans le rayon + {len(y78)} dans le 78")


if __name__ == "__main__":
    main()
