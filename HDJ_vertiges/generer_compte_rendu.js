const fs = require("fs");
const {
  Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell, WidthType, ShadingType,
  BorderStyle, AlignmentType, TabStopType, LevelFormat, CheckBox, Footer, Header, PageNumber,
  VerticalAlign, ImageRun,
} = require("docx");

// ---------------------------------------------------------------- constantes
const FONT = "Calibri";
const C = { navy: "1F3864", head: "D9E2F3", sub: "F2F2F2", grey: "595959", line: "8C8C8C", border: "A6A6A6" };
const PAGE_W = 11906, MARGIN = 1020, CW = PAGE_W - 2 * MARGIN; // 9866 dxa
const SZ = 20;   // 10 pt tableaux
const BODY = 21; // 10,5 pt texte

// ---------------------------------------------------------------- briques
const t = (text, o = {}) => new TextRun({ text, font: FONT, size: o.size || SZ, ...o });
const P = (children, o = {}) => new Paragraph({
  children: typeof children === "string" ? [t(children)] : children,
  spacing: { before: 0, after: o.after ?? 40, line: o.line ?? 252 }, ...o,
});
const box = () => new CheckBox({ checked: false, checkedState: { value: "2612" }, uncheckedState: { value: "2610" } });
const cb = (label, o = {}) => [box(), t(" " + label, o)];
// plusieurs options sur une ligne
const opts = (labels, o = {}) => P(labels.flatMap((l, i) => [...(i ? [t("     ")] : []), ...cb(l, o)]), { after: o.after ?? 30 });
// une option par ligne
const optList = (labels, o = {}) => labels.map((l) => P(cb(l, o), { after: 20 }));
// ligne à compléter « Label ........ » sur une largeur donnée
const fill = (label, width, o = {}) => new Paragraph({
  tabStops: [{ type: TabStopType.RIGHT, position: Math.max(width, 300), leader: "dot" }],
  spacing: { before: o.before ?? 0, after: o.after ?? 30, line: 276 },
  indent: o.indent ? { left: o.indent } : undefined,
  children: [...(o.box ? [box(), t(" ")] : []), t(label, { bold: o.bold, italics: o.italics, color: o.color }), t("\t", { color: C.line })],
});

const B = (c = C.border) => ({ style: BorderStyle.SINGLE, size: 4, color: c });
const ALL = { top: B(), bottom: B(), left: B(), right: B(), insideHorizontal: B(), insideVertical: B() };

// cellule : contenu = string | Paragraph[]
const cell = (content, width, o = {}) => new TableCell({
  children: typeof content === "string" ? [P([t(content, { bold: o.bold, italics: o.italics, color: o.color })], { alignment: o.align })] : content,
  width: { size: width, type: WidthType.DXA },
  shading: o.fill ? { type: ShadingType.CLEAR, color: "auto", fill: o.fill } : undefined,
  margins: { top: 50, bottom: 50, left: 90, right: 90 },
  verticalAlign: o.v || VerticalAlign.CENTER, columnSpan: o.span, rowSpan: o.rowSpan,
});
const H = (txt, w, o = {}) => cell(txt, w, { bold: true, fill: C.head, ...o });     // en-tête bleu clair
const S = (txt, w, o = {}) => cell(txt, w, { italics: true, fill: C.sub, ...o });  // sous-en-tête gris

const table = (widths, rows) => new Table({
  width: { size: widths.reduce((a, b) => a + b, 0), type: WidthType.DXA }, columnWidths: widths, borders: ALL,
  rows: rows.map((r) => (r instanceof TableRow ? r : new TableRow({ cantSplit: true, children: r }))),
});
const headerRow = (cells) => new TableRow({ tableHeader: true, cantSplit: true, children: cells });

