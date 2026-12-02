<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('admission_applications', function (Blueprint $table) {
            $table->id();
            $table->foreignId('institution_id')->constrained('institutions')->cascadeOnDelete();
            $table->foreignId('session_id')->nullable()->constrained('academic_sessions')->nullOnDelete();
            $table->foreignId('class_id')->nullable()->constrained('classes_and_sections')->nullOnDelete();
            $table->string('application_no', 40)->unique();
            $table->string('applicant_name_en');
            $table->string('applicant_name_bn')->nullable();
            $table->string('photo_path')->nullable();
            $table->date('date_of_birth')->nullable();
            $table->string('gender', 20)->default('Male');
            $table->string('blood_group', 10)->nullable();
            $table->string('religion', 40)->nullable();
            $table->string('nationality', 60)->default('Bangladeshi');
            $table->string('birth_certificate_number', 60)->nullable();
            $table->string('applying_for_class', 60);
            $table->string('version', 30)->default('Bangla');
            $table->string('shift', 30)->default('Morning');
            $table->string('group', 40)->nullable();
            $table->string('father_name_en')->nullable();
            $table->string('father_name_bn')->nullable();
            $table->string('father_nid', 40)->nullable();
            $table->string('father_phone', 30)->nullable();
            $table->string('father_occupation', 80)->nullable();
            $table->string('mother_name_en')->nullable();
            $table->string('mother_name_bn')->nullable();
            $table->string('mother_nid', 40)->nullable();
            $table->string('mother_phone', 30)->nullable();
            $table->string('mother_occupation', 80)->nullable();
            $table->string('guardian_name')->nullable();
            $table->string('guardian_relation', 60)->nullable();
            $table->string('guardian_phone', 30)->nullable();
            $table->text('guardian_address')->nullable();
            $table->text('present_address')->nullable();
            $table->text('permanent_address')->nullable();
            $table->string('previous_school')->nullable();
            $table->string('previous_class', 60)->nullable();
            $table->decimal('previous_gpa', 4, 2)->nullable();
            $table->string('tc_number', 60)->nullable();
            $table->json('submitted_documents')->nullable();
            $table->decimal('admission_fee_amount', 10, 2)->default(0);
            $table->boolean('fee_paid')->default(false);
            $table->string('payment_reference', 80)->nullable();
            $table->date('admission_test_date')->nullable();
            $table->decimal('admission_test_score', 6, 2)->nullable();
            $table->string('status', 30)->default('pending');
            $table->text('remarks')->nullable();
            $table->foreignId('enrolled_student_id')->nullable()->constrained('students')->nullOnDelete();
            $table->foreignId('reviewed_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('reviewed_at')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('admission_applications');
    }
};
