<?php

namespace App\Http\Requests;

use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreDisposalRequest extends FormRequest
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
            'document_number' => ['required', 'string', 'max:100'],
            'notes' => ['required', 'string', 'max:1000'],
            'items' => ['required', 'array', 'min:1', 'max:200'],
            'items.*.contraceptive_batch_id' => ['required', 'integer', 'distinct', Rule::exists('contraceptive_batches', 'id')],
            'items.*.quantity' => ['required', 'integer', 'min:1', 'max:10000000'],
            'items.*.notes' => ['nullable', 'string', 'max:500'],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function attributes(): array
    {
        return [
            'transaction_date' => 'tanggal pemusnahan',
            'document_number' => 'nomor Berita Acara Pemusnahan',
            'notes' => 'alasan pemusnahan',
            'items' => 'daftar batch',
            'items.*.contraceptive_batch_id' => 'batch',
            'items.*.quantity' => 'jumlah',
        ];
    }
}
