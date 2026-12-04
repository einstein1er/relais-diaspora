<?php
return [
    'url'    => env('LIVEKIT_URL', 'ws://localhost:7880'),
    'key'    => env('LIVEKIT_API_KEY', ''),
    'secret' => env('LIVEKIT_API_SECRET', ''),
    'ttl'    => 300,
];
