<?php
namespace App\Modules\Moderation\Domain;

/** Etape 1 de la chaine : normaliser le texte. */
final class Normalizer
{
    private const WORDS = [
        'zero'=>'0','zéro'=>'0','un'=>'1','une'=>'1','deux'=>'2','trois'=>'3','quatre'=>'4','cinq'=>'5','six'=>'6',
        'sept'=>'7','huit'=>'8','neuf'=>'9','one'=>'1','two'=>'2','three'=>'3','four'=>'4','five'=>'5',
        'seven'=>'7','eight'=>'8','nine'=>'9','oh'=>'0',
    ];

    public function lower(string $t): string
    {
        $t = mb_strtolower($t);
        $t = preg_replace('/\b(arobase)\b|\s+at\s+/u', '@', $t);
        $t = preg_replace('/\s*\b(point|dot)\b\s*/u', '.', $t);
        return trim(preg_replace('/\s+/u', ' ', $t));
    }

    /** Version « chiffres » : mots-nombres -> chiffres, o/l/i -> 0/1/1 dans les series numeriques. */
    public function digits(string $t): string
    {
        $t = $this->lower($t);
        // dates et heures ne sont pas des numeros
        $t = preg_replace('#\b(\d{4}[-/]\d{1,2}[-/]\d{1,2}|\d{1,2}[-/]\d{1,2}[-/]\d{4})\b#', ' ', $t);
        foreach (self::WORDS as $w => $d) $t = preg_replace('/\b'.preg_quote($w, '/').'\b/u', $d, $t);
        return $t;
    }

    /** Extrait les series de caracteres « chiffre-like » et renvoie le nombre de vrais chiffres apres mapping. */
    public function longestDigitRun(string $t): int
    {
        $t = $this->digits($t);
        $best = 0;
        if (preg_match_all('/(?:[0-9oli][\s.\-_]*){7,}/u', $t, $m)) {
            foreach ($m[0] as $run) {
                $real = preg_match_all('/[0-9]/', $run);
                if ($real < 4) continue;                 // evite les mots comme « illimite »
                $clean = strtr(preg_replace('/[\s.\-_]/', '', $run), ['o'=>'0','l'=>'1','i'=>'1']);
                // contexte monetaire / commande : on laisse passer
                if (preg_match('/'.preg_quote(trim($run), '/').'\s*(fcfa|xof|cfa|€|eur|\$|usd|cad|kg)/u', $t)) continue;
                if (preg_match('/(commande|cmd|ref|n°|numero de commande|order|#)\s*:?\s*'.preg_quote(trim($run), '/').'/u', $t)) continue;
                $best = max($best, strlen($clean));
            }
        }
        return $best;
    }
}
