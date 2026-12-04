<?php

use Illuminate\Support\Facades\Route;

Route::get('/', function () {
    return response()->json([
        'name' => config('app.name'),
        'message' => 'HafaShoes REST API. Gunakan frontend React di http://localhost:5173.',
        'api' => url('/api'),
    ]);
});
