<?php

namespace App\Http\Requests;

use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreStockOutRequest extends FormRequest
{
    /**
     * Determine if the user is authorized to make this request.
     */
    public function authorize(): bool
    {
        return true;
    }

    /**
     * Get the validation rules that apply to the request.
     *
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        return [
            'facility_id' => ['required', 'integer', Rule::exists('facilities', 'id')],
            'transaction_date' => ['required', 'date', 'before_or_equal:today'],
            'document_number' => ['nullable', 'string', 'max:100'],
            'notes' => ['nullable', 'string', 'max:1000'],
            'items' => ['required', 'array', 'min:1', 'max:100'],
            'items.*.contraceptive_id' => ['required', 'integer', Rule::exists('contraceptives', 'id')],
            'items.*.quantity' => ['required', 'integer', 'min:1', 'max:10000000'],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function attributes(): array
    {
        return [
            'facility_id' => 'faskes tujuan',
            'transaction_date' => 'tanggal distribusi',
            'document_number' => 'nomor permintaan',
            'items' => 'daftar barang',
            'items.*.contraceptive_id' => 'ALOKON',
            'items.*.quantity' => 'jumlah',
        ];
    }
}
