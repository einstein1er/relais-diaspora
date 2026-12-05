<?php
namespace App\Modules\Messaging\Application;

use App\Modules\Identity\Infrastructure\Models\User;
use App\Modules\Messaging\Infrastructure\Models\Message;
use App\Modules\Moderation\Infrastructure\Models\DetectionLog;
use App\Modules\Moderation\Application\TextGuard;
use App\Modules\Requests\Infrastructure\Models\Mission;
use App\Shared\Events\MessageSent;
use DomainException;

class SendMessage
{
    public function __construct(private TextGuard $guard) {}

    /** @return array{message:Message, warning:?string} */
    public function handle(User $sender, Mission $m, string $body): array
    {
        if ($sender->status === 'restricted') throw new DomainException('Compte restreint : un responsable doit statuer');

        // Numero coupe en plusieurs messages : on joint les derniers messages recents du meme expediteur
        $history = Message::where('mission_id', $m->id)->where('sender_id', $sender->id)
            ->where('created_at', '>=', now()->subMinutes((int) config('detection.split_window_min')))
            ->latest('id')->limit((int) config('detection.split_history'))->pluck('body')->reverse()->implode(' ');

        $res = $this->guard->clean($sender, $body, 'chat', $m->id, $history ?: null);
        $msg = Message::create([
            'mission_id' => $m->id, 'sender_id' => $sender->id,
            'body' => $res['text'], 'was_masked' => $res['decision'] === 'block',
        ]);
        $detections = DetectionLog::where('user_id', $sender->id)->count();
        if ($detections >= 3 && $sender->status !== 'restricted') {
            $sender->forceFill(['status' => 'restricted'])->save();
        }

        broadcast(new MessageSent($msg))->toOthers();
        return ['message' => $msg, 'warning' => $res['warning']];
    }
}
