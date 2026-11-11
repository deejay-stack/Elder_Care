<?php

namespace Database\Seeders;

use App\Models\CareService;
use App\Models\Skill;
use Illuminate\Database\Seeder;

class CatalogSeeder extends Seeder
{
    public function run(): void
    {
        foreach ([
            'Companionship' => 'Conversation, shared activities and a reassuring presence during everyday routines.',
            'Daily living assistance' => 'Respectful nonmedical support with agreed personal routines and daily activities.',
            'Meal preparation' => 'Help with preparing agreed meals and practical household mealtime routines.',
            'Mobility assistance' => 'Agreed nonmedical help moving around the home and carrying out daily activities.',
        ] as $name => $description) {
            CareService::firstOrCreate(['name' => $name], compact('description'));
        }
        foreach (['Companionship', 'Daily living support', 'Meal preparation', 'Mobility assistance', 'Family communication'] as $name) {
            Skill::firstOrCreate(compact('name'));
        }
    }
}
