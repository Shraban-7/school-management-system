<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="utf-8">
    <title>Academic Transcript</title>
    @php
        $accent = $template->accent_color ?? '#1e3a8a';
        $style = $template->style ?? 'classic';
        $isModern = $style === 'modern';
        $showParents = $template->show_parents ?? true;
    @endphp
    <style>
        * { font-family: kalpurush, solaimanlipi, sans-serif; }
        body { color: #1e293b; font-size: 12px; margin: 0; }
        .sheet { border: 2px solid {{ $accent }}; padding: 18px 22px; }
        .head-modern { background: {{ $accent }}; color: #ffffff; padding: 14px 18px; margin: -18px -22px 14px -22px; }
        .head-classic { text-align: center; border-bottom: 2px solid {{ $accent }}; padding-bottom: 10px; margin-bottom: 12px; }
        .head h1, .head-classic h1, .head-modern h1 { margin: 0; font-size: 20px; }
        .head-classic h1 { color: {{ $accent }}; }
        .logo { height: 48px; width: 48px; object-fit: contain; margin-bottom: 6px; }
        .logo-white { background: #ffffff; padding: 3px; border-radius: 6px; height: 44px; width: 44px; object-fit: contain; }
        .bn { font-size: 13px; margin: 2px 0; opacity: 0.9; }
        .meta { font-size: 10px; margin-top: 4px; opacity: 0.85; }
        .badge { display: inline-block; background: {{ $accent }}; color: #ffffff; padding: 4px 12px; font-size: 11px; font-weight: bold; letter-spacing: 0.8px; text-transform: uppercase; margin-top: 8px; border-radius: 3px; }
        .title { text-align: center; font-size: 13px; font-weight: bold; margin: 8px 0 12px; background: #f1f5f9; padding: 5px 8px; }
        .info { width: 100%; margin-bottom: 12px; border-collapse: collapse; border: 1px solid #e2e8f0; }
        .info td { padding: 4px 8px; font-size: 11px; border: 1px solid #e2e8f0; }
        .info .label { color: #64748b; width: 110px; background: #f8fafc; }
        table.marks { width: 100%; border-collapse: collapse; margin-bottom: 14px; }
        table.marks th, table.marks td { border: 1px solid #cbd5e1; padding: 6px 8px; font-size: 11px; }
        table.marks th { background: #f1f5f9; text-align: left; color: #0f172a; }
        table.marks td.num, table.marks th.num { text-align: center; }
        .fail { color: #b91c1c; font-weight: bold; }
        .pass { color: #15803d; font-weight: bold; }
        .summary { width: 100%; border-collapse: collapse; margin-top: 6px; }
        .summary td { border: 1px solid #cbd5e1; padding: 7px 10px; font-size: 12px; }
        .summary .k { background: #f1f5f9; font-weight: bold; width: 25%; }
        .note { margin-top: 10px; font-size: 10px; color: #475569; }
        .foot { margin-top: 42px; width: 100%; }
        .foot td { font-size: 11px; text-align: center; color: #334155; padding-top: 6px; border-top: 1px solid #64748b; }
        .foot-wrap td { border: none; padding: 0 18px; width: 33%; }
        .hm-name { font-size: 10px; color: #0f172a; margin-bottom: 2px; border: none !important; }
    </style>
</head>
<body>
<div class="sheet">
    @if($isModern)
        <div class="head-modern">
            <table style="width:100%;border-collapse:collapse;">
                <tr>
                    <td style="vertical-align:middle;">
                        @if(!empty($logoDataUri))
                            <img src="{{ $logoDataUri }}" class="logo-white" alt="Logo" style="float:left;margin-right:10px;" />
                        @endif
                        <h1>{{ $report['institution']['name_en'] ?? 'School' }}</h1>
                        @if(!empty($report['institution']['name_bn']))
                            <div class="bn">{{ $report['institution']['name_bn'] }}</div>
                        @endif
                        <div class="meta">
                            {{ $report['institution']['address'] ?? '' }}
                            @if(!empty($report['institution']['eiin_number'])) &bull; EIIN: {{ $report['institution']['eiin_number'] }} @endif
                            @if(!empty($report['institution']['board_affiliation'])) &bull; {{ $report['institution']['board_affiliation'] }} Board @endif
                        </div>
                    </td>
                    <td style="text-align:right;vertical-align:middle;">
                        <strong style="font-size:12px;letter-spacing:0.5px;">{{ $template->header_title_en ?? 'ACADEMIC TRANSCRIPT' }}</strong>
                    </td>
                </tr>
            </table>
        </div>
    @else
        <div class="head-classic">
            @if(!empty($logoDataUri))
                <img src="{{ $logoDataUri }}" class="logo" alt="Logo" /><br>
            @endif
            <h1>{{ $report['institution']['name_en'] ?? 'School' }}</h1>
            @if(!empty($report['institution']['name_bn']))
                <div class="bn">{{ $report['institution']['name_bn'] }}</div>
            @endif
            <div class="meta">
                @if(!empty($report['institution']['address'])) {{ $report['institution']['address'] }} @endif
                @if(!empty($report['institution']['eiin_number'])) &bull; EIIN: {{ $report['institution']['eiin_number'] }} @endif
                @if(!empty($report['institution']['board_affiliation'])) &bull; Board: {{ $report['institution']['board_affiliation'] }} @endif
            </div>
            <div class="badge">{{ $template->header_title_en ?? 'ACADEMIC TRANSCRIPT' }}</div>
        </div>
    @endif

    <div class="title">
        {{ $report['exam']['name_en'] }} &mdash; Session: {{ $report['exam']['session_name'] ?? '—' }}
    </div>

    <table class="info">
        <tr>
            <td class="label">Student</td>
            <td><strong>{{ $report['student']['name_en'] }}</strong></td>
            <td class="label">Roll No</td>
            <td>{{ $report['student']['roll_number'] ?? '—' }}</td>
        </tr>
        <tr>
            <td class="label">Class</td>
            <td>{{ $report['student']['class_label'] ?? '—' }}</td>
            <td class="label">Exam Type</td>
            <td>{{ $report['exam']['exam_type'] ?? '—' }}</td>
        </tr>
        @if($showParents)
            <tr>
                <td class="label">Father&apos;s Name</td>
                <td>{{ $report['student']['father_name'] ?? '—' }}</td>
                <td class="label">Mother&apos;s Name</td>
                <td>{{ $report['student']['mother_name'] ?? '—' }}</td>
            </tr>
        @endif
    </table>

    @if(empty($report['summary']['has_marks']))
        <p style="text-align:center;color:#64748b;">No marks have been recorded for this student in this exam.</p>
    @else
        <table class="marks">
            <thead>
                <tr>
                    <th>Subject</th>
                    <th class="num">Written</th>
                    <th class="num">MCQ</th>
                    <th class="num">Practical</th>
                    <th class="num">Total</th>
                    <th class="num">Full</th>
                    <th class="num">Grade</th>
                    <th class="num">Point</th>
                </tr>
            </thead>
            <tbody>
                @foreach($report['subjects'] as $s)
                    <tr>
                        <td>{{ $s['subject_en'] }}</td>
                        <td class="num">{{ $s['is_absent'] ? '—' : rtrim(rtrim(number_format($s['written_marks'] ?? 0, 1), '0'), '.') }}</td>
                        <td class="num">{{ $s['is_absent'] ? '—' : rtrim(rtrim(number_format($s['mcq_marks'] ?? 0, 1), '0'), '.') }}</td>
                        <td class="num">{{ $s['is_absent'] ? '—' : rtrim(rtrim(number_format($s['practical_marks'] ?? 0, 1), '0'), '.') }}</td>
                        <td class="num">{{ $s['is_absent'] ? 'Abs' : rtrim(rtrim(number_format($s['total'] ?? 0, 1), '0'), '.') }}</td>
                        <td class="num">{{ rtrim(rtrim(number_format($s['full_marks'], 1), '0'), '.') }}</td>
                        <td class="num {{ $s['passed'] ? 'pass' : 'fail' }}">{{ $s['grade'] }}</td>
                        <td class="num">{{ number_format($s['point'], 2) }}</td>
                    </tr>
                @endforeach
            </tbody>
        </table>

        <table class="summary">
            <tr>
                <td class="k">Total Marks</td>
                <td>{{ rtrim(rtrim(number_format($report['summary']['total'], 1), '0'), '.') }} / {{ rtrim(rtrim(number_format($report['summary']['full_total'], 1), '0'), '.') }}</td>
                <td class="k">GPA</td>
                <td>{{ $report['summary']['gpa'] === null ? '—' : number_format($report['summary']['gpa'], 2) }}</td>
            </tr>
            <tr>
                <td class="k">Letter Grade</td>
                <td>{{ $report['summary']['grade'] }}</td>
                <td class="k">Result</td>
                <td class="{{ $report['summary']['passed'] ? 'pass' : 'fail' }}">
                    {{ $report['summary']['passed'] ? 'PASSED' : 'FAILED' }}
                </td>
            </tr>
        </table>
    @endif

    @if(!empty($template?->body_text_en))
        <div class="note">{{ $template->body_text_en }}</div>
    @endif

    <table class="foot foot-wrap">
        <tr>
            <td></td>
            <td></td>
            <td class="hm-name">{{ $report['institution']['headmaster_name_en'] ?? '' }}</td>
        </tr>
        <tr>
            <td>{{ $template->left_signature_label ?? 'Prepared By' }}</td>
            <td>{{ $template->middle_signature_label ?? 'Class Teacher' }}</td>
            <td>{{ $template->right_signature_label ?? 'Headmaster / Principal' }}</td>
        </tr>
    </table>
</div>
</body>
</html>
