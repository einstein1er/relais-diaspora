<?php
namespace App\Shared\Events;

use App\Modules\Requests\Infrastructure\Models\Offer;
use Illuminate\Foundation\Events\Dispatchable;

class OfferAccepted { use Dispatchable; public function __construct(public Offer $offer) {} }
