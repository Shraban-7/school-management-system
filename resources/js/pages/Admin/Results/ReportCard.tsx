import { Head } from '@inertiajs/react';
import { useEffect } from 'react';
import DashboardLayout from '@/layouts/DashboardLayout';
import type { DocumentTemplate, DocumentTemplateConfig } from '@/components/DocumentTemplateTypes';
import ReportCard, { type Report } from '@/components/ReportCard';
import { useSidebarStack } from '@/composables/useNavStack';
import type { SidebarConfig } from '@/types/sidebar';

interface Props {
    report: Report;
    template?: DocumentTemplateConfig;
    templates?: DocumentTemplate[];
    backHref: string;
    pdfHref: string;
    sidebar: SidebarConfig;
}

export default function ReportCardPage({ report, template, templates, backHref, pdfHref, sidebar }: Props) {
    const sidebarStack = useSidebarStack();
    useEffect(() => {
        sidebarStack.set(sidebar);
    }, [sidebar]);

    return (
        <DashboardLayout>
            <Head title={`Gradesheet - ${report.student.name_en}`} />
            <ReportCard
                report={report}
                template={template}
                templates={templates}
                backHref={backHref}
                pdfHref={pdfHref}
            />
        </DashboardLayout>
    );
}
