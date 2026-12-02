<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class AdmissionApplication extends Model
{
    protected $guarded = ['*'];

    protected $table = 'admission_applications';

    protected $casts = [
        'date_of_birth' => 'date',
        'admission_test_date' => 'date',
        'previous_gpa' => 'decimal:2',
        'admission_fee_amount' => 'decimal:2',
        'admission_test_score' => 'decimal:2',
        'fee_paid' => 'boolean',
        'submitted_documents' => 'array',
        'reviewed_at' => 'datetime',
    ];

    public const STATUSES = [
        'pending',
        'under_review',
        'approved',
        'rejected',
        'enrolled',
    ];

    public const DOCUMENT_CHECKLIST = [
        'birth_certificate' => 'Birth Registration Certificate (জন্ম নিবন্ধন সনদ)',
        'passport_photos' => 'Passport Size Photographs (২ কপি পাসপোর্ট ছবি)',
        'previous_marksheet' => 'Previous Class Marksheet / Transcript',
        'transfer_certificate' => 'Transfer Certificate / TC (ছাড়পত্র)',
        'father_nid' => "Father's NID Photocopy",
        'mother_nid' => "Mother's NID Photocopy",
        'testimonial' => 'Character / Testimonial Certificate',
    ];

    public function photoUrl(): ?string
    {
        if (! $this->photo_path) {
            return null;
        }

        if (str_starts_with($this->photo_path, 'http://') || str_starts_with($this->photo_path, 'https://') || str_starts_with($this->photo_path, '/')) {
            return $this->photo_path;
        }

        return '/storage/'.ltrim($this->photo_path, '/');
    }

    public function institution(): BelongsTo
    {
        return $this->belongsTo(Institution::class);
    }

    public function academicSession(): BelongsTo
    {
        return $this->belongsTo(AcademicSession::class, 'session_id');
    }

    public function targetClass(): BelongsTo
    {
        return $this->belongsTo(ClassesAndSection::class, 'class_id');
    }

    public function enrolledStudent(): BelongsTo
    {
        return $this->belongsTo(Student::class, 'enrolled_student_id');
    }

    public function reviewer(): BelongsTo
    {
        return $this->belongsTo(User::class, 'reviewed_by');
    }

    /**
     * @return array<string, mixed>
     */
    public function toDisplayArray(): array
    {
        return [
            'id' => $this->id,
            'application_no' => $this->application_no,
            'session_id' => $this->session_id,
            'session_name' => $this->academicSession?->session_name,
            'class_id' => $this->class_id,
            'class_label' => $this->targetClass
                ? "{$this->targetClass->class_level} - {$this->targetClass->section_name}"
                : $this->applying_for_class,
            'applicant_name_en' => $this->applicant_name_en,
            'applicant_name_bn' => $this->applicant_name_bn,
            'photo_url' => $this->photoUrl(),
            'date_of_birth' => $this->date_of_birth?->toDateString(),
            'gender' => $this->gender,
            'blood_group' => $this->blood_group,
            'religion' => $this->religion,
            'nationality' => $this->nationality,
            'birth_certificate_number' => $this->birth_certificate_number,
            'applying_for_class' => $this->applying_for_class,
            'version' => $this->version,
            'shift' => $this->shift,
            'group' => $this->group,
            'father_name_en' => $this->father_name_en,
            'father_name_bn' => $this->father_name_bn,
            'father_nid' => $this->father_nid,
            'father_phone' => $this->father_phone,
            'father_occupation' => $this->father_occupation,
            'mother_name_en' => $this->mother_name_en,
            'mother_name_bn' => $this->mother_name_bn,
            'mother_nid' => $this->mother_nid,
            'mother_phone' => $this->mother_phone,
            'mother_occupation' => $this->mother_occupation,
            'guardian_name' => $this->guardian_name,
            'guardian_relation' => $this->guardian_relation,
            'guardian_phone' => $this->guardian_phone,
            'guardian_address' => $this->guardian_address,
            'present_address' => $this->present_address,
            'permanent_address' => $this->permanent_address,
            'previous_school' => $this->previous_school,
            'previous_class' => $this->previous_class,
            'previous_gpa' => $this->previous_gpa !== null ? (float) $this->previous_gpa : null,
            'tc_number' => $this->tc_number,
            'submitted_documents' => $this->submitted_documents ?? [],
            'admission_fee_amount' => (float) $this->admission_fee_amount,
            'fee_paid' => (bool) $this->fee_paid,
            'payment_reference' => $this->payment_reference,
            'admission_test_date' => $this->admission_test_date?->toDateString(),
            'admission_test_score' => $this->admission_test_score !== null ? (float) $this->admission_test_score : null,
            'status' => $this->status,
            'remarks' => $this->remarks,
            'enrolled_student_id' => $this->enrolled_student_id,
            'reviewer_name' => $this->reviewer?->name,
            'reviewed_at' => $this->reviewed_at?->toDateTimeString(),
            'created_at' => $this->created_at?->toDateString(),
        ];
    }
}
