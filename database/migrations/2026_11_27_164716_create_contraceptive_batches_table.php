<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::create('contraceptive_batches', function (Blueprint $table) {
            $table->id();
            $table->foreignId('contraceptive_id')->constrained()->restrictOnDelete();
            $table->string('batch_number', 100);
            $table->date('expired_date');
            $table->unsignedInteger('initial_qty');
            $table->unsignedInteger('current_qty');
            $table->decimal('unit_price', 14, 2)->default(0);
            $table->timestamps();

            $table->unique(['contraceptive_id', 'batch_number']);
            $table->index(['expired_date', 'current_qty']);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('contraceptive_batches');
    }
};
