<?php

namespace App\Http\Requests;

use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreStockInRequest extends FormRequest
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
            'transaction_date' => ['required', 'date', 'before_or_equal:today'],
            'source' => ['required', 'string', 'max:255'],
            'document_number' => ['required', 'string', 'max:100'],
            'notes' => ['nullable', 'string', 'max:1000'],
            'items' => ['required', 'array', 'min:1', 'max:100'],
            'items.*.contraceptive_id' => ['required', 'integer', Rule::exists('contraceptives', 'id')],
            'items.*.batch_number' => ['required', 'string', 'max:100'],
            'items.*.expired_date' => ['required', 'date', 'after:transaction_date'],
            'items.*.quantity' => ['required', 'integer', 'min:1', 'max:10000000'],
            'items.*.unit_price' => ['nullable', 'numeric', 'min:0', 'max:999999999'],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function attributes(): array
    {
        return [
            'transaction_date' => 'tanggal penerimaan',
            'source' => 'sumber/supplier',
            'document_number' => 'nomor faktur/SBBK',
            'items' => 'daftar barang',
            'items.*.contraceptive_id' => 'ALOKON',
            'items.*.batch_number' => 'nomor batch',
            'items.*.expired_date' => 'tanggal kedaluwarsa',
            'items.*.quantity' => 'jumlah',
            'items.*.unit_price' => 'harga satuan',
        ];
    }
}