// titres
const sec = (n, title, pb = false) => new Paragraph({
  keepNext: true, pageBreakBefore: pb, spacing: { before: 280, after: 120 },
  shading: { type: ShadingType.CLEAR, color: "auto", fill: C.navy },
  children: [t(` ${n}.  ${title}`, { bold: true, color: "FFFFFF", size: 24 })],
});
const sub = (n, title) => new Paragraph({
  keepNext: true, spacing: { before: 160, after: 80 },
  border: { bottom: { style: BorderStyle.SINGLE, size: 6, color: C.navy, space: 2 } },
  children: [t(`${n}  ${title}`, { bold: true, color: C.navy, size: 22 })],
});
const note = (txt) => P([t(txt, { size: 17, italics: true, color: C.grey })], { after: 20 });
const gap = (a = 60) => P("", { after: a });
const bullet = (txt) => new Paragraph({ numbering: { reference: "puces", level: 0 }, spacing: { after: 30, line: 264 }, children: [t(txt, { size: BODY })] });
const body = (runs, o = {}) => P(typeof runs === "string" ? [t(runs, { size: BODY })] : runs, { after: 80, line: 276, ...o });

// ============================================================================
//  CONTENU
// ============================================================================
const out = [];

// ---------------------------------------------------------------- titre + identité
out.push(P([t("COMPTE RENDU D’HOSPITALISATION DE JOUR", { bold: true, size: 30, color: C.navy })], { after: 20 }));
out.push(P([t("Exploration des vertiges et des troubles de l’équilibre", { size: 24, color: C.grey })], {
  after: 160, border: { bottom: { style: BorderStyle.SINGLE, size: 12, color: C.navy, space: 4 } },
}));
{
  const w = [CW / 2, CW / 2], iw = w[0] - 180;
  out.push(table(w, [
    [H("Patient(e)", w[0]), H("Équipe de soins", w[1])],
    [cell([
      fill("Nom, prénom : ", iw), fill("Date de naissance : ", iw), fill("N° IPP : ", iw), fill("Date de l’HDJ : ", iw),
    ], w[0], { v: VerticalAlign.TOP }), cell([
      fill("Médecin ORL : Dr ", iw), fill("Masseur-kinésithérapeute : ", iw), fill("Médecin adresseur : Dr ", iw), fill("Médecin traitant : Dr ", iw),
    ], w[1], { v: VerticalAlign.TOP })],
  ]));
}

// ---------------------------------------------------------------- 1. MOTIF
out.push(sec(1, "MOTIF D’HOSPITALISATION"));
out.push(body("Hospitalisation de jour pour exploration étiologique de vertiges et/ou de troubles de l’équilibre, dans le cadre d’une évaluation vestibulaire clinique et instrumentale."));

// ---------------------------------------------------------------- 2. HISTOIRE
out.push(sec(2, "HISTOIRE DE LA MALADIE"));
out.push(sub("2.1", "Début des symptômes"));
{
  const w = [CW];
  out.push(table(w, [[cell([
    P([t("Date de la première apparition : ", { bold: true }), t("....... / ....... / ............")], { after: 40 }),
    P([t("Mode d’installation :  ", { bold: true }), ...cb("brutal"), t("     "), ...cb("progressif")], { after: 40 }),
    fill("Circonstances de la première apparition : ", CW - 180, { bold: true }),
    fill("", CW - 180),
  ], CW, { v: VerticalAlign.TOP })]]));
}

out.push(sub("2.2", "Caractéristiques du vertige"));
{
  const w = [2300, 2100, 2966, 2500];
  out.push(table(w, [
    headerRow([H("Type", w[0]), H("Durée des épisodes", w[1]), H("Conditions d’apparition", w[2]), H("Évolution dans le temps", w[3])]),
    [
      cell(optList(["Rotatoire", "Non rotatoire (instabilité, pseudo-ébriété)", "Chute"]), w[0], { v: VerticalAlign.TOP }),
      cell([...optList(["Secondes", "Minutes", "Heures", "Continue (jours)"]), fill("Fréquence : ", w[1] - 180, { before: 40 })], w[1], { v: VerticalAlign.TOP }),
      cell([...optList(["Spontanée", "Mouvement de la tête", "Rotation du corps", "Changement de position (coucher, lever, se retourner au lit)",
        "Orthostatisme", "Effort, toux, bruit fort", "Environnement visuel chargé"]), fill("", w[2] - 180, { box: true })], w[2], { v: VerticalAlign.TOP }),
      cell([...optList(["Amélioration spontanée", "Amélioration sous traitement :"]), fill("", w[3] - 180, { indent: 280 }),
        ...optList(["Persistance des symptômes"]), fill("Intensité (EVA /10) : ", w[3] - 180, { before: 40 })], w[3], { v: VerticalAlign.TOP }),
    ],
    [S("Période intercritique", w[0] + w[1], { span: 2 }), S("Position de confort", w[2] + w[3], { span: 2 })],
    [cell([opts(["symptomatique", "asymptomatique"])], w[0] + w[1], { span: 2 }), cell([fill("", w[2] + w[3] - 180)], w[2] + w[3], { span: 2 })],
  ]));
}

