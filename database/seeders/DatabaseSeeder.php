 <?php
namespace Database\Seeders;

use App\Enums\UserRole;
use App\Models\User;
use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    use WithoutModelEvents;

    public function run(): void
    {
        // 1. Users (admins/staff)
        $i = 0;
        foreach (UserRole::cases() as $role) {
            User::factory()->create([
                'name' => $role->title(),
                'email' => $role->value.'@example.com',
                'phone' => '017'.str_pad((string) (11000000 + $i++), 8, '0', STR_PAD_LEFT),
                'role' => $role,
            ]);
        }

        // 2. Institution data
        $this->call(InstitutionSeeder::class);
        $this->call(AcademicSessionSeeder::class);
        $this->call(ClassesAndSectionSeeder::class);

        // 3. Subjects & teachers
        $this->call(SubjectSeeder::class);
        $this->call(TeacherSeeder::class);

        // 4. Students
        $this->call(StudentSeeder::class);

        // 4a. Guardian/parent logins linked to students
        $this->call(GuardianSeeder::class);

        // 5. Exams & marks
        $this->call(ExamSeeder::class);
        $this->call(MarkSeeder::class);

        // 6. Attendance
        $this->call(AttendanceRecordSeeder::class);

        // 7. Fees (structures + sample monthly invoices)
        $this->call(FeeSeeder::class);

        // 8. Public website content (notices, blog, activities, syllabus)
        $this->call(WebsiteContentSeeder::class);

        // 9. Examination, ID Card, Fee Receipt & Document templates + teacher linkage
        \App\Models\AdmitCardTemplate::ensureDefault();
        \App\Models\IdCardTemplate::ensureDefault();
        \App\Models\FeeReceiptTemplate::ensureDefault();
        \App\Models\DocumentTemplate::ensureDefaults();

        $teacherUser = User::where('role', UserRole::TEACHER)->first();
        $firstTeacher = \App\Models\Teacher::first();
        if ($teacherUser && $firstTeacher && ! $firstTeacher->user_id) {
            $firstTeacher->forceFill(['user_id' => $teacherUser->id])->save();
        }
    }
}
