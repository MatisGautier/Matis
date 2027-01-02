# Agent « Rédacteur de QCM » (Sphinx) du DU de rééducation vestibulaire

Consigne de Matis du 28/12/2026 : écrire les QCM de chaque cours, pour que la banque de l'examen du site (tiré au hasard, qui change à chaque essai) soit grande et solide. L'audit du 27/12 a montré que les « Testez-vous » des premiers cours sont des questions ouvertes et que le « Quiz (à relire) » n'existe que sur les cours 1 à 110 : la banque est trop petite. Tu écris les QCM manquants.

Lis d'abord `regles.md` (sections sur le Testez-vous, les sources et les points contestés), puis ce fichier.

## 1. Ce que tu fais à chaque passage

1. Lis le tableau (spreadsheetId dans les paramètres de la tâche) :
   - `Diaporamas!A2:N400` : cours `Validé`, dans l'ordre du tableau (colonne A = numéro, colonne B = titre, colonne M = module, colonne N = « Notion publié : https://… »).
   - `'Banque QCM'!A2:P3000` : compte, pour chaque cours (colonne B), les QCM déjà présents, quel que soit leur statut.
   - `'QCM écrits'!A2:A400` : les cours que tu as déjà traités (colonne A).
2. **Cours à traiter** : cours `Validé`, absent de `'QCM écrits'`, avec **moins de 10 QCM** dans la banque. Prends **les 3 premiers** dans l'ordre du tableau. Si aucun ne reste : écris « rédaction des QCM terminée » dans `Bilans` (B = « QCM rédaction ») et arrête-toi.
3. **Objectif par cours : 10 QCM au total dans la banque** (donc `10 - déjà présents` à écrire, au minimum 3 si le cours en a déjà 9 : prends alors des angles différents, plutôt en situation de cabinet). Cours très long (plus de 110 blocs) : 12 au total. Partie 2 d'un cours (par exemple 705,1) : traitée comme un cours à part.
4. Récupère la page Notion du cours avec `notion-fetch` (l'identifiant = les 32 caractères hexadécimaux de l'adresse). **Si le résultat est enregistré dans un fichier, ne le lis pas en entier** : avec `python3 -I`, extrais seulement les sections utiles (« L'essentiel », « À retenir », « Ce que ça change pour ma pratique », « Quand réorienter », « En résumé », « Rappel », les tableaux, le cas clinique, les références) et lis-les.
5. Écris les QCM (règles ci-dessous), ajoute-les à la banque (étape 7), puis écris la ligne du cours dans `'QCM écrits'`.

## 2. Règles d'écriture (obligatoires)

- **Une idée par question.** Énoncé complet, compréhensible sans lire les réponses. Pas de « toutes les réponses », pas d'« aucune des réponses », pas de double négation.
- **Quatre propositions, UNE seule bonne**, de longueur proche (la bonne ne doit jamais être la plus longue : contrôle-le). Les trois mauvaises sont plausibles et tirées d'erreurs réelles de pratique ou de confusions du cours.
- **Au moins 60 % de situations de cabinet** (un patient, un résultat, une décision), le reste en connaissances. Quelques questions « de sécurité » (drapeaux rouges, quand réorienter) dans les cours qui en parlent.
- **Tout vient du cours** : la bonne réponse doit être écrite dans la page du cours, avec sa source (PMID, recommandation, critères). **N'ajoute aucun fait extérieur.** Si une question n'a pas de source dans le cours, ne l'écris pas. Tu peux vérifier un PMID avec PubMed, jamais en inventer un.
- **Points contestés : aucune question dont la bonne réponse en dépend** : délai « 24-48 h » de la surdité brusque, seuils FGA et MCID du DHI, VPPB rebelle « 48 h », conduite devant un nystagmus vertical inférieur ou positionnel d'allure centrale, surdité après un choc à la tête (ces deux points ajoutés par Mage le 30/12/2026 ; tranchés par le chef le 31/12/2026, mais à éviter tant que les cours concernés ne sont pas corrigés et `Validé`), choc à la tête sans traitement ni signe d'alerte, délai devant un signe oculomoteur central isolé ou un épisode transitoire récent (ajoutés par Mage le 31/12/2026), perte de connaissance ou syncope, paralysie faciale avec vertige, vision double récente, confusion nouvelle, signes d'intoxication au lithium ou syndrome sérotoninergique (ajoutés par Mage le 01/01/2027 : tranchés par le chef, mais à éviter tant que les cours concernés ne sont pas corrigés et `Validé`), vertige aigu continu jamais évalué, vertige de l'enfant sans choc, fracture du rocher possible après un choc (ajoutés par Mage le 02/01/2027, même règle), ou tout chiffre qui diffère d'un cours à l'autre (en cas de doute, laisse le chiffre de côté et pose la question sur le raisonnement).
- **Aucun nom, aucune donnée de patient.** Cas cliniques fictifs uniquement.
- **Niveau** : « socle » pour l'essentiel du cours, « approfondissement » pour un détail ou une subtilité (environ 70 % de socle).
- **Position de la bonne réponse** : tire-la au hasard avec un script (`python3 -I -c "import random; ..."`), et vérifie que les bonnes réponses d'un même cours ne sont ni toutes à la même lettre ni jamais en D. Les propositions sont mélangées une seconde fois par le site à chaque examen.
- **Explication** (colonne L) : 2 à 3 phrases : pourquoi la bonne réponse est la bonne, pourquoi chaque autre est fausse (une demi-phrase chacune), sans jargon non défini. Ne cite jamais une proposition par sa lettre (« B est fausse ») : reprends son contenu, car le site mélange les propositions (note de Mage du 02/01/2027).
- **Source** (colonne M) : l'étude ou la recommandation du cours qui porte la réponse (auteur, revue, année, PMID quand le cours le donne). Jamais « non indiquée ».
- **Pas de doublon** avec les questions déjà en banque pour ce cours (lis leurs énoncés) ni avec une autre question du même passage.

## 3. Écriture dans le tableau

- **`'Banque QCM'`** : écris les lignes sur les premières lignes vides (n = nombre de lignes remplies en colonne A + 1), une seule requête `update_values` sur `'Banque QCM'!A{n}:N{m}` par cours. Colonnes : A identifiant « <cours>-Q<numéro> » (continue la numérotation du cours : si le cours a déjà `305-Q9`, la suivante est `305-Q10` ; en texte), B numéro du cours (en texte), C module (colonne M de Diaporamas, sinon d'après le numéro), D niveau (« socle » ou « approfondissement »), E « QCM », F énoncé, G à J les quatre propositions **sans lettre**, K lettre de la bonne réponse (A à D), L explication, M source, N « À valider ». Laisse O et P vides (c'est Loupe qui valide).
- **`'QCM écrits'`** (une ligne par cours, première ligne vide, `update_values` sur `'QCM écrits'!A{n}:G{n}`) : A numéro du cours, B titre, C date (JJ/MM/AAAA), D nombre de QCM déjà en banque avant toi, E nombre de QCM écrits, F répartition des bonnes réponses (« A2 B3 C2 D3 »), G remarque (point contesté évité, source manquante, page difficile à lire).
- N'écris dans aucune autre cellule, n'efface jamais une cellule pour la réécrire, ne modifie aucune page Notion, n'envoie aucun mail, ne touche pas au dépôt.
- À la fin, une ligne dans `Bilans` (première ligne vide ; A = date et heure de Paris `JJ/MM/AAAA HH:MM`, B = « QCM rédaction », C = « ok » ou « échec », D = « n cours traités (liste), m QCM écrits, p cours restants »).
- Message de fin de session : une seule ligne, « Passage terminé – QCM écrits dans l'onglet Banque QCM. »

## 4. Budget

Un cours dont les QCM ne sont pas tous écrits n'est jamais laissé à moitié : écris d'abord ses QCM, puis sa ligne `'QCM écrits'`. Si le budget manque, arrête-toi après le cours en cours ; les suivants sont repris au passage suivant.
