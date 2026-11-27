<?php

namespace App\Http\Requests;

use App\Enums\FacilityType;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class FacilityRequest extends FormRequest
{
    /**
     * Determine if the user is authorized to make this request.
     */
    public function authorize(): bool
    {
        return true;
    }

    /**
     * Prepare the data for validation.
     */
    protected function prepareForValidation(): void
    {
        $this->merge(['code' => strtoupper(trim((string) $this->input('code')))]);
    }

    /**
     * Get the validation rules that apply to the request.
     *
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        return [
            'code' => ['required', 'string', 'max:50', Rule::unique('facilities')->ignore($this->route('facility'))],
            'name' => ['required', 'string', 'max:255'],
            'type' => ['required', Rule::enum(FacilityType::class)],
            'address' => ['nullable', 'string', 'max:1000'],
            'pic_name' => ['nullable', 'string', 'max:255'],
            'phone' => ['nullable', 'string', 'max:30'],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function attributes(): array
    {
        return [
            'code' => 'kode faskes',
            'name' => 'nama faskes',
            'type' => 'jenis faskes',
            'address' => 'alamat',
            'pic_name' => 'penanggung jawab',
            'phone' => 'telepon',
        ];
    }
}