out.push(sub("2.3", "Signes associés"));
{
  const w = [2466, 2466, 2467, 2467];
  out.push(table(w, [
    headerRow([H("Neurovégétatifs", w[0]), H("Oculaires", w[1]), H("Cochléaires", w[2]), H("Douleurs", w[3])]),
    [
      cell(optList(["Nausées", "Vomissements", "Pâleur, sueurs", "Bradycardie"]), w[0], { v: VerticalAlign.TOP }),
      cell(optList(["Oscillopsies", "Diplopie", "Flou visuel"]), w[1], { v: VerticalAlign.TOP }),
      cell([...optList(["Acouphènes", "Plénitude d’oreille", "Perte d’audition", "Hyperacousie"]), fill("Côté : ", w[2] - 180)], w[2], { v: VerticalAlign.TOP }),
      cell([...optList(["Céphalées", "Photo / phonophobie", "Otalgie", "Cervicalgies"]), fill("", w[3] - 180)], w[3], { v: VerticalAlign.TOP }),
    ],
    [S("Neurologiques", w[0]), cell([opts(["Déficit moteur ou sensitif", "Dysarthrie", "Dysphagie", "Trouble de la marche"])], w[1] + w[2] + w[3], { span: 3 })],
    [S("Autres", w[0]), cell([opts(["Anxiété", "Palpitations, malaise", "Perte de connaissance", "Chutes"])], w[1] + w[2] + w[3], { span: 3 })],
  ]));
}
out.push(fill("Observations : ", CW, { before: 80, italics: true }));
out.push(fill("", CW));

// ---------------------------------------------------------------- 3. ANTÉCÉDENTS
out.push(sec(3, "ANTÉCÉDENTS ET TRAITEMENTS"));
{
  const w = [2466, 2466, 2467, 2467];
  out.push(table(w, [
    headerRow([H("ORL", w[0]), H("Cardiovasculaires / neurologiques", w[1]), H("Autres", w[2]), H("Médication", w[3])]),
    [
      cell(optList(["Otite chronique, chirurgie otologique", "Surdité", "VPPB", "Maladie de Ménière", "Névrite vestibulaire"]), w[0], { v: VerticalAlign.TOP }),
      cell(optList(["HTA", "Diabète", "Tabac, dyslipidémie", "AVC / AIT", "Migraine", "Trouble du rythme"]), w[1], { v: VerticalAlign.TOP }),
      cell(optList(["Traumatisme crânien", "Syndrome infectieux récent", "Troubles visuels", "Pathologie cervicale", "Anxiété, dépression"]), w[2], { v: VerticalAlign.TOP }),
      cell(optList(["Ototoxique", "Antihypertenseurs", "Psychotropes, benzodiazépines", "Anticoagulants, antiagrégants", "Antivertigineux"]), w[3], { v: VerticalAlign.TOP }),
    ],
    [cell([fill("Traitement habituel : ", CW - 180, { bold: true }), fill("", CW - 180)], CW, { span: 4 })],
  ]));
}

