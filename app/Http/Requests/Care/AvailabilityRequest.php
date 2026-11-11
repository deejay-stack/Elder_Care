<?php

namespace App\Http\Requests\Care;

use Illuminate\Foundation\Http\FormRequest;

class AvailabilityRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user() !== null;
    }

    public function rules(): array
    {
        return [

            'days' => ['present', 'array', 'max:7'],
            'days.*.weekday' => ['required', 'integer', 'between:0,6', 'distinct'],
            'days.*.starts_at' => ['required', 'date_format:H:i'],
            'days.*.ends_at' => ['required', 'date_format:H:i', 'after:days.*.starts_at'],
            'unavailable_dates' => ['present', 'array', 'max:366'],
            'unavailable_dates.*' => ['required', 'date_format:Y-m-d', 'distinct'],
        ];
    }
}
