<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('classes_and_sections', function (Blueprint $table): void {
            $table->string('section_name', 30)->change();
            $table->string('shift', 20)->default('general')->after('section_name');
            $table->foreignId('class_teacher_id')->nullable()->after('room_number')->constrained('teachers')->nullOnDelete();
            $table->unsignedSmallInteger('capacity')->nullable()->after('class_teacher_id');
        });

        Schema::table('subjects', function (Blueprint $table): void {
            $table->decimal('written_full_marks', 5, 1)->nullable()->after('pass_marks');
            $table->decimal('written_pass_marks', 5, 1)->nullable()->after('written_full_marks');
            $table->decimal('mcq_full_marks', 5, 1)->nullable()->after('written_pass_marks');
            $table->decimal('mcq_pass_marks', 5, 1)->nullable()->after('mcq_full_marks');
            $table->decimal('practical_full_marks', 5, 1)->nullable()->after('mcq_pass_marks');
            $table->decimal('practical_pass_marks', 5, 1)->nullable()->after('practical_full_marks');
        });

        Schema::table('students', function (Blueprint $table): void {
            $table->string('student_uid', 40)->nullable()->index()->after('roll_number');
            $table->string('photo_path')->nullable()->after('name_bn');
            $table->string('board_roll', 40)->nullable()->after('birth_certificate_number');
            $table->string('board_registration_no', 40)->nullable()->after('board_roll');
            $table->boolean('stipend_eligible')->default(false)->after('previous_gpa');
        });

        Schema::table('teachers', function (Blueprint $table): void {
            $table->string('biometric_id', 50)->nullable()->index()->after('nid_number');
            $table->string('mpo_index_no', 50)->nullable()->after('biometric_id');
            $table->string('ntrca_reg_no', 50)->nullable()->after('mpo_index_no');
            $table->string('pds_id', 50)->nullable()->after('ntrca_reg_no');
            $table->string('shift', 20)->default('general')->after('designation');
            $table->string('photo_path')->nullable()->after('name_bn');
        });

        Schema::table('zkteco_devices', function (Blueprint $table): void {
            $table->string('serial_number', 100)->nullable()->index()->after('name');
            $table->string('adms_secret', 120)->nullable()->after('comm_key');
        });

        Schema::table('fee_invoices', function (Blueprint $table): void {
            $table->decimal('discount_amount', 10, 2)->default(0)->after('amount');
            $table->string('waiver_reason')->nullable()->after('discount_amount');
        });

        Schema::table('fee_payments', function (Blueprint $table): void {
            $table->string('receipt_number', 50)->nullable()->index()->after('reference_number');
        });
    }

    public function down(): void
    {
        Schema::table('fee_payments', function (Blueprint $table): void {
            $table->dropColumn('receipt_number');
        });

        Schema::table('fee_invoices', function (Blueprint $table): void {
            $table->dropColumn(['discount_amount', 'waiver_reason']);
        });

        Schema::table('zkteco_devices', function (Blueprint $table): void {
            $table->dropColumn(['serial_number', 'adms_secret']);
        });

        Schema::table('teachers', function (Blueprint $table): void {
            $table->dropColumn(['biometric_id', 'mpo_index_no', 'ntrca_reg_no', 'pds_id', 'shift', 'photo_path']);
        });

        Schema::table('students', function (Blueprint $table): void {
            $table->dropColumn(['student_uid', 'photo_path', 'board_roll', 'board_registration_no', 'stipend_eligible']);
        });

        Schema::table('subjects', function (Blueprint $table): void {
            $table->dropColumn([
                'written_full_marks',
                'written_pass_marks',
                'mcq_full_marks',
                'mcq_pass_marks',
                'practical_full_marks',
                'practical_pass_marks',
            ]);
        });

        Schema::table('classes_and_sections', function (Blueprint $table): void {
            $table->dropConstrainedForeignId('class_teacher_id');
            $table->dropColumn(['shift', 'capacity']);
            $table->string('section_name', 5)->change();
        });
    }
};
