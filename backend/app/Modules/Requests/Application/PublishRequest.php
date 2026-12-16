<?php
namespace App\Modules\Requests\Application;

use App\Modules\Identity\Infrastructure\Models\User;
use App\Modules\Moderation\Application\TextGuard;
use App\Modules\Requests\Infrastructure\Models\Request;
use Illuminate\Support\Facades\DB;

class PublishRequest
{
    public function __construct(private TextGuard $guard) {}

    public function handle(User $client, array $d): Request
    {
        // F10 : les descriptions sont aussi analysees cote serveur
        foreach (['title', 'description', 'location_text'] as $k) {
            if (! empty($d[$k])) $d[$k] = $this->guard->clean($client, $d[$k], 'request')['text'];
        }
        return DB::transaction(function () use ($client, $d) {
            $req = Request::create([
                'client_id' => $client->id, 'type' => $d['type'], 'title' => $d['title'],
                'description' => $d['description'] ?? null, 'location_text' => $d['location_text'] ?? null,
                'address_private' => $d['address_private'] ?? null, 'budget_cap_xof' => $d['budget_cap_xof'] ?? null,
                'deadline_at' => $d['deadline_at'] ?? null, 'period_start' => $d['period_start'] ?? null,
                'period_end' => $d['period_end'] ?? null, 'details' => $d['details'] ?? null,
            ]);
            foreach ($d['items'] ?? [] as $i) $req->items()->create($i);
            return $req->load('items');
        });
    }
}
