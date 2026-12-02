<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <title>Admission Circular - {{ $school->name_en }}</title>
    <style>
        * { box-sizing: border-box; margin: 0; padding: 0; }
        body { font-family: kalpurush, solaimanlipi, sans-serif; font-size: 11px; color: #0f172a; line-height: 1.55; }
        .header { text-align: center; border-bottom: 2px solid #312e81; padding-bottom: 12px; margin-bottom: 16px; }
        .logo-img { width: 62px; height: 62px; object-fit: contain; margin-bottom: 6px; }
        .school-name { font-size: 18px; font-weight: bold; color: #1e1b4b; text-transform: uppercase; }
        .meta { font-size: 9.5px; color: #475569; margin-top: 3px; }
        .banner { background: #312e81; color: #ffffff; text-align: center; padding: 7px 12px; font-size: 13px; font-weight: bold; letter-spacing: 1px; text-transform: uppercase; border-radius: 4px; margin-bottom: 14px; }
        .section { margin-bottom: 14px; }
        .section-title { font-size: 11px; font-weight: bold; color: #1e1b4b; text-transform: uppercase; border-left: 3px solid #4f46e5; background: #eef2ff; padding: 5px 10px; margin-bottom: 8px; }
        .box { border: 1px solid #cbd5e1; background: #f8fafc; padding: 10px 12px; border-radius: 4px; white-space: pre-line; }
        table.fees { width: 100%; border-collapse: collapse; margin-top: 4px; }
        table.fees th, table.fees td { border: 1px solid #cbd5e1; padding: 6px 8px; text-align: left; font-size: 10px; }
        table.fees th { background: #f1f5f9; font-weight: bold; color: #1e293b; }
        ul.docs { padding-left: 18px; }
        ul.docs li { margin-bottom: 4px; }
        .sig { margin-top: 36px; text-align: right; font-size: 10px; }
        .sig-line { display: inline-block; width: 200px; border-top: 1px solid #334155; padding-top: 4px; text-align: center; }
        .footer { margin-top: 22px; border-top: 1px solid #e2e8f0; padding-top: 6px; font-size: 8.5px; color: #64748b; text-align: center; }
    </style>
</head>
<body>
    <div class="header">
        @if ($logoDataUri)
            <img src="{{ $logoDataUri }}" alt="School Logo" class="logo-img"><br>
        @endif
        <div class="school-name">{{ $school->name_en }}</div>
        <div class="meta">
            @if ($school->eiin_number) EIIN: {{ $school->eiin_number }} @endif
            @if ($school->board_affiliation) | Board: {{ $school->board_affiliation }} @endif
            @if ($school->established_year) | Established: {{ $school->established_year }} @endif
        </div>
        @if ($school->address)
            <div class="meta">{{ $school->address }}</div>
        @endif
        <div class="meta">
            @if ($school->phone) Phone: {{ $school->phone }} @endif
            @if ($school->email) | Email: {{ $school->email }} @endif
            @if ($school->website) | {{ $school->website }} @endif
        </div>
    </div>

    <div class="banner">Official Admission Circular &amp; Guidelines ({{ now()->format('Y') }})</div>

    <div class="section">
        <div class="section-title">1. Admission Notice &amp; Key Dates</div>
        <div class="box">{{ $school->admission_info ?: 'Admissions are now open for the upcoming academic session. Prospective students and guardians are requested to collect or download the official admission form and submit it along with required documents before the closing date.' }}</div>
    </div>

    <div class="section">
        <div class="section-title">2. Eligibility &amp; Admission Guidelines</div>
        <div class="box">{{ $school->admission_guidelines ?: "1. Candidates must meet age and previous-class completion requirements per Bangladesh Ministry of Education guidelines.\n2. Admission forms must be accurately filled and signed by the legal guardian.\n3. Selection is based on merit, admission test / lottery (as applicable), and document verification." }}</div>
    </div>

    @if ($admissionFees->isNotEmpty())
        <div class="section">
            <div class="section-title">3. Admission Fee Structure</div>
            <table class="fees">
                <thead>
                    <tr>
                        <th>Fee Title</th>
                        <th>Class / Scope</th>
                        <th style="text-align: right;">Amount (BDT)</th>
                    </tr>
                </thead>
                <tbody>
                    @foreach ($admissionFees as $fee)
                        <tr>
                            <td>{{ $fee->name_en }}</td>
                            <td>{{ $fee->class ? $fee->class->class_level.' - '.$fee->class->section_name : 'All Classes' }}</td>
                            <td style="text-align: right;">BDT {{ number_format((float) $fee->amount, 2) }}</td>
                        </tr>
                    @endforeach
                </tbody>
            </table>
        </div>
    @endif

    <div class="section">
        <div class="section-title">{{ $admissionFees->isNotEmpty() ? '4.' : '3.' }} Required Documents at Submission</div>
        <ul class="docs">
            @foreach ($documentChecklist as $label)
                <li>{{ $label }}</li>
            @endforeach
        </ul>
    </div>

    <div class="sig">
        <div class="sig-line">
            <strong>{{ $school->headmaster_name_en ?: 'Headmaster / Principal' }}</strong><br>
            {{ $school->name_en }}
        </div>
    </div>

    <div class="footer">
        Published on {{ now()->format('d M Y') }} | Official Admission Office Copy
    </div>
</body>
</html>
