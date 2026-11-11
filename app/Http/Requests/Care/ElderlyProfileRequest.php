<?php

namespace App\Http\Requests\Care;

use Illuminate\Foundation\Http\FormRequest;

class ElderlyProfileRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user() !== null;
    }

    public function rules(): array
    {
        return [

            'full_name' => ['required', 'string', 'max:150'],
            'date_of_birth' => ['required', 'date_format:Y-m-d', 'before:today'],
            'address' => ['required', 'string', 'max:2000'],
            'emergency_contact' => ['required', 'string', 'max:1000'],
            'care_instructions' => ['nullable', 'string', 'max:4000'],
            'care_needs' => ['required', 'array', 'min:1', 'max:20'],
            'care_needs.*' => ['integer', 'distinct', 'exists:care_services,id'],
            'permission_confirmed' => [$this->isMethod('post') ? 'accepted' : 'nullable'],
        ];
    }
}