// ---------------------------------------------------------------- 4. EXAMEN CLINIQUE
out.push(sec(4, "EXAMEN CLINIQUE"));
out.push(sub("4.1", "Examen ORL"));
{
  const img = fs.readFileSync(process.argv[3]);
  const w = [1700, 1700, CW - 3400];
  const rw = w[2] - 180;
  out.push(table(w, [
    headerRow([H("Otoscopie", w[0] + w[1], { span: 2 }), H("Examen ORL complémentaire", w[2])]),
    [S("OG", w[0], { align: AlignmentType.CENTER }), S("OD", w[1], { align: AlignmentType.CENTER }),
      cell([
        fill("Rhinoscopie antérieure : ", rw, { box: true, after: 90 }),
        fill("Buccopharyngoscopie : ", rw, { box: true, after: 90 }),
        fill("Examen cervical : ", rw, { box: true, after: 90 }),
        fill("Examen facial (VII) : ", rw, { box: true, after: 0 }),
      ], w[2], { rowSpan: 3, v: VerticalAlign.TOP })],
    [cell([new Paragraph({ alignment: AlignmentType.CENTER, children: [new ImageRun({ type: "gif", data: img, transformation: { width: 210, height: 117 } })] })], w[0] + w[1], { span: 2 })],
    [cell([P(cb("normale"), { after: 10 }), fill("", w[0] - 180)], w[0]), cell([P(cb("normale"), { after: 10 }), fill("", w[1] - 180)], w[1])],
  ]));
}

out.push(sub("4.2", "Paires crâniennes et examen neurologique"));
{
  const w = [1973, 1973, 1973, 1973, 1974];
  out.push(note("Cocher si normal."));
  out.push(table(w, [
    headerRow([H("III, IV, VI", w[0]), H("V", w[1]), H("VII", w[2]), H("IX, XII", w[3]), H("XI", w[4])]),
    [cell([P(cb("Oculomotricité, poursuite oculaire"))], w[0]), cell([P(cb("Sensibilité de la face"))], w[1]),
      cell([P(cb("Motricité de la face"))], w[2]), cell([P(cb("Motricité de la langue, déglutition"))], w[3]), cell([P(cb("Motricité du trapèze"))], w[4])],
    [S("Ataxie", w[0]), S("Dysarthrie", w[1]), S("Adiadococinésie (« marionnettes »)", w[2]), S("Dysmétrie (« index-nez »)", w[3]), S("Hypotonie", w[4])],
    w.map((x) => cell([opts(["présente", "absente"])], x)),
  ]));
}

out.push(sub("4.3", "Examen vestibulaire et postural"));
{
  const w = [3000, CW - 3000], rw = w[1] - 180;
  out.push(table(w, [
    headerRow([H("Épreuve", w[0]), H("Résultat", w[1])]),
    [cell("Head Impulse Test (Halmagyi)", w[0], { bold: true }), cell([opts(["normal", "saccade de rattrapage à G", "saccade de rattrapage à D"])], w[1])],
    [cell("Skew test (cover test alterné)", w[0], { bold: true }), cell([opts(["négatif", "positif : skew deviation"])], w[1])],
    [cell("Romberg", w[0], { bold: true }), cell([opts(["stable", "instabilité non latéralisée", "latéralisé à G", "latéralisé à D"])], w[1])],
    [cell("Fukuda (50 pas, yeux fermés)", w[0], { bold: true }), cell([P([t("Rotation : .......... °  vers  "), ...cb("G"), t("   "), ...cb("D"), t("     "), ...cb("normal (≤ 45°)")])], w[1])],
    [cell("Déviation des index", w[0], { bold: true }), cell([opts(["absente", "vers la G", "vers la D"])], w[1])],
    [cell("Marche", w[0], { bold: true }), cell([opts(["normale", "polygone élargi", "déviation G", "déviation D"]), fill("", rw)], w[1])],
    [cell("mCTSIB (4 conditions × 30 s)", w[0], { bold: true }), cell([
      P([t("Sol ferme YO : ....... s          Sol ferme YF : ....... s")]), P([t("Mousse YO : ....... s               Mousse YF : ....... s")]),
    ], w[1])],
  ]));
  out.push(note("YO : yeux ouverts — YF : yeux fermés."));
}

