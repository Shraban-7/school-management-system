<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <title>{{ $mode === 'blank' ? 'Blank Admission Form' : 'Admission Form - ' . $application->application_no }}</title>
    <style>
        * { box-sizing: border-box; margin: 0; padding: 0; }
        body { font-family: kalpurush, solaimanlipi, sans-serif; font-size: 10.5px; color: #0f172a; line-height: 1.45; }
        .header { border-bottom: 2px solid #312e81; padding-bottom: 10px; margin-bottom: 12px; }
        .header-table { width: 100%; border-collapse: collapse; }
        .header-table td { vertical-align: middle; }
        .logo-cell { width: 68px; }
        .logo-img { width: 58px; height: 58px; object-fit: contain; border-radius: 6px; }
        .school-name { font-size: 16px; font-weight: bold; color: #1e1b4b; text-transform: uppercase; letter-spacing: 0.4px; }
        .school-meta { font-size: 9px; color: #475569; margin-top: 2px; }
        .photo-cell { width: 92px; text-align: right; }
        .photo-box { width: 82px; height: 96px; border: 1.5px dashed #94a3b8; display: inline-block; text-align: center; vertical-align: middle; line-height: 92px; font-size: 8.5px; color: #64748b; overflow: hidden; }
        .photo-img { width: 82px; height: 96px; object-fit: cover; border: 1px solid #cbd5e1; }
        .banner { background: #312e81; color: #ffffff; text-align: center; padding: 5px 10px; font-size: 11.5px; font-weight: bold; letter-spacing: 1px; text-transform: uppercase; margin-bottom: 10px; border-radius: 3px; }
        .meta-bar { width: 100%; border-collapse: collapse; margin-bottom: 10px; background: #f8fafc; border: 1px solid #cbd5e1; }
        .meta-bar td { padding: 5px 8px; font-size: 9.5px; border-right: 1px solid #e2e8f0; }
        .meta-bar td:last-child { border-right: none; }
        .section-title { background: #eef2ff; color: #1e1b4b; font-weight: bold; font-size: 10px; text-transform: uppercase; letter-spacing: 0.5px; padding: 4px 8px; border-left: 3px solid #4f46e5; margin: 10px 0 6px; }
        .info-table { width: 100%; border-collapse: collapse; margin-bottom: 6px; }
        .info-table td { padding: 4px 6px; border: 1px solid #cbd5e1; vertical-align: top; }
        .label { width: 22%; font-weight: bold; color: #334155; background: #f8fafc; font-size: 9.5px; }
        .value { width: 28%; color: #0f172a; font-size: 9.5px; }
        .checklist { width: 100%; border-collapse: collapse; margin-top: 4px; }
        .checklist td { padding: 3px 6px; font-size: 9.2px; width: 50%; }
        .box { display: inline-block; width: 10px; height: 10px; border: 1px solid #334155; text-align: center; line-height: 9px; font-size: 8px; margin-right: 5px; }
        .box.checked { background: #312e81; color: #ffffff; border-color: #312e81; }
        .declaration { margin-top: 10px; padding: 7px 9px; background: #f8fafc; border: 1px solid #e2e8f0; font-size: 9px; color: #334155; }
        .signatures { width: 100%; border-collapse: collapse; margin-top: 28px; }
        .signatures td { width: 33.3%; text-align: center; font-size: 9px; color: #334155; padding-top: 4px; }
        .sig-line { border-top: 1px solid #475569; width: 80%; margin: 0 auto 4px; }
        .footer { margin-top: 14px; border-top: 1px solid #e2e8f0; padding-top: 5px; font-size: 8px; color: #64748b; text-align: center; }
    </style>
</head>
<body>
    <div class="header">
        <table class="header-table">
            <tr>
                <td class="logo-cell">
                    @if ($logoDataUri)
                        <img src="{{ $logoDataUri }}" alt="Logo" class="logo-img">
                    @endif
                </td>
                <td style="text-align: center; padding: 0 8px;">
                    <div class="school-name">{{ $school->name_en }}</div>
                    <div class="school-meta">
                        @if ($school->eiin_number) EIIN: {{ $school->eiin_number }} @endif
                        @if ($school->board_affiliation) | Board: {{ $school->board_affiliation }} @endif
                        @if ($school->established_year) | Est. {{ $school->established_year }} @endif
                    </div>
                    @if ($school->address)
                        <div class="school-meta">{{ $school->address }}</div>
                    @endif
                    <div class="school-meta">
                        @if ($school->phone) Phone: {{ $school->phone }} @endif
                        @if ($school->email) | Email: {{ $school->email }} @endif
                    </div>
                </td>
                <td class="photo-cell">
                    @if ($photoDataUri)
                        <img src="{{ $photoDataUri }}" alt="Applicant Photo" class="photo-img">
                    @else
                        <div class="photo-box">Passport Photo</div>
                    @endif
                </td>
            </tr>
        </table>
    </div>

    <div class="banner">
        {{ $mode === 'blank' ? 'Student Admission Application Form' : 'Student Admission Application Form' }}
    </div>

    @php
        $isFilled = $mode === 'filled' && $application;
        $submitted = $isFilled ? ($application->submitted_documents ?? []) : [];
    @endphp

    <table class="meta-bar">
        <tr>
            <td><strong>Form / App No:</strong> {{ $isFilled ? $application->application_no : 'ADM-____-______' }}</td>
            <td><strong>Session:</strong> {{ $isFilled ? ($application->academicSession?->session_name ?? now()->format('Y')) : now()->format('Y') }}</td>
            <td><strong>Date:</strong> {{ $isFilled ? ($application->created_at?->format('d M Y') ?? now()->format('d M Y')) : '____ / ____ / ______' }}</td>
            <td><strong>Status:</strong> {{ $isFilled ? strtoupper(str_replace('_', ' ', $application->status)) : 'NEW' }}</td>
        </tr>
    </table>

    <div class="section-title">1. Applicant &amp; Academic Preference</div>
    <table class="info-table">
        <tr>
            <td class="label">Applicant Name (EN)</td>
            <td class="value">{{ $isFilled ? $application->applicant_name_en : '' }}</td>
            <td class="label">Applicant Name (BN)</td>
            <td class="value">{{ $isFilled ? ($application->applicant_name_bn ?: '—') : '' }}</td>
        </tr>
        <tr>
            <td class="label">Applying For Class</td>
            <td class="value">{{ $isFilled ? $application->applying_for_class : '' }}</td>
            <td class="label">Version / Shift</td>
            <td class="value">{{ $isFilled ? trim(($application->version ?? 'Bangla').' / '.($application->shift ?? 'Morning')) : '' }}</td>
        </tr>
        <tr>
            <td class="label">Group (Class 9-12)</td>
            <td class="value">{{ $isFilled ? ($application->group ?: 'General') : '' }}</td>
            <td class="label">Date of Birth</td>
            <td class="value">{{ $isFilled ? ($application->date_of_birth?->format('d M Y') ?: '—') : '' }}</td>
        </tr>
        <tr>
            <td class="label">Gender / Blood Group</td>
            <td class="value">{{ $isFilled ? trim(($application->gender ?? '').($application->blood_group ? ' / '.$application->blood_group : '')) : '' }}</td>
            <td class="label">Religion / Nationality</td>
            <td class="value">{{ $isFilled ? trim(($application->religion ?: '—').' / '.($application->nationality ?: 'Bangladeshi')) : '' }}</td>
        </tr>
        <tr>
            <td class="label">Birth Reg. No (17-digit)</td>
            <td class="value" colspan="3">{{ $isFilled ? ($application->birth_certificate_number ?: '—') : '' }}</td>
        </tr>
    </table>

    <div class="section-title">2. Parents &amp; Guardian Information</div>
    <table class="info-table">
        <tr>
            <td class="label">Father's Name</td>
            <td class="value">{{ $isFilled ? ($application->father_name_en ?: '—') : '' }}</td>
            <td class="label">Father's Phone / NID</td>
            <td class="value">{{ $isFilled ? trim(($application->father_phone ?: '—').($application->father_nid ? ' | '.$application->father_nid : '')) : '' }}</td>
        </tr>
        <tr>
            <td class="label">Mother's Name</td>
            <td class="value">{{ $isFilled ? ($application->mother_name_en ?: '—') : '' }}</td>
            <td class="label">Mother's Phone / NID</td>
            <td class="value">{{ $isFilled ? trim(($application->mother_phone ?: '—').($application->mother_nid ? ' | '.$application->mother_nid : '')) : '' }}</td>
        </tr>
        <tr>
            <td class="label">Guardian Name &amp; Relation</td>
            <td class="value">{{ $isFilled ? trim(($application->guardian_name ?: '—').($application->guardian_relation ? ' ('.$application->guardian_relation.')' : '')) : '' }}</td>
            <td class="label">Guardian Phone</td>
            <td class="value">{{ $isFilled ? ($application->guardian_phone ?: '—') : '' }}</td>
        </tr>
        <tr>
            <td class="label">Present Address</td>
            <td class="value">{{ $isFilled ? ($application->present_address ?: '—') : '' }}</td>
            <td class="label">Permanent Address</td>
            <td class="value">{{ $isFilled ? ($application->permanent_address ?: '—') : '' }}</td>
        </tr>
    </table>

    <div class="section-title">3. Previous Academic Record</div>
    <table class="info-table">
        <tr>
            <td class="label">Previous School</td>
            <td class="value">{{ $isFilled ? ($application->previous_school ?: '—') : '' }}</td>
            <td class="label">Previous Class</td>
            <td class="value">{{ $isFilled ? ($application->previous_class ?: '—') : '' }}</td>
        </tr>
        <tr>
            <td class="label">Previous GPA / Result</td>
            <td class="value">{{ $isFilled ? ($application->previous_gpa !== null ? number_format((float) $application->previous_gpa, 2) : '—') : '' }}</td>
            <td class="label">Transfer Cert. (TC) No</td>
            <td class="value">{{ $isFilled ? ($application->tc_number ?: '—') : '' }}</td>
        </tr>
    </table>

    <div class="section-title">4. Required Documents Checklist</div>
    <table class="checklist">
        @foreach (array_chunk($documentChecklist, 2, true) as $row)
            <tr>
                @foreach ($row as $key => $label)
                    @php $checked = in_array($key, $submitted, true); @endphp
                    <td>
                        <span class="box {{ $checked ? 'checked' : '' }}">{{ $checked ? '✓' : '' }}</span>
                        {{ $label }}
                    </td>
                @endforeach
            </tr>
        @endforeach
    </table>

    <div class="section-title">5. For Office Use Only</div>
    <table class="info-table">
        <tr>
            <td class="label">Admission Fee (BDT)</td>
            <td class="value">{{ $isFilled ? 'BDT '.number_format((float) $application->admission_fee_amount, 2).' ('.($application->fee_paid ? 'PAID' : 'UNPAID').')' : 'BDT ____________ (Paid / Unpaid)' }}</td>
            <td class="label">Payment Ref / Receipt</td>
            <td class="value">{{ $isFilled ? ($application->payment_reference ?: '—') : '' }}</td>
        </tr>
        <tr>
            <td class="label">Admission Test Date</td>
            <td class="value">{{ $isFilled ? ($application->admission_test_date?->format('d M Y') ?: '—') : '' }}</td>
            <td class="label">Test Score / Remarks</td>
            <td class="value">{{ $isFilled ? trim(($application->admission_test_score !== null ? $application->admission_test_score : '—').($application->remarks ? ' — '.$application->remarks : '')) : '' }}</td>
        </tr>
    </table>

    <div class="declaration">
        <strong>Declaration:</strong> I hereby declare that all information provided in this admission application is true and correct. I agree to abide by all academic, attendance, and disciplinary rules of {{ $school->name_en }}.
    </div>

    <table class="signatures">
        <tr>
            <td><div class="sig-line"></div>Applicant / Guardian Signature</td>
            <td><div class="sig-line"></div>Admission Office Verification</td>
            <td><div class="sig-line"></div>{{ $school->headmaster_name_en ?: 'Headmaster / Principal' }}</td>
        </tr>
    </table>

    <div class="footer">
        Generated on {{ now()->format('d M Y, h:i A') }} | {{ $school->name_en }}
    </div>
</body>
</html>
