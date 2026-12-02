<?php

namespace App\Http\Controllers;

use App\Models\ActivityLog;
use App\Models\Institution;
use App\Models\SchoolHoliday;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class SchoolHolidayController extends Controller
{
    public function index(Request $request): Response
    {
        $institutionId = Institution::current()->id;

        $holidays = SchoolHoliday::query()
            ->where('institution_id', $institutionId)
            ->orderBy('start_date')
            ->paginate(20)
            ->through(fn (SchoolHoliday $h) => [
                'id' => $h->id,
                'title_en' => $h->title_en,
                'title_bn' => $h->title_bn,
                'start_date' => $h->start_date?->toDateString(),
                'end_date' => $h->end_date?->toDateString(),
                'holiday_type' => $h->holiday_type,
                'description' => $h->description,
                'is_active' => (bool) $h->is_active,
            ]);

        $userRole = $request->user()?->role?->value ?? 'admin';

        return Inertia::render('Admin/Holidays/Index', [
            'holidays' => $holidays,
            'sidebar' => app(DashboardController::class)->fullSidebar($userRole),
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $institutionId = Institution::current()->id;

        $validated = $request->validate([
            'title_en' => ['required', 'string', 'max:200'],
            'title_bn' => ['nullable', 'string', 'max:200'],
            'start_date' => ['required', 'date'],
            'end_date' => ['required', 'date', 'after_or_equal:start_date'],
            'holiday_type' => ['required', 'in:government,religious,vacation,institutional'],
            'description' => ['nullable', 'string', 'max:1000'],
            'is_active' => ['boolean'],
        ]);

        $holiday = new SchoolHoliday;
        $holiday->forceFill([
            ...$validated,
            'institution_id' => $institutionId,
            'is_active' => $request->boolean('is_active', true),
        ])->save();

        ActivityLog::record($request->user(), 'added holiday', $holiday->title_en, SchoolHoliday::class, $holiday->id);

        return back()->with('flash.message', 'Holiday saved to academic calendar.');
    }

    public function seedBangladeshiDefaults(Request $request): RedirectResponse
    {
        $institutionId = Institution::current()->id;
        $year = now()->year;

        $defaults = [
            ['title_en' => 'International Mother Language Day', 'title_bn' => 'শহীদ দিবস ও আন্তর্জাতিক মাতৃভাষা দিবস', 'date' => "{$year}-02-21", 'type' => 'government'],
            ['title_en' => 'Independence & National Day', 'title_bn' => 'মহান স্বাধীনতা ও জাতীয় দিবস', 'date' => "{$year}-03-26", 'type' => 'government'],
            ['title_en' => 'Pahela Boishakh (Bengali New Year)', 'title_bn' => 'পহেলা বৈশাখ (বাংলা নববর্ষ)', 'date' => "{$year}-04-14", 'type' => 'government'],
            ['title_en' => 'May Day', 'title_bn' => 'মহান মে দিবস', 'date' => "{$year}-05-01", 'type' => 'government'],
            ['title_en' => 'July Mass Uprising Day', 'title_bn' => 'জুলাই গণঅভ্যুত্থান দিবস', 'date' => "{$year}-08-05", 'type' => 'government'],
            ['title_en' => 'Victory Day', 'title_bn' => 'মহান বিজয় দিবস', 'date' => "{$year}-12-16", 'type' => 'government'],
        ];

        $added = 0;
        foreach ($defaults as $item) {
            $exists = SchoolHoliday::query()
                ->where('institution_id', $institutionId)
                ->whereDate('start_date', $item['date'])
                ->where('title_en', $item['title_en'])
                ->exists();

            if (! $exists) {
                $holiday = new SchoolHoliday;
                $holiday->forceFill([
                    'institution_id' => $institutionId,
                    'title_en' => $item['title_en'],
                    'title_bn' => $item['title_bn'],
                    'start_date' => $item['date'],
                    'end_date' => $item['date'],
                    'holiday_type' => $item['type'],
                    'is_active' => true,
                ])->save();
                $added++;
            }
        }

        return back()->with('flash.message', "Added {$added} Bangladesh national calendar holiday(s) for {$year}.");
    }

    public function destroy(Request $request, SchoolHoliday $holiday): RedirectResponse
    {
        $title = $holiday->title_en;
        $holiday->delete();
        ActivityLog::record($request->user(), 'deleted holiday', $title);

        return back()->with('flash.message', 'Holiday removed.');
    }
}
