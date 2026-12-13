<?php

namespace Tests\Feature;

use App\Models\Cita;
use App\Models\Paciente;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class CitaQualityTest extends TestCase
{
    use RefreshDatabase;

    // Prueba 1 (CP-07): Agendamiento exitoso de cita en bloque libre
    public function test_recepcionista_puede_agendar_cita_medica_valida(): void
    {
        // Preparar
        $user = User::factory()->create();
        Sanctum::actingAs($user);
        $paciente = Paciente::create([
            'nombre' => 'Carlos Mendoza',
            'ci' => '8945120',
            'telefono' => '75012345',
        ]);
        $fechaFutura = now()->addDays(2)->toDateString();

        // Actuar
        $respuesta = $this->postJson('/api/citas', [
            'paciente_id' => $paciente->id,
            'fecha' => $fechaFutura,
            'hora' => '09:00',
            'motivo' => 'Control de presión arterial',
        ]);

        // Comprobar
        $respuesta->assertStatus(201);
        $this->assertDatabaseHas('citas', [
            'paciente_id' => $paciente->id,
            'fecha' => $fechaFutura,
            'hora' => '09:00',
            'estado' => 'programada',
        ]);
    }

    // Prueba 2 (CP-08): Bloqueo de cita por cruce exacto de horario
    public function test_sistema_impide_cruce_de_horario_en_el_consultorio(): void
    {
        // Preparar
        $user = User::factory()->create();
        Sanctum::actingAs($user);
        $paciente1 = Paciente::create(['nombre' => 'Ana Rojas', 'ci' => '7412589', 'telefono' => '76398712']);
        $paciente2 = Paciente::create(['nombre' => 'Luis Vaca', 'ci' => '6543210', 'telefono' => '70012345']);
        $fecha = now()->addDays(3)->toDateString();

        Cita::create([
            'paciente_id' => $paciente1->id,
            'fecha' => $fecha,
            'hora' => '10:00',
            'motivo' => 'Consulta general',
            'estado' => 'programada',
        ]);

        // Actuar: intentar agendar otro paciente en la misma fecha y hora
        $respuesta = $this->postJson('/api/citas', [
            'paciente_id' => $paciente2->id,
            'fecha' => $fecha,
            'hora' => '10:00',
            'motivo' => 'Dolor de garganta',
        ]);

        // Comprobar
        $respuesta->assertStatus(422);
    }

    // Prueba 3 (CP-09): Rechazo de cita en fecha anterior a hoy
    public function test_sistema_rechaza_cita_en_fecha_anterior_a_hoy(): void
    {
        // Preparar
        $user = User::factory()->create();
        Sanctum::actingAs($user);
        $paciente = Paciente::create(['nombre' => 'Marta Suárez', 'ci' => '5511223', 'telefono' => '76054321']);
        $fechaPasada = now()->subDays(2)->toDateString();

        // Actuar
        $respuesta = $this->postJson('/api/citas', [
            'paciente_id' => $paciente->id,
            'fecha' => $fechaPasada,
            'hora' => '11:00',
            'motivo' => 'Revisión médica',
        ]);

        // Comprobar
        $respuesta->assertStatus(422);
    }

    // Prueba 4 (CP-04): Rechazo de paciente con teléfono inválido
    public function test_sistema_rechaza_telefono_de_paciente_con_formato_invalido(): void
    {
        // Preparar
        $user = User::factory()->create();
        Sanctum::actingAs($user);

        // Actuar: enviar teléfono con letras y menos de 8 dígitos
        $respuesta = $this->postJson('/api/pacientes', [
            'nombre' => 'Pedro Justiniano',
            'ci' => '9988776',
            'telefono' => '750abc',
        ]);

        // Comprobar
        $respuesta->assertStatus(422);
    }

    // Prueba 5 (CP-12): Seguridad - bloqueo de petición sin autenticación
    public function test_usuario_no_autenticado_no_puede_agendar_citas(): void
    {
        // Preparar: sin Sanctum::actingAs()
        $paciente = Paciente::create(['nombre' => 'Laura Méndez', 'ci' => '4433221', 'telefono' => '71234567']);

        // Actuar
        $respuesta = $this->postJson('/api/citas', [
            'paciente_id' => $paciente->id,
            'fecha' => now()->addDay()->toDateString(),
            'hora' => '15:00',
            'motivo' => 'Control general',
        ]);

        // Comprobar
        $respuesta->assertStatus(401);
    }

    // Prueba 6 (CP-11): Cancelar cita libera el bloque horario
    public function test_cancelar_cita_libera_el_bloque_horario_para_otro_paciente(): void
    {
        // Preparar
        $user = User::factory()->create();
        Sanctum::actingAs($user);
        $paciente1 = Paciente::create(['nombre' => 'Jorge Paz', 'ci' => '3322110', 'telefono' => '78945612']);
        $paciente2 = Paciente::create(['nombre' => 'Sofía Roca', 'ci' => '2211009', 'telefono' => '74185296']);
        $fecha = now()->addDays(4)->toDateString();

        $cita = Cita::create([
            'paciente_id' => $paciente1->id,
            'fecha' => $fecha,
            'hora' => '16:00',
            'motivo' => 'Consulta inicial',
            'estado' => 'programada',
        ]);

        // Actuar: cancelar la primera cita y agendar una nueva en el mismo horario
        $this->patchJson("/api/citas/{$cita->id}/estado", ['estado' => 'cancelada'])
            ->assertStatus(200);

        $respuestaNueva = $this->postJson('/api/citas', [
            'paciente_id' => $paciente2->id,
            'fecha' => $fecha,
            'hora' => '16:00',
            'motivo' => 'Nuevo turno en bloque liberado',
        ]);

        // Comprobar
        $respuestaNueva->assertStatus(201);
    }
}
