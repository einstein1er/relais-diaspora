<?php
arch('le domaine ne depend ni d\'Eloquent ni de HTTP')
    ->expect('App\Modules\Identity\Domain')->not->toUse(['Illuminate\Database', 'Illuminate\Http'])
    ->and('App\Modules\Requests\Domain')->not->toUse(['Illuminate\Database', 'Illuminate\Http'])
    ->and('App\Modules\Payment\Domain')->not->toUse(['Illuminate\Database', 'Illuminate\Http'])
    ->and('App\Modules\Moderation\Domain')->not->toUse(['Illuminate\Database', 'Illuminate\Http']);
