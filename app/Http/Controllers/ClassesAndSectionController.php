<?php

namespace App\Http\Controllers;

use App\Models\ClassesAndSection;
use App\Models\Institution;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class ClassesAndSectionController extends Controller
{
    public function index(): Response
    {
        $items = ClassesAndSection::query()
            ->with(['institution:id,name_en', 'classTeacher:id,name_en'])
            ->orderBy('class_level')
            ->orderBy('section_name')
            ->paginate(20)
            ->through(fn (ClassesAndSection $c) => [
                'id' => $c->id,
                'institution_name' => $c->institution?->name_en,
                'version' => $c->version,
                'class_level' => $c->class_level,
                'group_stream' => $c->group_stream,
                'section_name' => $c->section_name,
                'shift' => $c->shift ?? 'general',
                'room_number' => $c->room_number,
                'capacity' => $c->capacity,
                'class_teacher_name' => $c->classTeacher?->name_en,
                'created_at' => $c->created_at?->toDateString(),
            ]);

        return Inertia::render('Admin/ClassesAndSections/Index', [
            'items' => $items,
            'sidebar' => app(DashboardController::class)->adminSidebar(),
        ]);
    }

    public function create(): Response
    {
        $teachers = \App\Models\Teacher::query()
            ->where('is_active', true)
            ->orderBy('name_en')
            ->get(['id', 'name_en', 'designation'])
            ->map(fn ($t) => ['value' => $t->id, 'label' => trim($t->name_en.' ('.($t->designation ?: 'Teacher').')')]);

        return Inertia::render('Admin/ClassesAndSections/Create', [
            'sidebar' => app(DashboardController::class)->adminSidebar(),
            'versions' => ['Bangla Medium', 'English Version', 'English Medium'],
            'groupStreams' => ['Science', 'Arts', 'Commerce', 'General'],
            'teachers' => $teachers,
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'version' => ['required', 'string', 'max:20'],
            'class_level' => ['required', 'string', 'max:50'],
            'group_stream' => ['nullable', 'string', 'max:50'],
            'section_name' => ['required', 'string', 'max:30'],
            'shift' => ['nullable', 'in:morning,day,general'],
            'room_number' => ['nullable', 'string', 'max:20'],
            'class_teacher_id' => ['nullable', 'exists:teachers,id'],
            'capacity' => ['nullable', 'integer', 'min:1', 'max:300'],
        ]);

        $validated['institution_id'] = Institution::current()->id;
        $validated['shift'] = $validated['shift'] ?? 'general';

        (new ClassesAndSection)->forceFill($validated)->save();

        return to_route('admin.classes-and-sections.index')
            ->with('flash.message', 'Class & section created successfully.');
    }

    public function edit(ClassesAndSection $classesAndSection): Response
    {
        $teachers = \App\Models\Teacher::query()
            ->where('is_active', true)
            ->orderBy('name_en')
            ->get(['id', 'name_en', 'designation'])
            ->map(fn ($t) => ['value' => $t->id, 'label' => trim($t->name_en.' ('.($t->designation ?: 'Teacher').')')]);

        return Inertia::render('Admin/ClassesAndSections/Edit', [
            'item' => [
                'id' => $classesAndSection->id,
                'institution_id' => $classesAndSection->institution_id,
                'version' => $classesAndSection->version,
                'class_level' => $classesAndSection->class_level,
                'group_stream' => $classesAndSection->group_stream,
                'section_name' => $classesAndSection->section_name,
                'shift' => $classesAndSection->shift ?? 'general',
                'room_number' => $classesAndSection->room_number,
                'class_teacher_id' => $classesAndSection->class_teacher_id,
                'capacity' => $classesAndSection->capacity,
            ],
            'sidebar' => app(DashboardController::class)->adminSidebar(),
            'versions' => ['Bangla Medium', 'English Version', 'English Medium'],
            'groupStreams' => ['Science', 'Arts', 'Commerce', 'General'],
            'teachers' => $teachers,
        ]);
    }

    public function update(Request $request, ClassesAndSection $classesAndSection): RedirectResponse
    {
        $validated = $request->validate([
            'version' => ['required', 'string', 'max:20'],
            'class_level' => ['required', 'string', 'max:50'],
            'group_stream' => ['nullable', 'string', 'max:50'],
            'section_name' => ['required', 'string', 'max:30'],
            'shift' => ['nullable', 'in:morning,day,general'],
            'room_number' => ['nullable', 'string', 'max:20'],
            'class_teacher_id' => ['nullable', 'exists:teachers,id'],
            'capacity' => ['nullable', 'integer', 'min:1', 'max:300'],
        ]);

        $validated['institution_id'] = Institution::current()->id;
        $validated['shift'] = $validated['shift'] ?? 'general';

        $classesAndSection->forceFill($validated)->save();

        return to_route('admin.classes-and-sections.index')
            ->with('flash.message', 'Class & section updated successfully.');
    }

    public function destroy(ClassesAndSection $classesAndSection): RedirectResponse
    {
        $classesAndSection->delete();

        return to_route('admin.classes-and-sections.index')
            ->with('flash.message', 'Class & section deleted successfully.');
    }
}
