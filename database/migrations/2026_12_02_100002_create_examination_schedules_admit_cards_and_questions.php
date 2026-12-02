<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('exam_schedules', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('institution_id')->constrained('institutions')->cascadeOnDelete();
            $table->foreignId('exam_id')->constrained('exams')->cascadeOnDelete();
            $table->foreignId('class_id')->constrained('classes_and_sections')->cascadeOnDelete();
            $table->foreignId('subject_id')->constrained('subjects')->cascadeOnDelete();
            $table->date('exam_date');
            $table->string('start_time', 10)->default('10:00');
            $table->string('end_time', 10)->default('13:00');
            $table->string('room_number', 50)->nullable();
            $table->string('seat_range', 80)->nullable();
            $table->string('invigilator_name', 120)->nullable();
            $table->string('instructions', 500)->nullable();
            $table->timestamps();

            $table->unique(['exam_id', 'class_id', 'subject_id'], 'exam_schedules_unique_slot');
            $table->index(['exam_id', 'exam_date']);
        });

        Schema::create('admit_card_templates', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('institution_id')->constrained('institutions')->cascadeOnDelete();
            $table->string('name', 120);
            $table->string('style', 30)->default('classic_board');
            $table->string('header_title_en', 160)->default('ADMIT CARD');
            $table->string('header_title_bn', 160)->default('প্রবেশপত্র');
            $table->string('sub_header_en', 200)->nullable();
            $table->string('sub_header_bn', 200)->nullable();
            $table->string('accent_color', 20)->default('#1e3a8a');
            $table->string('paper_size', 15)->default('A4');
            $table->unsignedTinyInteger('cards_per_page')->default(1);
            $table->boolean('show_photo')->default(true);
            $table->boolean('show_schedule')->default(true);
            $table->boolean('show_seat_plan')->default(true);
            $table->boolean('show_fee_clearance')->default(true);
            $table->boolean('require_fee_clearance')->default(false);
            $table->boolean('show_watermark')->default(true);
            $table->text('instructions_en')->nullable();
            $table->text('instructions_bn')->nullable();
            $table->string('controller_title_en', 120)->default('Exam Controller / Headmaster');
            $table->string('controller_title_bn', 120)->default('পরীক্ষা নিয়ন্ত্রক / প্রধান শিক্ষক');
            $table->string('class_teacher_label_en', 120)->default('Class Teacher');
            $table->string('class_teacher_label_bn', 120)->default('শ্রেণি শিক্ষক');
            $table->boolean('is_default')->default(false);
            $table->timestamps();

            $table->index(['institution_id', 'is_default']);
        });

        Schema::create('question_papers', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('institution_id')->constrained('institutions')->cascadeOnDelete();
            $table->foreignId('exam_id')->nullable()->constrained('exams')->nullOnDelete();
            $table->foreignId('subject_id')->constrained('subjects')->cascadeOnDelete();
            $table->foreignId('class_id')->nullable()->constrained('classes_and_sections')->nullOnDelete();
            $table->foreignId('teacher_id')->nullable()->constrained('teachers')->nullOnDelete();
            $table->foreignId('submitted_by')->constrained('users')->cascadeOnDelete();
            $table->foreignId('reviewed_by')->nullable()->constrained('users')->nullOnDelete();
            $table->string('title_en', 255);
            $table->string('title_bn', 255)->nullable();
            $table->string('language', 10)->default('bn');
            $table->string('term_label', 120)->nullable();
            $table->unsignedSmallInteger('time_allowed_minutes')->default(150);
            $table->decimal('full_marks', 6, 1)->default(100);
            $table->decimal('pass_marks', 6, 1)->nullable();
            $table->text('instructions_en')->nullable();
            $table->text('instructions_bn')->nullable();
            $table->string('attachment_path')->nullable();
            $table->string('attachment_name')->nullable();
            $table->string('status', 30)->default('draft');
            $table->text('review_notes')->nullable();
            $table->timestamp('submitted_at')->nullable();
            $table->timestamp('reviewed_at')->nullable();
            $table->string('print_layout', 20)->default('single');
            $table->timestamps();

            $table->index(['institution_id', 'status']);
            $table->index(['submitted_by', 'status']);
        });

        Schema::create('question_paper_items', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('question_paper_id')->constrained('question_papers')->cascadeOnDelete();
            $table->unsignedSmallInteger('sort_order')->default(1);
            $table->string('section_label', 120)->nullable();
            $table->string('question_type', 20)->default('cq');
            $table->decimal('marks', 5, 1)->default(10);
            $table->text('stem_text');
            $table->json('sub_questions')->nullable();
            $table->json('options')->nullable();
            $table->string('correct_answer', 500)->nullable();
            $table->timestamps();

            $table->index(['question_paper_id', 'sort_order']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('question_paper_items');
        Schema::dropIfExists('question_papers');
        Schema::dropIfExists('admit_card_templates');
        Schema::dropIfExists('exam_schedules');
    }
};
