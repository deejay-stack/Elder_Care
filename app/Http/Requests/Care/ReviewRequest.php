<?php

namespace App\Http\Requests\Care;

use Illuminate\Foundation\Http\FormRequest;

class ReviewRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user() !== null;
    }

    public function rules(): array
    {
        return [

            'decision' => ['required', 'in:approved,rejected,suspended'],
            'review_confirmed' => ['accepted_if:decision,approved'],
            'notes' => ['required', 'string', 'min:10', 'max:2000'],
        ];
    }
}