// ---------------------------------------------------------------- 5. VNS
out.push(sec(5, "VIDÉONYSTAGMOSCOPIE"));
out.push(sub("5.1", "Recherche de nystagmus"));
{
  const w = [2600, 1500, 1200, 900, CW - 6200];
  const row = (name) => [cell(name, w[0], { bold: true }), cell("", w[1]), cell("", w[2]), cell("", w[3]), cell("", w[4])];
  out.push(table(w, [
    headerRow([H("Nystagmus", w[0]), H("Sens", w[1]), H("Degré", w[2]), H("FO *", w[3]), H("Observations", w[4])]),
    row("Spontané"), row("Head Shaking Test (HST)"), row("Regard excentré (gaze)"), row("Vibrateur osseux"),
    row("Pression du CAE"), row("Hyperventilation"),
  ]));
  out.push(note("* FO : nystagmus inhibé à la fixation oculaire (oui / non)."));
}
out.push(sub("5.2", "Manœuvres positionnelles"));
{
  const w = [3000, (CW - 3000) / 2, (CW - 3000) / 2];
  out.push(table(w, [
    headerRow([H("Nystagmus / symptômes", w[0]), H("OG", w[1], { align: AlignmentType.CENTER }), H("OD", w[2], { align: AlignmentType.CENTER })]),
    [cell("Dix et Hallpike", w[0], { bold: true }), cell("", w[1]), cell("", w[2])],
    [cell("Roulis (Pagnini-McClure)", w[0], { bold: true }), cell("", w[1]), cell("", w[2])],
    [cell("Semont diagnostique **", w[0], { bold: true }), cell("", w[1]), cell("", w[2])],
    [cell("Conclusion", w[0], { italics: true, fill: C.sub }), cell([P([...cb("tests négatifs"), t("     "), ...cb("VPPB — canal : .................... côté : ..........")])], w[1] + w[2], { span: 2 })],
  ]));
  out.push(note("** Manœuvre de Semont diagnostique."));
}

// ---------------------------------------------------------------- 6. VNG
out.push(sec(6, "VIDÉONYSTAGMOGRAPHIE"));
out.push(sub("6.1", "Video Head Impulse Test (vHIT)"));
{
  const w = [2600, 1500, 1500, CW - 5600];
  const row = (name) => [cell(name, w[0], { bold: true }), cell("", w[1]), cell("", w[2]), cell([opts(["aucune", "cachées", "visibles"])], w[3])];
  out.push(table(w, [
    headerRow([H("Canal semi-circulaire", w[0]), H("Gain G", w[1], { align: AlignmentType.CENTER }), H("Gain D", w[2], { align: AlignmentType.CENTER }), H("Saccades de rattrapage", w[3])]),
    row("Latéral (horizontal)"), row("Antérieur"), row("Postérieur"),
  ]));
  out.push(note("Repères indicatifs : gain ≥ 0,8 pour le canal latéral, ≥ 0,7 pour les canaux verticaux (à adapter aux normes de l’appareil)."));
}
out.push(sub("6.2", "Examen oculomoteur"));
{
  const w = [2600, CW - 2600];
  out.push(table(w, [
    headerRow([H("Épreuve", w[0]), H("Observations", w[1])]),
    [cell("Poursuite oculaire", w[0], { bold: true }), cell("Normale, régulière et symétrique.", w[1])],
    [cell("Saccades", w[0], { bold: true }), cell("Latence, vitesse et précision dans les limites de la normale.", w[1])],
    [cell("Test optocinétique", w[0], { bold: true }), cell("Réponses présentes et symétriques.", w[1])],
  ]));
}
out.push(sub("6.3", "Tests cinétiques (fauteuil rotatoire)"));
{
  const w = [2600, CW - 2600];
  out.push(table(w, [
    headerRow([H("Épreuve", w[0]), H("Observations", w[1])]),
    [cell("BURST (test impulsionnel)", w[0], { bold: true }), cell("", w[1])],
    [cell("VOR (réflexe vestibulo-oculaire)", w[0], { bold: true }), cell("", w[1])],
    [cell("VVOR (réflexe visuo-vestibulo-oculaire)", w[0], { bold: true }), cell("", w[1])],
    [cell("IFO (inhibition par la fixation oculaire)", w[0], { bold: true }), cell("", w[1])],
  ]));
}
out.push(sub("6.4", "Épreuve calorique"));
{
  const w = [2600, 2400, 2400, CW - 7400];
  out.push(table(w, [
    headerRow([H("Oreille", w[0]), H("VPL irrigation chaude (°/s)", w[1], { align: AlignmentType.CENTER }), H("VPL irrigation froide (°/s)", w[2], { align: AlignmentType.CENTER }), H("Total (°/s)", w[3], { align: AlignmentType.CENTER })]),
    [cell("OG", w[0], { bold: true }), cell("", w[1]), cell("", w[2]), cell("", w[3])],
    [cell("OD", w[0], { bold: true }), cell("", w[1]), cell("", w[2]), cell("", w[3])],
    [cell("Déficit unilatéral (Jongkees)", w[0], { bold: true, fill: C.sub }), cell("........ %  côté : ........", w[1] + w[2] + w[3], { span: 3 })],
    [cell("Prépondérance directionnelle", w[0], { bold: true, fill: C.sub }), cell("........ %  vers : ........", w[1] + w[2] + w[3], { span: 3 })],
    [cell("Conclusion", w[0], { bold: true, fill: C.sub }), cell([
      P("Réponses vestibulaires présentes et comparables des deux côtés."),
      P("Absence de prépondérance directionnelle significative."),
      P("Absence de déficit vestibulaire unilatéral significatif."),
      P("Pas d’argument en faveur d’une hyporéflectivité vestibulaire unilatérale ou bilatérale."),
    ], w[1] + w[2] + w[3], { span: 3 })],
  ]));
  out.push(note("VPL : vitesse de la phase lente du nystagmus. Seuils usuels : déficit unilatéral > 20–25 %, prépondérance directionnelle > 25–30 % (selon les normes du laboratoire)."));
}
out.push(sub("6.5", "Autres explorations"));
{
  const w = [CW];
  out.push(table(w, [[cell([
    opts(["VEMP cervicaux", "VEMP oculaires", "Posturographie", "PEA"]),
    fill("Résultats : ", CW - 180), fill("", CW - 180),
  ], CW)]]));
}

