<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('document_templates', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('institution_id')->constrained('institutions')->cascadeOnDelete();
            $table->string('document_type', 30);
            $table->string('name', 120);
            $table->string('style', 30)->default('classic');
            $table->string('header_title_en', 160);
            $table->string('header_title_bn', 160)->nullable();
            $table->string('sub_header_en', 200)->nullable();
            $table->string('sub_header_bn', 200)->nullable();
            $table->string('accent_color', 20)->default('#1e3a8a');
            $table->string('layout_mode', 25)->default('standard');
            $table->unsignedTinyInteger('cards_per_row')->default(3);
            $table->boolean('show_logo')->default(true);
            $table->boolean('show_watermark')->default(true);
            $table->boolean('show_seal')->default(true);
            $table->boolean('show_photo')->default(false);
            $table->boolean('show_bilingual')->default(true);
            $table->boolean('show_parents')->default(true);
            $table->text('body_text_en')->nullable();
            $table->text('body_text_bn')->nullable();
            $table->string('left_signature_label', 120)->default('Prepared By');
            $table->string('middle_signature_label', 120)->nullable();
            $table->string('right_signature_label', 120)->default('Headmaster / Principal');
            $table->boolean('is_default')->default(false);
            $table->timestamps();

            $table->index(['institution_id', 'document_type', 'is_default'], 'doc_templates_inst_type_default_idx');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('document_templates');
    }
};
