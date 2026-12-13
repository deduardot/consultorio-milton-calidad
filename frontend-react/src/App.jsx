import { useEffect, useState } from 'react';
import { esFechaValidaParaCita, esTelefonoValido } from './utils/validacionesCita';

const API_URL = 'http://127.0.0.1:8000/api';

const BLOQUES = [
  '08:00', '08:30', '09:00', '09:30', '10:00', '10:30',
  '11:00', '11:30', '12:00', '12:30', '13:00', '13:30',
  '14:00', '14:30', '15:00', '15:30', '16:00', '16:30',
  '17:00', '17:30',
];

export default function App() {
  const [token, setToken] = useState(localStorage.getItem('sb_token') || '');
  const [vista, setVista] = useState('citas');
  const [mensaje, setMensaje] = useState(null);
  const [error, setError] = useState(null);
  const hoyISO = new Date().toLocaleDateString('en-CA');

  // Login
  const [email, setEmail] = useState('recepcion@saludbarrial.bo');
  const [password, setPassword] = useState('Clave2026*');

  // Datos
  const [pacientes, setPacientes] = useState([]);
  const [citas, setCitas] = useState([]);
  const [fechaFiltro, setFechaFiltro] = useState('');

  // Formulario Paciente
  const [nombrePac, setNombrePac] = useState('');
  const [ciPac, setCiPac] = useState('');
  const [telPac, setTelPac] = useState('');

  // Formulario Cita (DEF-02: selector de fecha sin atributo min)
  const [pacienteId, setPacienteId] = useState('');
  const [fechaCita, setFechaCita] = useState('');
  const [horaCita, setHoraCita] = useState('09:00');
  const [motivoCita, setMotivoCita] = useState('');

  const limpiarAlertas = () => {
    setMensaje(null);
    setError(null);
  };

  const iniciarSesion = async (e) => {
    e.preventDefault();
    limpiarAlertas();
    try {
      const res = await fetch(`${API_URL}/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.message || 'Error al iniciar sesión');
        return;
      }
      localStorage.setItem('sb_token', data.token);
      setToken(data.token);
    } catch {
      setError('No se pudo conectar con el servidor Laravel.');
    }
  };

  const cerrarSesion = () => {
    localStorage.removeItem('sb_token');
    setToken('');
  };

  const [recargar, setRecargar] = useState(0);

  const refrescarDatos = () => setRecargar((prev) => prev + 1);

  useEffect(() => {
    if (!token) return;
    let activo = true;

    const obtenerDatos = async () => {
      const headers = { Authorization: `Bearer ${token}`, Accept: 'application/json' };
      const query = fechaFiltro ? `?fecha=${fechaFiltro}` : '';

      const [resPac, resCit] = await Promise.all([
        fetch(`${API_URL}/pacientes`, { headers }),
        fetch(`${API_URL}/citas${query}`, { headers }),
      ]);

      if (!activo) return;

      if (resPac.ok) {
        const listaPac = await resPac.json();
        setPacientes(listaPac);
        setPacienteId((prev) => prev || (listaPac.length > 0 ? String(listaPac[0].id) : ''));
      }
      if (resCit.ok) {
        setCitas(await resCit.json());
      }
    };

    obtenerDatos();
    return () => {
      activo = false;
    };
  }, [token, fechaFiltro, recargar]);
  const crearPaciente = async (e) => {
    e.preventDefault();
    limpiarAlertas();
    const res = await fetch(`${API_URL}/pacientes`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ nombre: nombrePac, ci: ciPac, telefono: telPac }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.message || 'Error al registrar paciente');
      return;
    }
    setNombrePac('');
    setCiPac('');
    setTelPac('');
    setMensaje('Paciente registrado correctamente.');
    refrescarDatos();
  };

  const agendarCita = async (e) => {
    e.preventDefault();
    limpiarAlertas();
    if (!esTelefonoValido(telPac)) {
    setError('El teléfono debe contener exactamente 8 dígitos numéricos.');
    return;
    }
    if (!esFechaValidaParaCita(fechaCita, hoyISO)) {
      setError('No se permiten citas médicas en fechas anteriores al día actual.');
      return;
    }
    const res = await fetch(`${API_URL}/citas`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        paciente_id: pacienteId,
        fecha: fechaCita,
        hora: horaCita,
        motivo: motivoCita,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.message || 'No se pudo agendar la cita');
      return;
    }
    setMotivoCita('');
    setMensaje('Cita médica agendada correctamente.');
    refrescarDatos();
  };

  const cambiarEstado = async (id, estado) => {
    limpiarAlertas();
    const res = await fetch(`${API_URL}/citas/${id}/estado`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ estado }),
    });
    if (res.ok) {
      setMensaje(`Cita actualizada a estado: ${estado}.`);
      refrescarDatos();
    }
  };

  if (!token) {
    return (
      <div className="min-h-screen bg-slate-100 flex items-center justify-center p-4">
        <div className="bg-white border border-slate-200 rounded-xl p-8 w-full max-w-md shadow-sm">
          <h1 className="text-xl font-bold text-slate-900">Consultorio Milton Citas</h1>
          <p className="text-sm text-slate-500 mt-1 mb-6">Consultorio Médico General · Acceso al Sistema</p>

          {error && (
            <div className="mb-4 rounded-lg bg-red-50 border border-red-200 p-3 text-xs text-red-700">
              {error}
            </div>
          )}

          <form onSubmit={iniciarSesion} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Correo electrónico</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full h-10 rounded-lg border border-slate-300 px-3 text-sm"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Contraseña</label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full h-10 rounded-lg border border-slate-300 px-3 text-sm"
                required
              />
            </div>
            <button
              type="submit"
              className="w-full h-10 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold"
            >
              Ingresar
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="bg-white border-b border-slate-200">
        <div className="max-w-5xl mx-auto px-4 h-16 flex items-center justify-between">
          <span className="font-bold text-lg text-blue-700">Consultorio Milton Citas</span>
          <div className="flex items-center gap-4 text-sm font-medium">
            <button
              type="button"
              onClick={() => { limpiarAlertas(); setVista('citas'); }}
              className={vista === 'citas' ? 'text-blue-600 font-semibold' : 'text-slate-600'}
            >
              Agenda de Citas
            </button>
            <button
              type="button"
              onClick={() => { limpiarAlertas(); setVista('pacientes'); }}
              className={vista === 'pacientes' ? 'text-blue-600 font-semibold' : 'text-slate-600'}
            >
              Pacientes
            </button>
            <button
              type="button"
              onClick={cerrarSesion}
              className="text-xs px-3 py-1.5 rounded-lg border border-slate-300 hover:bg-slate-100"
            >
              Salir
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 py-8">
        {mensaje && (
          <div className="mb-6 rounded-lg bg-emerald-50 border border-emerald-200 p-3 text-sm text-emerald-800">
            {mensaje}
          </div>
        )}
        {error && (
          <div className="mb-6 rounded-lg bg-red-50 border border-red-200 p-3 text-sm text-red-700">
            {error}
          </div>
        )}

        {vista === 'citas' ? (
          <div className="space-y-6">
            <section className="bg-white border border-slate-200 rounded-xl p-6">
              <h2 className="text-base font-bold mb-4">Agendar Nueva Cita Médica</h2>
              <form onSubmit={agendarCita} className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Paciente</label>
                  <select
                    value={pacienteId}
                    onChange={(e) => setPacienteId(e.target.value)}
                    className="w-full h-10 rounded-lg border border-slate-300 px-2 text-sm bg-white"
                  >
                    {pacientes.map((p) => (
                      <option key={p.id} value={p.id}>{p.nombre} ({p.ci})</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Fecha</label>
                  <input
                    type="date"
                    value={fechaCita}
                    min={hoyISO}
                    onChange={(e) => setFechaCita(e.target.value)}
                    className="w-full h-10 rounded-lg border border-slate-300 px-3 text-sm"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Bloque Horario</label>
                  <select
                    value={horaCita}
                    onChange={(e) => setHoraCita(e.target.value)}
                    className="w-full h-10 rounded-lg border border-slate-300 px-2 text-sm bg-white"
                  >
                    {BLOQUES.map((b) => (
                      <option key={b} value={b}>{b}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Motivo de consulta</label>
                  <input
                    type="text"
                    value={motivoCita}
                    onChange={(e) => setMotivoCita(e.target.value)}
                    placeholder="Ej. Control general"
                    className="w-full h-10 rounded-lg border border-slate-300 px-3 text-sm"
                    required
                  />
                </div>
                <div className="md:col-span-4 flex justify-end">
                  <button
                    type="submit"
                    className="h-10 px-5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold"
                  >
                    Confirmar Cita
                  </button>
                </div>
              </form>
            </section>

            <section className="bg-white border border-slate-200 rounded-xl p-6">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4">
                <h2 className="text-base font-bold">Agenda Programada</h2>
                <div className="flex items-center gap-2">
                  <input
                    type="date"
                    value={fechaFiltro}
                    onChange={(e) => setFechaFiltro(e.target.value)}
                    className="h-9 rounded-lg border border-slate-300 px-3 text-xs"
                  />
                  {fechaFiltro && (
                    <button
                      type="button"
                      onClick={() => setFechaFiltro('')}
                      className="text-xs text-blue-600 hover:underline"
                    >
                      Ver todas
                    </button>
                  )}
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-slate-200 text-xs uppercase text-slate-500">
                    <tr>
                      <th className="py-2.5 px-3">Fecha</th>
                      <th className="py-2.5 px-3">Hora</th>
                      <th className="py-2.5 px-3">Paciente</th>
                      <th className="py-2.5 px-3">Motivo</th>
                      <th className="py-2.5 px-3">Estado</th>
                      <th className="py-2.5 px-3 text-right">Acciones</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {citas.map((c) => (
                      <tr key={c.id}>
                        <td className="py-3 px-3">{c.fecha}</td>
                        <td className="py-3 px-3 font-semibold">{c.hora}</td>
                        <td className="py-3 px-3">{c.paciente?.nombre}</td>
                        <td className="py-3 px-3 text-slate-600">{c.motivo}</td>
                        <td className="py-3 px-3">
                          <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-slate-100">
                            {c.estado}
                          </span>
                        </td>
                        <td className="py-3 px-3 text-right space-x-2">
                          {c.estado === 'programada' && (
                            <>
                              <button
                                type="button"
                                onClick={() => cambiarEstado(c.id, 'atendida')}
                                className="text-xs font-semibold text-emerald-700 hover:underline"
                              >
                                Atender
                              </button>
                              <button
                                type="button"
                                onClick={() => cambiarEstado(c.id, 'cancelada')}
                                className="text-xs font-semibold text-red-600 hover:underline"
                              >
                                Cancelar
                              </button>
                            </>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          </div>
        ) : (
          <div className="space-y-6">
            <section className="bg-white border border-slate-200 rounded-xl p-6">
              <h2 className="text-base font-bold mb-4">Registrar Nuevo Paciente</h2>
              <form onSubmit={crearPaciente} className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <input
                  type="text"
                  placeholder="Nombre completo"
                  value={nombrePac}
                  onChange={(e) => setNombrePac(e.target.value)}
                  className="h-10 rounded-lg border border-slate-300 px-3 text-sm"
                  required
                />
                <input
                  type="text"
                  placeholder="Cédula de Identidad"
                  value={ciPac}
                  onChange={(e) => setCiPac(e.target.value)}
                  className="h-10 rounded-lg border border-slate-300 px-3 text-sm"
                  required
                />
                <input
                  type="text"
                  placeholder="Teléfono (8 dígitos)" maxLength={8}
                  value={telPac}
                  onChange={(e) => setTelPac(e.target.value)}
                  className="h-10 rounded-lg border border-slate-300 px-3 text-sm"
                  required
                />
                <div className="md:col-span-3 flex justify-end">
                  <button
                    type="submit"
                    className="h-10 px-5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold"
                  >
                    Guardar Paciente
                  </button>
                </div>
              </form>
            </section>

            <section className="bg-white border border-slate-200 rounded-xl p-6">
              <h2 className="text-base font-bold mb-4">Pacientes Registrados</h2>
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-200 text-xs uppercase text-slate-500">
                  <tr>
                    <th className="py-2 px-3">Nombre</th>
                    <th className="py-2 px-3">CI</th>
                    <th className="py-2 px-3">Teléfono</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {pacientes.map((p) => (
                    <tr key={p.id}>
                      <td className="py-2.5 px-3 font-medium">{p.nombre}</td>
                      <td className="py-2.5 px-3">{p.ci}</td>
                      <td className="py-2.5 px-3">{p.telefono}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>
          </div>
        )}
      </main>
    </div>
  );
}