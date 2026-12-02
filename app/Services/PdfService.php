<?php

namespace App\Services;

use Illuminate\Http\Response;
use Mpdf\Config\ConfigVariables;
use Mpdf\Config\FontVariables;
use Mpdf\Mpdf;

class PdfService
{
    /**
     * Render a Blade view to a downloadable PDF with full Bengali (Bangla)
     * OpenType conjunct & matra shaping via mPDF + Kalpurush/SolaimanLipi.
     *
     * @param  array<string, mixed>  $data
     */
    public static function downloadView(
        string $view,
        array $data,
        string $filename,
        string $format = 'A4',
        int $marginTop = 10,
        int $marginRight = 10,
        int $marginBottom = 10,
        int $marginLeft = 10,
    ): Response {
        $html = view($view, $data)->render();

        $defaultConfig = (new ConfigVariables)->getDefaults();
        $fontDirs = $defaultConfig['fontDir'];

        $defaultFontConfig = (new FontVariables)->getDefaults();
        $fontData = $defaultFontConfig['fontdata'];

        $customFontDir = storage_path('fonts');
        if (is_dir($customFontDir)) {
            $fontDirs[] = $customFontDir;
        }

        $hasKalpurush = is_file(storage_path('fonts/kalpurush.ttf'));
        if ($hasKalpurush) {
            $fontData['kalpurush'] = [
                'R' => 'kalpurush.ttf',
                'B' => 'kalpurush.ttf',
                'I' => 'kalpurush.ttf',
                'BI' => 'kalpurush.ttf',
                'useOTL' => 0xFF,
                'useKashida' => 75,
            ];
        }

        $tempDir = storage_path('framework/cache/mpdf');
        if (! is_dir($tempDir)) {
            @mkdir($tempDir, 0775, true);
        }

        $mpdf = new Mpdf([
            'mode' => 'utf-8',
            'format' => $format,
            'margin_top' => $marginTop,
            'margin_right' => $marginRight,
            'margin_bottom' => $marginBottom,
            'margin_left' => $marginLeft,
            'tempDir' => $tempDir,
            'fontDir' => $fontDirs,
            'fontdata' => $fontData,
            'default_font' => $hasKalpurush ? 'kalpurush' : 'solaimanlipi',
            'autoScriptToLang' => true,
            'autoLangToFont' => true,
        ]);

        $mpdf->WriteHTML($html);
        $content = $mpdf->Output($filename, 'S');

        return response($content, 200, [
            'Content-Type' => 'application/pdf',
            'Content-Disposition' => 'attachment; filename="'.$filename.'"',
        ]);
    }
}
