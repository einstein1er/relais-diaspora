<?php
namespace App\Shared\Events;

use App\Modules\Messaging\Infrastructure\Models\Message;
use Illuminate\Broadcasting\{InteractsWithSockets, PrivateChannel};
use Illuminate\Contracts\Broadcasting\ShouldBroadcast;
use Illuminate\Foundation\Events\Dispatchable;

class MessageSent implements ShouldBroadcast
{
    use Dispatchable, InteractsWithSockets;
    public function __construct(public Message $message) {}
    public function broadcastOn(): array { return [new PrivateChannel('mission.'.$this->message->mission_id)]; }
    public function broadcastWith(): array
    {
        return ['id' => $this->message->id, 'sender' => $this->message->sender->pseudo,
                'body' => $this->message->body, 'at' => $this->message->created_at];   // texte deja filtre
    }
}
