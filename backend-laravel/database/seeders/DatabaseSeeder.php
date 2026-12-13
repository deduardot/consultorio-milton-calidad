<?php

namespace Database\Seeders;

use App\Models\Cita;
use App\Models\Paciente;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        User::create([
            'name' => 'Recepción Consultorio',
            'email' => 'recepcion@saludbarrial.bo',
            'password' => Hash::make('Clave2026*'),
        ]);

        $p1 = Paciente::create([
            'nombre' => 'Carlos Mendoza',
            'ci' => '8945120',
            'telefono' => '75012345',
        ]);

        $p2 = Paciente::create([
            'nombre' => 'Andrea Rojas',
            'ci' => '7612398',
            'telefono' => '76398712',
        ]);

        Cita::create([
            'paciente_id' => $p1->id,
            'fecha' => now()->addDay()->toDateString(),
            'hora' => '09:00',
            'motivo' => 'Control de presión arterial',
            'estado' => 'programada',
        ]);

        Cita::create([
            'paciente_id' => $p2->id,
            'fecha' => now()->addDay()->toDateString(),
            'hora' => '10:30',
            'motivo' => 'Consulta médica general',
            'estado' => 'programada',
        ]);
    }
}
