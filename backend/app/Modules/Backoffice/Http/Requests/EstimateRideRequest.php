<?php

namespace App\Modules\Backoffice\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class EstimateRideRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return ['vehicle'=>['required','string','exists:tariffs,vehicle'],'km'=>['required','numeric','min:0','max:500']];
    }
}
