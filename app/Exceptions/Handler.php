<?php

namespace App\Exceptions;

use Illuminate\Foundation\Exceptions\Handler as ExceptionHandler;
use Illuminate\Http\Request;
use Symfony\Component\HttpKernel\Exception\HttpException;
use Throwable;

class Handler extends ExceptionHandler
{
    /**
     * The list of the inputs that are never flashed to the session on validation exceptions.
     *
     * @var array<int, string>
     */
    protected $dontFlash = [
        'current_password',
        'password',
        'password_confirmation',
    ];

    /**
     * Register the exception handling callbacks for the application.
     */
    public function register(): void
    {
        $this->reportable(function (Throwable $e) {
            //
        });

        // Authenticated users hitting a page/action outside their role get
        // bounced back with a flash error, which the dashboard layout shows
        // as a "not authorized" modal (instead of Laravel's 403 page).
        $this->renderable(function (HttpException $e, Request $request) {
            if ($e->getStatusCode() === 403 && ! $request->is('api/*') && $request->user() !== null) {
                return redirect()
                    ->route($request->user()->role->value.'.dashboard')
                    ->with('flash.error', 'You are not authorized to access this page or perform this action.');
            }

            return null;
        });
    }

    /**
     * Determine if the exception handler response should be JSON.
     *
     * @param  \Illuminate\Http\Request  $request
     */
    protected function shouldReturnJson($request, Throwable $e): bool
    {
        return $request->is('api/*') || parent::shouldReturnJson($request, $e);
    }
}
