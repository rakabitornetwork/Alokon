<?php

namespace App\Http\Requests;

use App\Enums\ContraceptiveUnit;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class ContraceptiveRequest extends FormRequest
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
            'category_id' => ['required', 'integer', Rule::exists('categories', 'id')],
            'code' => ['required', 'string', 'max:50', Rule::unique('contraceptives')->ignore($this->route('contraceptive'))],
            'name' => ['required', 'string', 'max:255'],
            'brand' => ['nullable', 'string', 'max:255'],
            'unit' => ['required', Rule::enum(ContraceptiveUnit::class)],
            'min_stock' => ['required', 'integer', 'min:0', 'max:10000000'],
            'description' => ['nullable', 'string', 'max:1000'],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function attributes(): array
    {
        return [
            'category_id' => 'kategori',
            'code' => 'kode SKU',
            'name' => 'nama ALOKON',
            'brand' => 'merek/pabrikan',
            'unit' => 'satuan',
            'min_stock' => 'stok minimum',
            'description' => 'keterangan',
        ];
    }
}
