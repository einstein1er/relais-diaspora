<?php
namespace App\Modules\Moderation\Domain;

/** Etapes : regles + dictionnaire -> score -> decision. Sans service externe. */
final class Detector
{
    public function __construct(private Normalizer $n = new Normalizer()) {}

    /** @return array{score:int, reasons:list<string>, decision:string} */
    public function analyze(string $text, ?string $joinedHistory = null): array
    {
        $t = $this->n->lower($text);
        $score = 0; $r = [];

        if ($this->n->longestDigitRun($text) >= 8) { $score += 60; $r[] = 'phone'; }
        elseif ($joinedHistory && $this->n->longestDigitRun($joinedHistory.' '.$text) >= 8) { $score += 55; $r[] = 'split_phone'; }

        if (preg_match('/[\w.+-]+\s?@\s?[\w-]+(\.[a-z]{2,})?/u', $t)
            || preg_match('/\b(gmail|yahoo|hotmail|outlook|protonmail)\b/u', $t)) { $score += 70; $r[] = 'email'; }

        if (preg_match('#https?://|www\.|\b[a-z0-9-]+\.(com|net|org|fr|io|me|co)\b#u', $t)) { $score += 50; $r[] = 'link'; }

        if (preg_match('/\b(whatsapp|watsap|telegram|messenger|facebook|instagram|insta|snapchat|snap|tiktok|signal|viber|imo)\b|(^|\s)@\w{3,}/u', $t)) { $score += 60; $r[] = 'social'; }

        if (preg_match('/(numero|numéro|contact|telephone|téléphone|tel|phone|number|email|mail).{0,25}(responsable|manager|admin|patron)|(responsable|manager).{0,25}(numero|numéro|contact|phone|number)|give me your .{0,15}(number|contact)|donne.{0,12}(moi)?.{0,12}(ton|le|votre)?.{0,6}(numero|numéro|contact)/u', $t)) { $score += 60; $r[] = 'ask_contact'; }

        if (preg_match('/hors de l.?appli|en dehors de (l.?appli|la plateforme)|outside (of )?the app|off the platform|appelle.?moi sur|call me on|on continue (ailleurs|hors)|ecris.?moi sur|écris.?moi sur/u', $t)) { $score += 55; $r[] = 'bypass'; }

        if (preg_match('/\b(envoie|envoi|donne|donnez|send|give|passe)\b.{0,20}\b(email|e-mail|mail|numero|numéro|number|contact)\b/u', $t)) { $score += 35; $r[] = 'ask_contact_light'; }

        $score = min($score, 100);
        $block = (int) config('detection.block_score', 50);
        $warn = (int) config('detection.warn_score', 30);
        return ['score' => $score, 'reasons' => $r, 'decision' => $score >= $block ? 'block' : ($score >= $warn ? 'warn' : 'allow')];
    }
}
