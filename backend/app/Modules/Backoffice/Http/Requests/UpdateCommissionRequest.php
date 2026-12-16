<?php

namespace App\Modules\Backoffice\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class UpdateCommissionRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return ['platform_pct'=>['required','numeric','min:0','max:100'],'provider_pct'=>['required','numeric','min:0','max:100']];
    }
}
