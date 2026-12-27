<?php
require __DIR__ . '/inc/app.php';
require __DIR__ . '/inc/qcm.php';
$u = exiger_connexion();
$banque = banque_qcm();
$titre_page = 'Examen';
$resultat = null;
$erreur = '';

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    verifier_jeton();
    $action = $_POST['action'] ?? '';
    if ($action === 'demarrer' && $banque) {
        $n = min(max((int) ($_POST['nombre'] ?? 20), 5), 60);
        $module = strtoupper((string) ($_POST['module'] ?? ''));
        $module = isset(MODULES[$module]) ? $module : '';
        $niveau = in_array($_POST['niveau'] ?? '', ['socle', 'approfondissement'], true) ? $_POST['niveau'] : '';
        $examen = tirer_examen($banque, $n, $module, $niveau, qcm_vus($u['id']));
        if (!$examen) {
            $erreur = 'Aucune question ne correspond à ce choix pour le moment.';
        } else {
            $_SESSION['examen'] = ['debut' => time(), 'questions' => $examen];
            header('Location: examen.php');
            exit;
        }
    } elseif ($action === 'corriger' && !empty($_SESSION['examen'])) {
        $examen = $_SESSION['examen'];
        unset($_SESSION['examen']);   // un examen se corrige une seule fois
        $resultat = corriger_examen($examen['questions'], $banque, (array) ($_POST['r'] ?? []));
        $resultat['duree'] = time() - $examen['debut'];
        noter_qcm_vus($u['id'], array_column($examen['questions'], 'id'));
    } elseif ($action === 'corriger') {
        $erreur = 'Cet examen a déjà été corrigé ou a expiré : lancez-en un nouveau.';
    }
}
$en_cours = $resultat === null && !empty($_SESSION['examen']) ? $_SESSION['examen'] : null;
require __DIR__ . '/inc/entete.php';
?>
<h1>Examen</h1>
<?php if ($erreur): ?><p class="erreur"><?= h($erreur) ?></p><?php endif; ?>

<?php if (!$banque): ?>
  <p class="vide-message">L'examen sera disponible dès que la banque de questions sera validée. Il apparaîtra ici automatiquement.</p>

<?php elseif ($resultat !== null): ?>
  <?php $pct = $resultat['total'] ? round(100 * $resultat['bonnes'] / $resultat['total']) : 0; ?>
  <section class="resultat">
    <p class="score"><strong><?= $resultat['bonnes'] ?> / <?= $resultat['total'] ?></strong> · <?= $pct ?> %
      <span class="discret">· <?= (int) floor($resultat['duree'] / 60) ?> min <?= $resultat['duree'] % 60 ?> s</span></p>
    <p class="discret">Un examen vous propose des questions différentes à chaque essai. Une erreur sur un point de sécurité est à retravailler quel que soit le score.</p>
    <h2>Score par module</h2>
    <table class="tableau">
      <thead><tr><th>Module</th><th>Bonnes réponses</th><th></th></tr></thead>
      <tbody>
      <?php foreach ($resultat['par_module'] as $m => $s): ?>
        <tr><td><a href="module.php?m=<?= h($m) ?>"><?= h($m) ?> · <?= h(MODULES[$m] ?? '') ?></a></td>
            <td><?= $s['bonnes'] ?> / <?= $s['total'] ?></td>
            <td><?= $s['bonnes'] < $s['total'] ? 'à relire' : '✓' ?></td></tr>
      <?php endforeach; ?>
      </tbody>
    </table>
    <h2>Correction détaillée</h2>
    <?php foreach ($resultat['detail'] as $i => $d): $q = $d['q']; ?>
    <article class="question <?= $d['juste'] ? 'juste' : 'fausse' ?>">
      <p class="enonce"><span class="num"><?= $i + 1 ?>.</span> <?= h($q['enonce']) ?> <span class="verdict"><?= $d['juste'] ? '✓ juste' : ($d['choix'] === null ? '✗ sans réponse' : '✗ faux') ?></span></p>
      <ol class="propositions" type="A">
        <?php foreach ($d['ordre'] as $pos => $orig): ?>
        <li class="<?= $pos === $d['position_juste'] ? 'bonne' : '' ?><?= $pos === $d['choix'] && !$d['juste'] ? ' choisie' : '' ?>"><?= h($q['props'][$orig]) ?></li>
        <?php endforeach; ?>
      </ol>
      <?php if ($q['explication']): ?><p class="explication"><?= h($q['explication']) ?></p><?php endif; ?>
      <p class="discret">
        <?php if ($q['source']): ?>Source : <?= h($q['source']) ?> · <?php endif; ?>
        Cours à relire : <a href="module.php?m=<?= h($q['module']) ?>"><?= h($q['cours']) ?></a>
      </p>
    </article>
    <?php endforeach; ?>
    <p><a class="bouton" href="examen.php">Nouvel examen</a></p>
  </section>

<?php elseif ($en_cours !== null): ?>
  <p class="discret">Une seule bonne réponse par question. Vous pouvez laisser une question sans réponse. Les questions et l'ordre des propositions changent à chaque examen.</p>
  <form method="post" class="examen" autocomplete="off">
    <?= champ_jeton() ?>
    <input type="hidden" name="action" value="corriger">
    <?php foreach ($en_cours['questions'] as $k => $t): $q = $banque[$t['id']] ?? null; if ($q === null) { continue; } ?>
    <fieldset class="question">
      <legend><span class="num"><?= $k + 1 ?>.</span> <?= h($q['enonce']) ?></legend>
      <?php foreach ($t['ordre'] as $pos => $orig): ?>
      <label class="choix"><input type="radio" name="r[<?= $k ?>]" value="<?= $pos ?>"> <span class="lettre"><?= LETTRES[$pos] ?>.</span><span class="texte"><?= h($q['props'][$orig]) ?></span></label>
      <?php endforeach; ?>
    </fieldset>
    <?php endforeach; ?>
    <button class="bouton" onclick="return confirm('Corriger l\'examen ?')">Corriger</button>
  </form>

<?php else: ?>
  <p>La banque contient <strong><?= count($banque) ?></strong> questions sur les cours du DU. Chaque examen en tire quelques-unes au hasard, en priorité celles que vous n'avez pas encore vues, et mélange l'ordre des propositions : impossible de s'habituer aux questions.</p>
  <form class="carte-formulaire large" method="post">
    <?= champ_jeton() ?>
    <input type="hidden" name="action" value="demarrer">
    <label>Nombre de questions
      <select name="nombre"><?php foreach ([10, 20, 40] as $n): ?><option value="<?= $n ?>"<?= $n === 40 ? ' selected' : '' ?>><?= $n ?></option><?php endforeach; ?></select></label>
    <label>Module
      <select name="module"><option value="">Tous les modules</option>
        <?php foreach (MODULES as $code => $nom): ?><option value="<?= $code ?>"><?= $code ?> · <?= h($nom) ?></option><?php endforeach; ?></select></label>
    <label>Niveau
      <select name="niveau"><option value="">Tous</option><option value="socle">Socle</option><option value="approfondissement">Approfondissement</option></select></label>
    <button class="bouton">Commencer l'examen</button>
  </form>
<?php endif; ?>
<?php require __DIR__ . '/inc/pied.php';
