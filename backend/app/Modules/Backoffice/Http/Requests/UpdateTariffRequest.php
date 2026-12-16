<?php

namespace App\Modules\Backoffice\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class UpdateTariffRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return ['pickup'=>['sometimes','integer','min:0'],'perkm'=>['sometimes','integer','min:0'],'enabled'=>['sometimes','boolean']];
    }
}
