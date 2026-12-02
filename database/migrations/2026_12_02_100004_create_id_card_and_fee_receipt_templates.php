<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('id_card_templates', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('institution_id')->constrained('institutions')->cascadeOnDelete();
            $table->string('name', 120);
            $table->string('style', 30)->default('classic_vertical');
            $table->string('orientation', 15)->default('portrait');
            $table->string('header_title_en', 160)->default('STUDENT IDENTITY CARD');
            $table->string('header_title_bn', 160)->default('শিক্ষার্থী পরিচয়পত্র');
            $table->string('sub_header_en', 200)->nullable();
            $table->string('accent_color', 20)->default('#1e3a8a');
            $table->unsignedTinyInteger('cards_per_row')->default(3);
            $table->boolean('show_photo')->default(true);
            $table->boolean('show_blood_group')->default(true);
            $table->boolean('show_father_name')->default(true);
            $table->boolean('show_guardian_phone')->default(true);
            $table->boolean('show_address')->default(false);
            $table->boolean('show_dob')->default(false);
            $table->boolean('show_watermark')->default(true);
            $table->boolean('show_qr_code')->default(true);
            $table->string('valid_until_label', 120)->nullable();
            $table->string('authority_label_en', 120)->default('Headmaster / Principal');
            $table->string('authority_label_bn', 120)->default('প্রধান শিক্ষক / অধ্যক্ষ');
            $table->text('back_notice_en')->nullable();
            $table->boolean('is_default')->default(false);
            $table->timestamps();

            $table->index(['institution_id', 'is_default']);
        });

        Schema::create('fee_receipt_templates', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('institution_id')->constrained('institutions')->cascadeOnDelete();
            $table->string('name', 120);
            $table->string('style', 30)->default('standard_dual');
            $table->string('header_title_en', 160)->default('MONEY RECEIPT');
            $table->string('header_title_bn', 160)->default('টাকা প্রাপ্তির রসিদ');
            $table->string('sub_header_en', 200)->nullable();
            $table->string('sub_header_bn', 200)->nullable();
            $table->string('accent_color', 20)->default('#0f766e');
            $table->string('copy_mode', 20)->default('dual');
            $table->boolean('show_logo')->default(true);
            $table->boolean('show_watermark')->default(true);
            $table->boolean('show_father_name')->default(true);
            $table->boolean('show_invoice_breakdown')->default(true);
            $table->boolean('show_balance_due')->default(true);
            $table->boolean('show_amount_in_words')->default(true);
            $table->boolean('show_collected_by')->default(true);
            $table->text('footer_note_en')->nullable();
            $table->text('footer_note_bn')->nullable();
            $table->string('officer_title_en', 120)->default('Accounts Officer');
            $table->string('officer_title_bn', 120)->default('হিসাবরক্ষক');
            $table->string('authority_title_en', 120)->default('Headmaster / Principal');
            $table->string('authority_title_bn', 120)->default('প্রধান শিক্ষক / অধ্যক্ষ');
            $table->boolean('is_default')->default(false);
            $table->timestamps();

            $table->index(['institution_id', 'is_default']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('fee_receipt_templates');
        Schema::dropIfExists('id_card_templates');
    }
};
