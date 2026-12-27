<?php
// Examen tiré au hasard : lecture de la banque de QCM (onglet « Examen site » du tableau, publié en CSV),
// tirage, mélange des propositions et correction. Les bonnes réponses ne quittent jamais le serveur avant la correction.
declare(strict_types=1);

const FICHIER_CACHE_QCM = DOSSIER_DATA . '/qcm.csv';
const FICHIER_QCM_VUS = DOSSIER_DATA . '/qcm_vus.json';
const LETTRES = ['A', 'B', 'C', 'D'];

/** Toutes les questions utilisables (QCM à 4 propositions, une bonne réponse A à D). */
function banque_qcm(): array
{
    $r = reglages();
    $url = (string) ($r['csv_qcm'] ?? '');
    if ($url === '') {
        return [];
    }
    $frais = is_file(FICHIER_CACHE_QCM) && filemtime(FICHIER_CACHE_QCM) > time() - CACHE_SECONDES;
    if (!$frais) {
        $csv = telecharger($url);
        if ($csv !== null && str_contains($csv, ',')) {
            file_put_contents(FICHIER_CACHE_QCM, $csv, LOCK_EX);
        } elseif (is_file(FICHIER_CACHE_QCM)) {
            touch(FICHIER_CACHE_QCM);
        }
    }
    if (!is_file(FICHIER_CACHE_QCM)) {
        return [];
    }
    $tous_statuts = ($r['qcm_statuts'] ?? 'valides') === 'tous';
    $liste = [];
    $f = fopen(FICHIER_CACHE_QCM, 'r');
    fgetcsv($f, 0, ',', '"', '');   // en-tête
    while (($l = fgetcsv($f, 0, ',', '"', '')) !== false) {
        [$id, $cours, $module, $niveau, $enonce, $a, $b, $c, $d, $bonne, $explication, $source, $statut] = array_pad($l, 13, '');
        $bonne = strtoupper(trim($bonne));
        $props = array_map('trim', [$a, $b, $c, $d]);
        if (trim($id) === '' || trim($enonce) === '' || !in_array($bonne, LETTRES, true) || in_array('', $props, true)) {
            continue;
        }
        if (!$tous_statuts && trim($statut) !== 'Validé') {
            continue;
        }
        $liste[trim($id)] = [
            'id' => trim($id), 'cours' => trim($cours),
            'module' => preg_match('/^M\d\d$/', trim($module)) ? trim($module) : module_du_numero(trim($cours)),
            'niveau' => trim($niveau), 'enonce' => trim($enonce), 'props' => $props,
            'bonne' => array_search($bonne, LETTRES, true), 'explication' => trim($explication), 'source' => trim($source),
        ];
    }
    fclose($f);
    return $liste;
}

function qcm_vus(string $utilisateur): array
{
    return lire_json(FICHIER_QCM_VUS)[$utilisateur] ?? [];
}

function noter_qcm_vus(string $utilisateur, array $ids): void
{
    $tous = lire_json(FICHIER_QCM_VUS);
    $tous[$utilisateur] = array_slice(array_values(array_unique(array_merge($tous[$utilisateur] ?? [], $ids))), -3000);
    ecrire_json(FICHIER_QCM_VUS, $tous);
}

/**
 * Tire $n questions au hasard (en priorité celles que ce kiné n'a pas encore vues), filtrées par module et niveau.
 * Retourne la liste des tirages : identifiant de la question et ordre mélangé de ses 4 propositions.
 */
function tirer_examen(array $banque, int $n, string $module = '', string $niveau = '', array $vus = []): array
{
    $candidats = array_filter($banque, fn($q) => ($module === '' || $q['module'] === $module)
        && ($niveau === '' || $q['niveau'] === $niveau));
    $ids = array_keys($candidats);
    $nouveaux = array_values(array_filter($ids, fn($id) => !in_array((string) $id, $vus, true)));
    $anciens = array_values(array_diff($ids, $nouveaux));
    melanger($nouveaux);
    melanger($anciens);
    $choisis = array_slice(array_merge($nouveaux, $anciens), 0, max(1, $n));
    melanger($choisis);   // l'ordre final des questions est lui aussi aléatoire
    $examen = [];
    foreach ($choisis as $id) {
        $ordre = [0, 1, 2, 3];
        melanger($ordre);
        $examen[] = ['id' => (string) $id, 'ordre' => $ordre];
    }
    return $examen;
}

/** Mélange de Fisher-Yates avec une source aléatoire sûre. */
function melanger(array &$t): void
{
    for ($i = count($t) - 1; $i > 0; $i--) {
        $j = random_int(0, $i);
        [$t[$i], $t[$j]] = [$t[$j], $t[$i]];
    }
}

/** Correction : $reponses[k] = position choisie (0 à 3) pour la k-ième question de l'examen. */
function corriger_examen(array $examen, array $banque, array $reponses): array
{
    $detail = [];
    $par_module = [];
    $bonnes = 0;
    foreach ($examen as $k => $t) {
        $q = $banque[$t['id']] ?? null;
        if ($q === null) {
            continue;
        }
        $choix = isset($reponses[$k]) && ctype_digit((string) $reponses[$k]) && (int) $reponses[$k] <= 3 ? (int) $reponses[$k] : null;
        $choisie = $choix === null ? null : $t['ordre'][$choix];       // proposition d'origine choisie
        $juste = $choisie !== null && $choisie === $q['bonne'];
        $bonnes += $juste ? 1 : 0;
        $par_module[$q['module']]['total'] = ($par_module[$q['module']]['total'] ?? 0) + 1;
        $par_module[$q['module']]['bonnes'] = ($par_module[$q['module']]['bonnes'] ?? 0) + ($juste ? 1 : 0);
        $detail[] = ['q' => $q, 'ordre' => $t['ordre'], 'choix' => $choix, 'juste' => $juste,
            'position_juste' => array_search($q['bonne'], $t['ordre'], true)];
    }
    ksort($par_module);
    return ['bonnes' => $bonnes, 'total' => count($detail), 'detail' => $detail, 'par_module' => $par_module];
}
