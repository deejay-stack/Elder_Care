<?php

namespace App\Http\Requests\Care;

use Illuminate\Foundation\Http\FormRequest;

class CredentialRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user() !== null;
    }

    public function rules(): array
    {
        return [

            'title' => ['required', 'string', 'min:2', 'max:150'],
            'issuer' => ['required', 'string', 'min:2', 'max:150'],
            'document' => ['required', 'file', 'mimes:pdf,jpg,jpeg,png', 'extensions:pdf,jpg,jpeg,png', 'max:5120'],
        ];
    }
}
