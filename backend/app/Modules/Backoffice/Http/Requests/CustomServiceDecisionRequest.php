<?php

namespace App\Modules\Backoffice\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class CustomServiceDecisionRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return ['decision'=>['required','in:accepted,refused'],'price_xof'=>['required_if:decision,accepted','nullable','integer','min:1'],'note'=>['nullable','string','max:500']];
    }
}
