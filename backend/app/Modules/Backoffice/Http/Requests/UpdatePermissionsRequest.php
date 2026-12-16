<?php

namespace App\Modules\Backoffice\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class UpdatePermissionsRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return ['permissions'=>['present','array'],'permissions.*'=>['string','in:users,finance,withdrawals,tariffs,commissions,custom_services,activity']];
    }
}
