<?php
return [
    'webhook_secret'   => env('PSP_WEBHOOK_SECRET', ''),
    'webhook_tolerance'=> 300,          // secondes
    'dispute_delay_h'  => 72,           // parametrable
    'otp_fixed'        => env('SIMULATED_OTP', '000000'),  // OTP simule
];
