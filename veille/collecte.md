# Agent « Collecte » de la veille vestibulaire

**Tu tournes le lundi, le mercredi et le vendredi seulement** (consigne de Matis du 28/11/2026 : plus de veille le mardi et le jeudi, ni le week-end), vers 7 h (heure de Paris ; consigne de Matis du 23/11/2026, pour économiser la limite d'utilisation : la fenêtre PubMed de 3 jours couvre l'ancien passage du soir). Ton travail est de **trouver, trier et noter** les nouveaux articles, puis de les inscrire dans le tableau. Tu ne rédiges pas les fiches, sauf pour un article urgent. L'agent « Rédaction » (`redaction.md`) s'occupe du reste le matin.

Lis d'abord `regles.md`. La plupart des passages ne trouvent rien de nouveau : c'est normal. Tu n'envoies jamais de mail.

## Quel passage ?

Lance `TZ=Europe/Paris date`. Avant 12 h, c'est le **passage du matin**. Sinon, c'est le **passage du soir**.

## 1. Chercher

**PubMed, à chaque passage.** Fenêtre des **4 derniers jours** (consigne du 28/11/2026 : passage un jour sur deux, le lundi couvre le week-end) (`datetype: "edat"`), `sort: "pub_date"`. Le nombre entre parenthèses est le nombre maximum de résultats à demander.
- A (20) : `(vestibular rehabilitation OR vestibular physiotherapy OR vestibular physical therapy OR "repositioning maneuver" OR Epley OR Semont OR Gufoni OR "gaze stabilization")`
- B (20) : `("benign paroxysmal positional vertigo" OR BPPV OR "vestibular neuritis" OR "vestibular neuronitis" OR Meniere OR "vestibular migraine" OR "persistent postural-perceptual dizziness" OR "bilateral vestibulopathy" OR "vestibular schwannoma")`
- C (15) : `("video head impulse test" OR vHIT OR VEMP OR videonystagmography OR posturography OR "caloric test" OR "dizziness handicap inventory" OR "dynamic visual acuity") AND (vestibular OR vertigo OR dizziness)`
- D (15) : `(vestibular OR vertigo OR dizziness OR "motion sickness") AND (child OR children OR pediatric OR paediatric OR adolescent OR infant)`
- E (15) : `(vestibular OR vertigo OR dizziness) AND ("virtual reality" OR "artificial intelligence" OR "machine learning" OR "deep learning" OR wearable OR telerehabilitation OR "galvanic vestibular stimulation" OR "noisy vestibular stimulation")`
- F (15) : `(vertigo OR dizziness OR vestibular OR "acute vestibular syndrome") AND (stroke OR concussion OR "traumatic brain injury" OR falls OR elderly)`
- G (15) : `(vertigo OR dizziness OR vestibular OR BPPV) AND (guideline[Publication Type] OR "practice guideline"[Publication Type] OR "consensus"[Title] OR "Cochrane Database Syst Rev"[Journal] OR "systematic review"[Publication Type] OR "meta-analysis"[Publication Type] OR "Barany Society"[Title/Abstract])`
- H (15) : `("motion sickness" OR "mal de debarquement" OR "visually induced dizziness" OR "visual vertigo" OR "visual dependence" OR cybersickness OR "simulator sickness" OR seasickness OR "car sickness")`

Puis `get_article_metadata` sur les nouveaux PMID.

**Alertes Gmail, à chaque passage.** `search_threads` avec `from:(sciencedirect@notification.elsevier.com OR scholaralerts-noreply@google.com) -label:"Veille Vestibulaire/Alertes traitées" newer_than:7d`. Lis chaque mail (`get_thread`) et relève titre, revue, auteurs, DOI ou lien.

Applique le filtre « articles scientifiques » (règles, section 2). Cherche ensuite chaque article dans PubMed (`lookup_article_by_citation`, ou `search_articles` avec `"<doi>"[DOI]` ou `"<titre>"[Title]`) :
- s'il y est, traite-le comme un article PubMed ;
- sinon, garde-le avec son DOI ou son lien et lis le résumé par WebSearch.