// ---------------------------------------------------------------- 7. AUDIOMÉTRIE
out.push(sec(7, "AUDIOMÉTRIE"));
out.push(sub("7.1", "Audiométrie tonale (seuils en dB HL)"));
{
  const f = ["250", "500", "1000", "2000", "4000", "8000"];
  const w = [1900, ...f.map(() => 1100), CW - 1900 - 6600];
  const row = (name) => [cell(name, w[0], { bold: true }), ...f.map((_, i) => cell("", w[i + 1])), cell("", w[7])];
  out.push(table(w, [
    headerRow([H("", w[0]), ...f.map((x, i) => H(x + " Hz", w[i + 1], { align: AlignmentType.CENTER })), H("Moyenne *", w[7], { align: AlignmentType.CENTER })]),
    row("OD — conduction aérienne"), row("OD — conduction osseuse"), row("OG — conduction aérienne"), row("OG — conduction osseuse"),
  ]));
  out.push(note("* Perte auditive moyenne sur 500, 1000, 2000 et 4000 Hz (recommandation BIAP)."));
}
out.push(sub("7.2", "Audiométrie vocale et impédancemétrie"));
{
  const w = [3200, (CW - 3200) / 2, (CW - 3200) / 2];
  out.push(table(w, [
    headerRow([H("", w[0]), H("OG", w[1], { align: AlignmentType.CENTER }), H("OD", w[2], { align: AlignmentType.CENTER })]),
    [cell("Audiométrie vocale (seuil d’intelligibilité)", w[0], { bold: true }), cell("", w[1]), cell("", w[2])],
    [cell("Tympanométrie (type)", w[0], { bold: true }), cell("", w[1]), cell("", w[2])],
    [cell("Réflexes stapédiens", w[0], { bold: true }), cell("", w[1]), cell("", w[2])],
    [cell("Conclusion", w[0], { bold: true, fill: C.sub }), cell("", w[1] + w[2], { span: 2 })],
  ]));
}

