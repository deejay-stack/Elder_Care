<?php

namespace App\Http\Requests\Care;

use Illuminate\Foundation\Http\FormRequest;

class MessageRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user() !== null;
    }

    public function rules(): array
    {
        return [

            'body' => ['required', 'string', 'max:4000'],
            'submission_token' => ['required', 'uuid'],
        ];
    }
}
