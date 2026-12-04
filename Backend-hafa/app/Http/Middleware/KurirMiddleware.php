<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class KurirMiddleware
{
    public function handle(Request $request, Closure $next): Response
    {
        if (! $request->user() || ! in_array($request->user()->role, ['admin', 'kurir'], true)) {
            abort(403, 'Hanya kurir atau admin yang boleh mengakses resource ini.');
        }

        return $next($request);
    }
}
