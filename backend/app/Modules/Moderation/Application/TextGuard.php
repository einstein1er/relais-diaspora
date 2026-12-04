<?php
namespace App\Modules\Moderation\Application;

use App\Modules\Identity\Infrastructure\Models\User;
use App\Modules\Moderation\Domain\Detector;
use App\Modules\Moderation\Infrastructure\Models\{Alert, DetectionLog};
use Illuminate\Support\Facades\DB;

/** Point d'entree unique : chat, descriptions, commentaires, profils. Journalise et alerte. */
class TextGuard
{
    public const MASK = '[contact masqué]';

    public function __construct(private Detector $detector) {}

    /** @return array{text:string, decision:string, warning:?string} */
    public function clean(User $user, string $text, string $source, ?int $missionId = null, ?string $history = null): array
    {
        $res = $this->detector->analyze($text, $history);
        $log = DetectionLog::create([
            'user_id' => $user->id, 'mission_id' => $missionId, 'source' => $source,
            'score' => $res['score'], 'decision' => $res['decision'], 'reasons' => $res['reasons'],
        ]);
        if ($res['decision'] === 'allow') return ['text' => $text, 'decision' => 'allow', 'warning' => null];

        $type = implode(',', $res['reasons']);
        $needsAlert = array_intersect($res['reasons'], ['bypass', 'ask_contact', 'split_phone']);
        if ($needsAlert) Alert::create(['detection_log_id' => $log->id, 'user_id' => $user->id, 'type' => $type]);
        $this->checkRecidive($user);

        return [
            'text' => $res['decision'] === 'block' ? self::MASK : $text,
            'decision' => $res['decision'],
            'warning' => 'Les échanges de contacts sont interdits sur la plateforme.',
        ];
    }

    private function checkRecidive(User $user): void
    {
        $count = DetectionLog::where('user_id', $user->id)->where('decision', '!=', 'allow')
            ->where('created_at', '>=', now()->subDays((int) config('detection.recidive_days')))->count();
        if ($count >= (int) config('detection.recidive_count') && $user->status === 'active') {
            $user->update(['status' => 'restricted']);   // un humain decide ensuite
            Alert::create(['user_id' => $user->id, 'type' => 'recidive']);
        }
    }
}
