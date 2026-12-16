<?php
namespace App\Shared\Events;

use App\Modules\Requests\Infrastructure\Models\Mission;
use Illuminate\Foundation\Events\Dispatchable;

class MissionCancelled { use Dispatchable; public function __construct(public Mission $mission) {} }
