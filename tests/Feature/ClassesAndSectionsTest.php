<?php

use App\Enums\UserRole;
use App\Models\ClassesAndSection;
use App\Models\User;

it('creates multiple sections for a class in one request', function () {
    makeInstitution();
    $admin = User::factory()->create(['role' => UserRole::ADMIN]);

    $this->actingAs($admin)
        ->post('/admin/classes-and-sections', [
            'version' => 'Bangla Medium',
            'class_level' => 'Class 9',
            'group_stream' => 'Science',
            'sections' => ['A', 'B', 'C'],
            'shift' => 'general',
            'capacity' => 40,
        ])
        ->assertRedirect(route('admin.classes-and-sections.index'))
        ->assertSessionHasNoErrors();

    $sections = ClassesAndSection::query()
        ->where('class_level', 'Class 9')
        ->orderBy('section_name')
        ->pluck('section_name')
        ->all();

    expect($sections)->toBe(['A', 'B', 'C'])
        ->and(ClassesAndSection::query()->where('capacity', 40)->count())->toBe(3);
});

it('skips sections that already exist', function () {
    $institution = makeInstitution();
    $admin = User::factory()->create(['role' => UserRole::ADMIN]);

    makeClass($institution, [
        'version' => 'Bangla Medium',
        'class_level' => 'Class 9',
        'section_name' => 'A',
    ]);

    $this->actingAs($admin)
        ->post('/admin/classes-and-sections', [
            'version' => 'Bangla Medium',
            'class_level' => 'Class 9',
            'sections' => ['A', 'B'],
        ])
        ->assertRedirect(route('admin.classes-and-sections.index'))
        ->assertSessionHasNoErrors();

    expect(
        ClassesAndSection::query()->where('class_level', 'Class 9')->count()
    )->toBe(2);
});

it('requires at least one section', function () {
    makeInstitution();
    $admin = User::factory()->create(['role' => UserRole::ADMIN]);

    $this->actingAs($admin)
        ->post('/admin/classes-and-sections', [
            'version' => 'Bangla Medium',
            'class_level' => 'Class 9',
            'sections' => [],
        ])
        ->assertSessionHasErrors('sections');
});
