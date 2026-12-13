<?php

namespace App\Http\Controllers;

use App\Models\Cita;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class CitaController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $citas = Cita::with('paciente')
            ->when($request->query('fecha'), function ($query, $fecha) {
                $query->whereDate('fecha', $fecha);
            })
            ->orderBy('fecha')
            ->orderBy('hora')
            ->get();

        return response()->json($citas);
    }

    public function store(Request $request): JsonResponse
    {
        $bloquesValidos = [
            '08:00', '08:30', '09:00', '09:30', '10:00', '10:30',
            '11:00', '11:30', '12:00', '12:30', '13:00', '13:30',
            '14:00', '14:30', '15:00', '15:30', '16:00', '16:30',
            '17:00', '17:30',
        ];

        $datos = $request->validate([
            'paciente_id' => ['required', 'exists:pacientes,id'],
            'fecha' => ['required', 'date', 'after_or_equal:today'],
            'hora' => ['required', 'in:'.implode(',', $bloquesValidos)],
            'motivo' => ['required', 'string', 'max:255'],
        ], [
            'fecha.after_or_equal' => 'No se permiten citas médicas en fechas anteriores al día actual.',
            'hora.in' => 'La hora debe estar dentro del horario de atención (08:00 a 18:00) en bloques de 30 minutos.',
        ]);

        // Corrección DEF-01: verificar que el bloque horario no esté ocupado por otra cita activa
        $existeCruce = Cita::whereDate('fecha', $datos['fecha'])
            ->where('hora', $datos['hora'])
            ->where('estado', '!=', 'cancelada')
            ->exists();

        if ($existeCruce) {
            return response()->json([
                'message' => 'El horario seleccionado ya se encuentra ocupado.',
                'errors' => [
                    'hora' => ['El horario seleccionado ya se encuentra ocupado.'],
                ],
            ], 422);
        }

        $cita = Cita::create($datos);
        $cita->load('paciente');

        return response()->json($cita, 201);
    }

    public function actualizarEstado(Request $request, Cita $cita): JsonResponse
    {
        $datos = $request->validate([
            'estado' => ['required', 'in:programada,atendida,cancelada'],
        ]);

        $cita->update(['estado' => $datos['estado']]);

        return response()->json($cita->load('paciente'));
    }
}
