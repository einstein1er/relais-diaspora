<?php
namespace App\Modules\Requests\Presentation\Requests;

use Illuminate\Foundation\Http\FormRequest;

class PublishRequestRequest extends FormRequest
{
    public function authorize(): bool { return $this->user()->role === 'client'; }
    public function rules(): array
    {
        return [
            'type' => ['required', 'in:course,service,house,construction'],
            'title' => ['required', 'string', 'max:120'],
            'description' => ['nullable', 'string', 'max:2000'],
            'location_text' => ['nullable', 'string', 'max:160'],
            'address_private' => ['nullable', 'string', 'max:300'],
            'budget_cap_xof' => ['nullable', 'integer', 'min:0'],
            'deadline_at' => ['nullable', 'date', 'after:now'],
            'period_start' => ['nullable', 'date'],
            'period_end' => ['nullable', 'date', 'after_or_equal:period_start'],
            // course
            'items' => ['required_if:type,course', 'array', 'min:1'],
            'items.*.label' => ['required_with:items', 'string', 'max:120'],
            'items.*.quantity' => ['required_with:items', 'integer', 'min:1'],
            // champs propres au type (service : category, rdv ; construction : devis...)
            'details' => ['nullable', 'array'],
            'details.category' => ['required_if:type,service', 'string', 'max:60'],
            'details.appointment_at' => ['nullable', 'date'],
            'details.quote_xof' => ['nullable', 'integer', 'min:0'],
        ];
    }
}
