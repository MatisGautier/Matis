#!/usr/bin/env python3
"""Génère la fiche PDF « Kinésithérapie vestibulaire » (92, 78, 95).

Données : praticiens_sffrv_92_78_95.json, extrait de l'annuaire SFFRV
(https://sffrv.com/patients/praticiens-kinesitherapeutes/).
Usage : python3 generer_annuaire.py  ->  kines_vestibulaires_92_78_95.pdf
"""
import json
from datetime import date
from pathlib import Path

from reportlab.lib.colors import HexColor
from reportlab.lib.enums import TA_LEFT
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.units import mm
from reportlab.platypus import (BaseDocTemplate, CondPageBreak, Frame, FrameBreak, KeepTogether,
                                PageTemplate, Paragraph, Spacer)

ICI = Path(__file__).resolve().parent
DONNEES = ICI / "praticiens_sffrv_92_78_95.json"
SORTIE = ICI / "kines_vestibulaires_92_78_95.pdf"

DEPARTEMENTS = [("92", "92 – HAUTS-DE-SEINE"), ("78", "78 – YVELINES"), ("95", "95 – VAL-D'OISE")]

# Compléments d'adresse absents de l'annuaire en ligne mais présents sur la fiche papier.
COMPLEMENTS = {
    "GUILLOT Thierry": "Pôle Vertiges Équilibre, Le Central Gare – Bât. AB",
    "MOAL Yann": "Hôpital privé de Versailles",
}
# Harmonisation des noms de communes.
VILLES = {"Boulogne": "Boulogne-Billancourt", "Boulogne Billancourt": "Boulogne-Billancourt",
          "Montigny Le Bretonneux": "Montigny-le-Bretonneux"}

GLOSSAIRE = [("FR", "Fauteuil rotatoire"), ("OKN", "Générateur optocinétique"),
             ("VNS", "Vidéonystagmoscopie"), ("VNG", "Vidéonystagmographie"),
             ("VHIT", "Video Head Impulse Test"), ("AVD", "Acuité visuelle dynamique"),
             ("VVS", "Verticale visuelle subjective"), ("PFS / PFD", "Plateforme statique / dynamique"),
             ("RV", "Réalité virtuelle")]

BLEU = HexColor("#1F3A5F")
GRIS = HexColor("#555555")

st_titre = ParagraphStyle("titre", fontName="Helvetica-Bold", fontSize=18, leading=22, textColor=BLEU)
st_sous = ParagraphStyle("sous", fontName="Helvetica", fontSize=8.5, leading=11, textColor=GRIS)
st_dep = ParagraphStyle("dep", fontName="Helvetica-Bold", fontSize=12.5, leading=16, textColor=BLEU,
                        spaceBefore=6, spaceAfter=4)
st_nom = ParagraphStyle("nom", fontName="Helvetica-Bold", fontSize=9.5, leading=12)
st_txt = ParagraphStyle("txt", fontName="Helvetica", fontSize=9, leading=11.5, alignment=TA_LEFT)
st_mat = ParagraphStyle("mat", fontName="Helvetica-Oblique", fontSize=7.5, leading=9.5, textColor=GRIS)
st_glo = ParagraphStyle("glo", fontName="Helvetica", fontSize=7.5, leading=9.5, textColor=GRIS)


def tel(num: str) -> str:
    chiffres = "".join(c for c in num if c.isdigit())
    return ".".join(chiffres[i:i + 2] for i in range(0, len(chiffres), 2))


