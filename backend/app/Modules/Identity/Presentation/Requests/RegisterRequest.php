<?php
namespace App\Modules\Identity\Presentation\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rules\Password;

class RegisterRequest extends FormRequest
{
    public function authorize(): bool { return true; }
    public function rules(): array
    {
        return [
            'pseudo'   => ['required','string','min:3','max:30','alpha_dash','unique:users,pseudo'],
            'email'    => ['required','email','max:190','unique:users,email'],
            'phone'    => ['required','string','max:20','unique:users,phone'],
            'password' => ['required', Password::min(8)],
            'role'     => ['required','in:client,provider'],
            'kind'     => ['required_if:role,provider','in:courier,service,guardian'],
            'document' => ['nullable','file','mimes:jpg,jpeg,png,pdf','max:4096'],   // piece fictive
            'timezone' => ['nullable','timezone'],
            'country_code' => ['nullable','string','size:2'],
        ];
    }
}
