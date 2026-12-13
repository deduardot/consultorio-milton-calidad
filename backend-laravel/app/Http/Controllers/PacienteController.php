<?php

namespace App\Http\Controllers;

use App\Models\Paciente;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class PacienteController extends Controller
{
    public function index(): JsonResponse
    {
        return response()->json(Paciente::latest()->get());
    }

    public function store(Request $request): JsonResponse
    {
        $datos = $request->validate([
            'nombre' => ['required', 'string', 'max:100'],
            'ci' => ['required', 'string', 'max:20', 'unique:pacientes,ci'],
            'telefono' => ['required', 'digits:8'],
        ], [
            'ci.unique' => 'La cédula de identidad ya está registrada.',
            'telefono.digits' => 'El teléfono debe contener exactamente 8 dígitos numéricos.',
        ]);

        $paciente = Paciente::create($datos);

        return response()->json($paciente, 201);
    }
}