def bloc(p: dict, note: str = "") -> KeepTogether:
    # Nom composé (ex. MORDEFROID-COUSTILLIÈRE Agnès) : le prénom est le dernier mot.
    *noms, prenom = p["nom"].split(" ")
    nom = " ".join(noms)
    lignes = [Paragraph(f"{nom} {prenom} <font name='Helvetica' size='8.5' color='#555555'>"
                        f"(Kinésithérapeute)</font>", st_nom)]
    comp = COMPLEMENTS.get(p["nom"]) or p["complement"]
    if comp:
        lignes.append(Paragraph(comp, st_txt))
    ville = VILLES.get(p["ville"], p["ville"])
    lignes.append(Paragraph(f"{p['adresse']}, {p['cp']} {ville}", st_txt))
    lignes.append(Paragraph(f"<b>Tél. {tel(p['tel'])}</b>", st_txt))
    if note:
        lignes.append(Paragraph(note, st_txt))
    if p["materiel"]:
        lignes.append(Paragraph(f"Matériel : {p['materiel']}", st_mat))
    lignes.append(Spacer(1, 7))
    return KeepTogether(lignes)


def main() -> None:
    d = json.loads(DONNEES.read_text(encoding="utf-8"))
    consulte = date.fromisoformat(d["consulte_le"]).strftime("%d/%m/%Y")

    marge = 16 * mm
    larg, haut = A4
    entete_h = 24 * mm
    pied_h = 22 * mm
    col_w = (larg - 2 * marge - 8 * mm) / 2
    corps_h = haut - 2 * marge - entete_h - pied_h
    y0 = marge + pied_h
    cadres = [Frame(marge, y0, col_w, corps_h, id="g", leftPadding=0, rightPadding=0, topPadding=0, bottomPadding=0),
              Frame(marge + col_w + 8 * mm, y0, col_w, corps_h, id="d",
                    leftPadding=0, rightPadding=0, topPadding=0, bottomPadding=0)]

    def decor(c, doc):
        c.saveState()
        p = Paragraph("Kinésithérapie vestibulaire", st_titre)
        p.wrapOn(c, larg - 2 * marge, 30)
        p.drawOn(c, marge, haut - marge - 20)
        s = Paragraph(f"Hauts-de-Seine (92) · Yvelines (78) · Val-d'Oise (95) — "
                      f"Source : annuaire de la SFFRV (Société Française de Formation des Rééducateurs "
                      f"Vestibulaires), sffrv.com, consulté le {consulte}.", st_sous)
        s.wrapOn(c, larg - 2 * marge, 30)
        s.drawOn(c, marge, haut - marge - 20 - s.height - 3)
        c.setStrokeColor(BLEU)
        c.setLineWidth(1)
        c.line(marge, haut - marge - entete_h + 2 * mm, larg - marge, haut - marge - entete_h + 2 * mm)
        # Pied : glossaire
        c.setLineWidth(0.4)
        c.line(marge, marge + pied_h - 3 * mm, larg - marge, marge + pied_h - 3 * mm)
        g = Paragraph("<b>Abréviations du matériel :</b> " + " · ".join(f"<b>{a}</b> {b}" for a, b in GLOSSAIRE)
                      + ". Liste non exhaustive ; coordonnées à vérifier par téléphone avant rendez-vous.", st_glo)
        g.wrapOn(c, larg - 2 * marge, 40)
        g.drawOn(c, marge, marge + pied_h - 5 * mm - g.height)
        c.restoreState()

    doc = BaseDocTemplate(str(SORTIE), pagesize=A4, title="Kinésithérapie vestibulaire – 92, 78, 95",
                          author="SFFRV (données)", leftMargin=marge, rightMargin=marge,
                          topMargin=marge, bottomMargin=marge)
    doc.addPageTemplates([PageTemplate(id="p", frames=cadres, onPage=decor)])

    histoire = []
    for code, libelle in DEPARTEMENTS:
        liste = sorted((p for p in d["praticiens"] if p["cp"].startswith(code)),
                       key=lambda p: (VILLES.get(p["ville"], p["ville"]), p["nom"]))
        if code == "78":
            histoire.append(FrameBreak())  # 92 à gauche ; 78 et 95 à droite
        histoire += [CondPageBreak(40 * mm), Paragraph(libelle, st_dep)]
        histoire += [bloc(p) for p in liste]
    doc.build(histoire)
    print(f"{SORTIE.name} : {len(d['praticiens'])} praticiens")


if __name__ == "__main__":
    main()
