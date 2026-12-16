<?php

namespace App\Modules\Backoffice\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class UpdateStatusRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return ['status'=>['required','in:active,pending,restricted,suspended']];
    }
}
