<?php

namespace App\Modules\Backoffice\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class StoreUserRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return ['pseudo'=>['required','string','max:50','unique:users,pseudo'],'email'=>['required','email','unique:users,email'],'password'=>['required','string','min:8'],'role'=>['required','in:client,provider,manager'],'phone'=>['nullable','string','max:30']];
    }
}
