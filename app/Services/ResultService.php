<?php

namespace App\Services;

use App\Helpers\GradeScale;
use App\Models\Exam;
use App\Models\Mark;
use App\Models\Student;
use App\Models\Subject;
use Illuminate\Support\Collection;

/**
 * Turns raw marks into Bangladesh Education Board style GPA results:
 *  - Component-wise pass checks (CQ/Written, MCQ, Practical) when component pass marks are defined on Subject.
 *  - Overall F (GPA 0.00) if any compulsory subject fails or is absent.
 *  - SSC/HSC/Dakhil 4th (optional) subject bonus rule: optional subjects do not fail the student;
 *    grade points above 2.00 add (point - 2.00) bonus to the compulsory GPA numerator, capped at 5.00.
 *  - Tie-aware merit position (excluding failed and unmarked students).
 */
class ResultService
{
    /**
     * Evaluate a single subject mark into a grade row.
     *
     * @return array<string, mixed>
     */
    public function evaluateMark(Mark $mark): array
    {
        $subject = $mark->subject;
        $full = (float) ($subject?->full_marks ?: 100);
        $pass = (float) ($subject?->pass_marks ?: 33);
        $subjectType = $subject?->subject_type ?: 'compulsory';

        $base = [
            'subject_id' => $mark->subject_id,
            'subject_en' => $subject?->name_en,
            'subject_bn' => $subject?->name_bn,
            'subject_type' => $subjectType,
            'full_marks' => $full,
            'pass_marks' => $pass,
            'written_marks' => $mark->is_absent ? null : (float) $mark->written_marks,
            'mcq_marks' => $mark->is_absent ? null : (float) $mark->mcq_marks,
            'practical_marks' => $mark->is_absent ? null : (float) $mark->practical_marks,
        ];

        if ($mark->is_absent) {
            return $base + [
                'total' => null,
                'grade' => 'Abs',
                'point' => 0.00,
                'passed' => false,
                'component_failed' => false,
                'is_absent' => true,
            ];
        }

        $total = (float) $mark->total_marks;
        $componentFailed = $this->hasComponentFailure($mark, $subject);

        if ($componentFailed) {
            return $base + [
                'total' => $total,
                'grade' => 'F',
                'point' => 0.00,
                'passed' => false,
                'component_failed' => true,
                'is_absent' => false,
            ];
        }

        $grade = GradeScale::calculate($total, $full, $pass);

        return $base + [
            'total' => $total,
            'grade' => $grade['grade'],
            'point' => $grade['point'],
            'passed' => $total >= $pass,
            'component_failed' => false,
            'is_absent' => false,
        ];
    }

    /**
     * Check written, MCQ, and practical pass thresholds when configured on the subject.
     */
    protected function hasComponentFailure(Mark $mark, ?Subject $subject): bool
    {
        if (! $subject) {
            return false;
        }

        if ($subject->written_pass_marks !== null && (float) $mark->written_marks < (float) $subject->written_pass_marks) {
            return true;
        }

        if ($subject->mcq_pass_marks !== null && (float) $mark->mcq_marks < (float) $subject->mcq_pass_marks) {
            return true;
        }

        if ($subject->practical_pass_marks !== null && (float) $mark->practical_marks < (float) $subject->practical_pass_marks) {
            return true;
        }

        return false;
    }

    /**
     * Aggregate a collection of evaluated subject rows into an overall result.
     *
     * @param  Collection<int, array<string, mixed>>  $subjects
     * @return array<string, mixed>
     */
    public function summarize(Collection $subjects): array
    {
        if ($subjects->isEmpty()) {
            return [
                'subject_count' => 0,
                'total' => 0.0,
                'full_total' => 0.0,
                'failed_count' => 0,
                'gpa' => null,
                'grade' => 'N/A',
                'passed' => null,
                'optional_bonus' => 0.0,
            ];
        }

        $compulsory = $subjects->filter(fn (array $row) => ($row['subject_type'] ?? 'compulsory') !== 'optional')->values();
        $optional = $subjects->filter(fn (array $row) => ($row['subject_type'] ?? 'compulsory') === 'optional')->values();

        // Fallback if student only has optional subjects entered
        if ($compulsory->isEmpty()) {
            $compulsory = $optional;
            $optional = collect();
        }

        $compulsoryFailed = $compulsory->where('passed', false)->count();
        $totalObtained = (float) $subjects->whereNotNull('total')->sum('total');
        $fullTotal = (float) $subjects->sum('full_marks');

        if ($compulsoryFailed > 0) {
            return [
                'subject_count' => $subjects->count(),
                'total' => $totalObtained,
                'full_total' => $fullTotal,
                'failed_count' => $subjects->where('passed', false)->count(),
                'gpa' => 0.00,
                'grade' => 'F',
                'passed' => false,
                'optional_bonus' => 0.0,
            ];
        }

        $compulsoryPointsSum = (float) $compulsory->sum('point');
        $optionalBonus = (float) $optional->sum(function (array $row): float {
            if (! ($row['passed'] ?? false)) {
                return 0.0;
            }

            return max(0.0, (float) ($row['point'] ?? 0) - 2.0);
        });

        $gpa = round(min(5.00, ($compulsoryPointsSum + $optionalBonus) / max(1, $compulsory->count())), 2);

        return [
            'subject_count' => $subjects->count(),
            'total' => $totalObtained,
            'full_total' => $fullTotal,
            'failed_count' => $optional->where('passed', false)->count(),
            'gpa' => $gpa,
            'grade' => GradeScale::letterFromGpa($gpa),
            'passed' => true,
            'optional_bonus' => round($optionalBonus, 2),
        ];
    }