// ---------------------------------------------------------------- 8. HYPOTENSION ORTHOSTATIQUE
out.push(sec(8, "RECHERCHE D’HYPOTENSION ORTHOSTATIQUE"));
{
  const w = [3000, 2300, 1800, CW - 7100];
  out.push(table(w, [
    headerRow([H("Mesure", w[0]), H("PAS / PAD (mmHg)", w[1], { align: AlignmentType.CENTER }), H("FC (bpm)", w[2], { align: AlignmentType.CENTER }), H("Symptômes", w[3])]),
    [cell("Couché (après 5 min de repos)", w[0], { bold: true }), cell("", w[1]), cell("", w[2]), cell("", w[3])],
    [cell("Debout à 1 min", w[0], { bold: true }), cell("", w[1]), cell("", w[2]), cell("", w[3])],
    [cell("Debout à 3 min", w[0], { bold: true }), cell("", w[1]), cell("", w[2]), cell("", w[3])],
    [cell("Conclusion", w[0], { bold: true, fill: C.sub }), cell([opts(["absence d’hypotension orthostatique", "hypotension orthostatique"])], w[1] + w[2] + w[3], { span: 3 })],
  ]));
  out.push(note("Hypotension orthostatique : baisse de la PAS ≥ 20 mmHg et/ou de la PAD ≥ 10 mmHg dans les 3 minutes suivant le passage en position debout."));
}

// ---------------------------------------------------------------- 9. IMAGERIE
out.push(sec(9, "EXAMEN RADIOLOGIQUE"));
{
  const w = [CW];
  out.push(table(w, [[cell([
    opts(["Non réalisé", "IRM cérébrale et des angles ponto-cérébelleux", "Scanner des rochers"]),
    fill("Date et résultat : ", CW - 180), fill("", CW - 180),
  ], CW)]]));
}

// ---------------------------------------------------------------- 10. BILAN KINÉ
out.push(sec(10, "BILAN KINÉSITHÉRAPIQUE VESTIBULAIRE"));
{
  const w = [3300, 1500, 2700, CW - 7500];
  const row = (name, ref) => [cell(name, w[0], { bold: true }), cell("", w[1]), cell(ref, w[2], { color: C.grey }), cell("", w[3])];
  out.push(table(w, [
    headerRow([H("Évaluation", w[0]), H("Résultat", w[1], { align: AlignmentType.CENTER }), H("Repère", w[2]), H("Observations", w[3])]),
    row("EVA vertiges / instabilité", "/10"),
    row("DHI – Dizziness Handicap Inventory", "/100 — léger 16–34, modéré 36–52, sévère ≥ 54"),
    row("Appui unipodal YO, G / D (s)", "< 5 s : risque de chute"),
    row("Timed Up and Go (s)", "> 13,5 s : risque de chute"),
    row("DGI – Dynamic Gait Index", "/24 — ≤ 19 : risque de chute"),
    row("Short FES-I (peur de tomber)", "/28 — ≥ 14 : préoccupation élevée"),
    row("Dépendance visuelle", "Sensibilité aux environnements visuels"),
    row("Chutes dans les 12 derniers mois", "Nombre"),
    [cell("Conclusion", w[0], { bold: true, fill: C.sub }), cell([
      opts(["Indication à une rééducation vestibulaire", "Pas d’indication"]),
      fill("Objectifs : ", w[1] + w[2] + w[3] - 180),
    ], w[1] + w[2] + w[3], { span: 3 })],
  ]));
}

// ---------------------------------------------------------------- 11. SYNTHÈSE (texte fourni)
out.push(sec(11, "SYNTHÈSE MÉDICALE DU SÉJOUR", true));
out.push(body("Patient(e) hospitalisé(e) en HDJ pour exploration de vertiges et/ou de troubles de l’équilibre."));
out.push(body("L’évaluation clinique vestibulaire retrouve :", { after: 40 }));
["Absence de nystagmus spontané ou provoqué.", "Examen oculomoteur sans anomalie.",
  "Absence d’argument clinique en faveur d’un déficit vestibulaire périphérique.", "Tests positionnels négatifs.",
  "Équilibre statique et dynamique globalement conservé."].forEach((s) => out.push(bullet(s)));
out.push(body("L’exploration vidéonystagmographique ne met pas en évidence d’anomalie vestibulaire significative. L’audiométrie retrouve une audition dans les limites de la normale bilatéralement.", { spacing: { before: 80, after: 80, line: 276 } }));
out.push(body([t("Au total : ", { bold: true, size: BODY }), t("bilan vestibulaire clinique et instrumental globalement rassurant, sans anomalie objectivée lors des explorations réalisées.", { size: BODY })]));

