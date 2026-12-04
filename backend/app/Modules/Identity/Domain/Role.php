<?php
namespace App\Modules\Identity\Domain;
enum Role: string { case Client='client'; case Provider='provider'; case Manager='manager'; case Admin='admin'; }
