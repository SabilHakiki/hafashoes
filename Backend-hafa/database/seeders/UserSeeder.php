<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class UserSeeder extends Seeder
{
    public function run(): void
    {
        $users = [
            [
                'name' => 'Admin HafaShoes',
                'email' => 'admin@hafashoes.test',
                'phone' => '081234567890',
                'address' => 'Kudus, Jawa Tengah',
                'role' => 'admin',
            ],
            [
                'name' => 'Sabil Hakiki',
                'email' => 'user@hafashoes.test',
                'phone' => '081234567891',
                'address' => 'Jetis Kapuan, Jati, Kudus, Jawa Tengah',
                'role' => 'user',
            ],
            [
                'name' => 'Kurir HafaShoes',
                'email' => 'kurir@hafashoes.test',
                'phone' => '081234567892',
                'address' => 'Kudus, Jawa Tengah',
                'role' => 'kurir',
            ],
        ];

        foreach ($users as $user) {
            User::updateOrCreate(
                ['email' => $user['email']],
                [
                    ...$user,
                    'password' => Hash::make('password'),
                ]
            );
        }
    }
}