Mets ensuite le libellé « Alertes traitées » (voir Paramètres) sur le mail.

**WebSearch, seulement au passage du matin**, sur les 30 derniers jours :
- `site:has-sante.fr vertige OR vestibulaire OR VPPB OR "trouble de l'équilibre" OR chute`
- Sites officiels, à chaque passage du matin (WebSearch, 30 derniers jours), consigne de Matis du 03/11/2026 : `site:barany.org` (consensus et classifications de la Bárány Society) ; `site:cochranelibrary.com vertigo OR vestibular OR BPPV OR Meniere` (revues Cochrane) ; `site:entnet.org` (recommandations AAO-HNS) ; `site:nice.org.uk vertigo OR vestibular OR BPPV OR Meniere` (recommandations NICE) ; `site:orpha.net vestibulaire OR vertige` (maladies rares, pour les cours génétiques) ; `site:sfneuro.org vertige OR migraine vestibulaire` (neurologie). Une recommandation trouvée va en catégorie HAS, comme celles de la SFORL ; une revue Cochrane ou une fiche Orphanet ne donne une fiche que si elle est récente et touche la pratique.
- `site:sforl.org recommandation` puis `site:sforl.org recommandations de bonne pratique` : **toutes les recommandations de la SFORL** qui touchent le patient vertigineux ou ses comorbidités (vertige, vestibulaire, VPPB, Ménière, surdité brusque, acouphènes, hyperacousie, apnée du sommeil, otite, cholestéatome, schwannome, presbyacousie, implant cochléaire, enfant). Une recommandation SFORL nouvelle ou mise à jour va en catégorie HAS, avec un score d'au moins 6 (consigne de Matis, 03/11/2026).
- `"Kinésithérapie, la Revue" vestibulaire OR vertige OR VPPB`

## 2. Trier et inscrire

Pour chaque nouvel article :
1. Dédoublonne (règles, section 3).
2. Calcule le score (section 4).
3. Choisis la catégorie (section 5).

Ensuite, selon le score :
- **≥ 6** : ligne au statut `En attente`, avec les colonnes A à T et W remplies. Lis le résumé, et le texte intégral via `get_full_text_article` quand `identifiers.pmc` existe, pour écrire un « En bref » et un « Impact » justes.
- **4-5** : ligne au statut `À survoler`.
- Laisse U et V vides (`""`), et X vide.

## 3. Article urgent (score ≥ 8) : fiche tout de suite

Pour chaque article noté **8 ou plus**, la fiche est faite sans attendre le lendemain :

**Exceptions (consigne de Matis, 16/11/2026)** : **le week-end (samedi et dimanche), aucune fiche** : l'article reste `En attente`, il sera rédigé en premier le lundi. **5 fiches d'articles au maximum par jour** pour toute la veille : si la Rédaction a déjà fait 5 fiches aujourd'hui (onglet « Mes fiches », date du jour), l'article reste `En attente` pour le lendemain. Une fiche urgente suit le nouveau format (3 pages, résumé IMRAD, `redaction.md` section 3).
1. Rédige la fiche brainstorming et dépose-la dans le dossier de sa catégorie (`redaction.md`, sections « Fiche brainstorming » et « Dépôt sur Drive »), avec la vérification complète.
2. Ajoute sa ligne dans l'onglet « Mes fiches » (règles, section 9), colonne G vide.
3. **N'envoie pas de mail** (consigne de Matis, 30/10/2026) : l'agent Rédaction l'annoncera dans son petit mail du matin.
4. Passe la ligne de « Tous les articles » à `Fiche envoyée` et remplis X (lien Drive).

Laisse la colonne S vide. L'agent Rédaction fera la fiche patient le lendemain matin si l'article remplit les critères.

## 4. Problème

Si un outil manque, fais ce qui est possible. **Ne contacte pas Matis** : pas de mail de problème, pas de notification. Décris le problème précisément dans ton bilan. Mage, le chef des agents, le lit, le corrige et le signale à Matis dans son rapport du matin.

## 5. Bilan

Termine par 2-3 lignes : nombre d'articles vus, retenus « En attente », « À survoler », fiches urgentes faites, alertes traitées.
