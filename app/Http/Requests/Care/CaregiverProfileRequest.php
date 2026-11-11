<?php

namespace App\Http\Requests\Care;

use Illuminate\Foundation\Http\FormRequest;

class CaregiverProfileRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user() !== null;
    }

    public function rules(): array
    {
        return [

            'biography' => ['required', 'string', 'min:20', 'max:2000'],
            'service_area' => ['required', 'string', 'min:2', 'max:120'],
            'years_experience' => ['required', 'integer', 'min:0', 'max:80'],
            'skills' => ['required', 'array', 'min:1', 'max:20'],
            'skills.*' => ['integer', 'distinct', 'exists:skills,id'],
            'services' => ['required', 'array', 'min:1', 'max:20'],
            'services.*' => ['integer', 'distinct', 'exists:care_services,id'],
            'photo' => ['nullable', 'image', 'mimes:jpg,jpeg,png', 'max:2048', 'dimensions:min_width=64,min_height=64,max_width=3000,max_height=3000'],
        ];
    }
}