// ---------------------------------------------------------------- 12–14 : listes à compléter
const fillList = (items) => items.forEach((s) => out.push(fill(s + " ", CW, { box: true, after: 60 })));
out.push(sec(12, "PROJET THÉRAPEUTIQUE ET CONDUITE À TENIR"));
fillList(["Traitement médicamenteux :", "Indication à une rééducation vestibulaire :", "Conseils et mesures de prévention :",
  "Examens complémentaires à programmer :", "Consultation spécialisée à prévoir :", "Suivi ORL :", "Suivi par le médecin traitant :"]);

out.push(sec(13, "TRAITEMENT DE SORTIE"));
fillList(["Traitement habituel poursuivi :", "Modification thérapeutique :", "Nouveau traitement :", "Traitement arrêté :"]);
out.push(P(cb("Absence de traitement médicamenteux spécifique"), { after: 60 }));

out.push(sec(14, "SUITE À DONNER ET CONTINUITÉ DES SOINS"));
["Rendez-vous médicaux :", "Examens complémentaires à réaliser :", "Soins infirmiers / rééducation vestibulaire :", "Résultats en attente :"]
  .forEach((s) => out.push(fill(s + " ", CW, { after: 60 })));

// ---------------------------------------------------------------- 15. ADMINISTRATIF
out.push(sec(15, "INFORMATION ADMINISTRATIVE (*)"));
{
  const w = [CW / 2, CW / 2], iw = w[0] - 180;
  out.push(table(w, [
    [cell([
      fill("Médecin traitant : Dr ", iw, { after: 60 }),
      P(cb("Le patient n’a pas de médecin traitant"), { after: 40 }),
      P(cb("Le patient ne souhaite pas que des informations soient transmises à son médecin traitant"), { after: 60 }),
      fill("Document remis au patient à la sortie le : ", iw, { after: 60 }),
      fill("Si non, pourquoi : ", iw, { after: 0 }),
    ], w[0], { v: VerticalAlign.TOP }), cell([
      fill("Rédigé par Dr ", iw, { after: 60 }),
      P([t("Signature :", { italics: true, color: C.grey })], { after: 700 }),
      P(cb("Document validé par le médecin", { bold: true }), { after: 40 }),
      P(cb("Document non validé par le médecin", { bold: true }), { after: 0 }),
    ], w[1], { v: VerticalAlign.TOP })],
  ]));
  out.push(note("(*) Mentions obligatoires."));
}

// ============================================================================
const doc = new Document({
  creator: "HDJ Vertiges", title: "Compte rendu HDJ Vertiges",
  styles: { default: { document: { run: { font: FONT, size: BODY } } } },
  numbering: { config: [{ reference: "puces", levels: [{ level: 0, format: LevelFormat.BULLET, text: "•", alignment: AlignmentType.LEFT,
    style: { paragraph: { indent: { left: 500, hanging: 250 } }, run: { font: FONT } } }] }] },
  sections: [{
    properties: { page: { size: { width: PAGE_W, height: 16838 }, margin: { top: 1000, bottom: 900, left: MARGIN, right: MARGIN, header: 450, footer: 400 } } },
    headers: { default: new Header({ children: [new Paragraph({
      tabStops: [{ type: TabStopType.RIGHT, position: CW }],
      border: { bottom: { style: BorderStyle.SINGLE, size: 4, color: C.border, space: 2 } },
      children: [t("[Établissement] — Service ORL — Hôpital de jour Vertiges", { size: 16, color: C.grey }), t("\tPatient : ........................................", { size: 16, color: C.grey })],
    })] }) },
    footers: { default: new Footer({ children: [new Paragraph({
      alignment: AlignmentType.RIGHT,
      children: [t("Compte rendu HDJ Vertiges — page ", { size: 16, color: C.grey }),
        new TextRun({ children: [PageNumber.CURRENT], font: FONT, size: 16, color: C.grey }), t(" / ", { size: 16, color: C.grey }),
        new TextRun({ children: [PageNumber.TOTAL_PAGES], font: FONT, size: 16, color: C.grey })],
    })] }) },
    children: out,
  }],
});
Packer.toBuffer(doc).then((b) => { fs.writeFileSync(process.argv[2], b); console.log("ok"); });