    /**
     * Full report card for one student in one exam.
     *
     * @return array<string, mixed>
     */
    public function studentResult(Student $student, Exam $exam): array
    {
        $marks = Mark::query()
            ->where('exam_id', $exam->id)
            ->where('student_id', $student->id)
            ->with('subject')
            ->get();

        $subjects = $marks
            ->map(fn (Mark $m) => $this->evaluateMark($m))
            ->sortBy('subject_en')
            ->values();

        return $this->summarize($subjects) + [
            'subjects' => $subjects->all(),
            'has_marks' => $marks->isNotEmpty(),
        ];
    }

    /**
     * Class/section tabulation for an exam: tie-aware ranked list of passed students, followed by failed/unmarked.
     *
     * @return array{columns: array<int, array{id: int, name_en: ?string}>, rows: array<int, array<string, mixed>>}
     */
    public function classResults(Exam $exam, ?int $classId = null): array
    {
        $students = Student::query()
            ->where('institution_id', $exam->institution_id)
            ->where('is_active', true)
            ->when($classId, fn ($q) => $q->where('class_id', $classId))
            ->with('class:id,class_level,section_name')
            ->orderBy('roll_number')
            ->get();

        $marksByStudent = Mark::query()
            ->where('exam_id', $exam->id)
            ->whereIn('student_id', $students->pluck('id'))
            ->with('subject')
            ->get()
            ->groupBy('student_id');

        $columns = collect();

        $rows = $students->map(function (Student $student) use ($marksByStudent, $columns) {
            $evaluated = ($marksByStudent[$student->id] ?? collect())
                ->map(fn (Mark $m) => $this->evaluateMark($m))
                ->sortBy('subject_en')
                ->values();

            foreach ($evaluated as $row) {
                if ($row['subject_id'] && ! $columns->has($row['subject_id'])) {
                    $columns->put($row['subject_id'], [
                        'id' => $row['subject_id'],
                        'name_en' => $row['subject_en'],
                    ]);
                }
            }

            $summary = $this->summarize($evaluated);

            return [
                'student_id' => $student->id,
                'roll_number' => $student->roll_number,
                'name_en' => $student->name_en,
                'name_bn' => $student->name_bn,
                'class_label' => $student->class
                    ? trim($student->class->class_level.' '.$student->class->section_name)
                    : null,
                'subjects' => $evaluated->keyBy('subject_id')->all(),
                'gpa' => $summary['gpa'],
                'grade' => $summary['grade'],
                'total' => $summary['total'],
                'full_total' => $summary['full_total'],
                'passed' => $summary['passed'],
                'failed_count' => $summary['failed_count'],
                'has_marks' => $evaluated->isNotEmpty(),
            ];
        });

        $ranked = $rows
            ->sort(function (array $a, array $b) {
                if ($a['passed'] !== $b['passed']) {
                    return $a['passed'] ? -1 : 1;
                }

                return ($b['gpa'] <=> $a['gpa']) ?: ($b['total'] <=> $a['total']);
            })
            ->values();

        // Standard tie-aware competition ranking (1, 1, 3...) ONLY for students who passed.
        $passIndex = 0;
        $lastRank = null;
        $lastGpa = null;
        $lastTotal = null;

        $ranked = $ranked->map(function (array $row) use (&$passIndex, &$lastRank, &$lastGpa, &$lastTotal) {
            if (! $row['has_marks'] || $row['passed'] !== true) {
                $row['position'] = null;

                return $row;
            }

            $passIndex++;
            if ($lastGpa === $row['gpa'] && $lastTotal === $row['total']) {
                $row['position'] = $lastRank;
            } else {
                $lastRank = $passIndex;
                $lastGpa = $row['gpa'];
                $lastTotal = $row['total'];
                $row['position'] = $passIndex;
            }

            return $row;
        });

        return [
            'columns' => $columns->values()->all(),
            'rows' => $ranked->all(),
        ];
    }
}
