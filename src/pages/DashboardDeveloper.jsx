import { useCallback, useEffect, useState } from 'react';
import { useAuth } from 'react-oidc-context';
import apiClient from '../api/apiClient';
import { fullSignOut } from '../auth/cognitoLogout';
import DashboardLayout from '../components/DashboardLayout';
import StatusBadge from '../components/StatusBadge';
import { STATUS, errorMessage, formatDate, fromApiRequest } from '../lib/requests';

export default function DashboardDeveloper() {
  const auth = useAuth();
  const [available, setAvailable] = useState([]);
  const [assigned, setAssigned] = useState([]);
  const [busyId, setBusyId] = useState(null);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    try {
      const [open, mine] = await Promise.all([
        apiClient.get('/api/solicitudes/disponibles'),
        apiClient.get('/api/solicitudes/asignadas')
      ]);
      setAvailable(open.data.map(fromApiRequest));
      setAssigned(mine.data.map(fromApiRequest));
    } catch (e) {
      setError(errorMessage(e, `No se pudieron cargar las solicitudes (${e.response?.status ?? 'sin respuesta'}).`));
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const act = async (request, action, doneMessage) => {
    setBusyId(request.id);
    setError('');
    setNotice('');
    try {
      await apiClient.post(`/api/solicitudes/${request.id}/${action}`);
      setNotice(doneMessage);
      await load();
    } catch (e) {
      setError(errorMessage(e, 'No se pudo completar la acción.'));
      await load();
    } finally {
      setBusyId(null);
    }
  };

  return (
    <DashboardLayout
      roleLabel="Desarrollador"
      roleColor="teal"
      email={auth.user?.profile?.email}
      onLogout={() => { auth.removeUser(); fullSignOut(); }}
    >
      {notice && <p className="text-teal text-sm mb-4">{notice}</p>}
      {error && <p className="text-rust text-sm mb-4">{error}</p>}

      <section>
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-display text-2xl font-semibold text-ink">Solicitudes disponibles</h2>
          <button onClick={load} className="border border-teal text-teal font-semibold px-4 py-2 rounded hover:bg-teal/5">
            Actualizar
          </button>
        </div>
        {available.length === 0 ? (
          <p className="text-ink/60">Todavía no hay solicitudes publicadas.</p>
        ) : (
          <ul className="space-y-3">
            {available.map((request) => (
              <li key={request.id} className="border-l-4 border-teal bg-white rounded p-4">
                <p className="font-semibold text-ink">#{request.id} · {request.title}</p>
                {request.description && <p className="text-sm text-ink/70 mt-1">{request.description}</p>}
                <p className="text-xs text-ink/40 mt-1">{request.appType} · publicada {formatDate(request.createdAt)}</p>
                <button
                  onClick={() => act(request, 'aceptar', `Aceptaste "${request.title}". Ya aparece en tus trabajos.`)}
                  disabled={busyId === request.id}
                  className="mt-3 bg-teal text-white font-semibold px-4 py-2 rounded hover:opacity-90 disabled:opacity-50"
                >
                  {busyId === request.id ? 'Aceptando...' : 'Aceptar solicitud'}
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="mt-10">
        <h2 className="font-display text-2xl font-semibold text-ink mb-4">Mis trabajos</h2>
        {assigned.length === 0 ? (
          <p className="text-ink/60">Cuando aceptes una solicitud aparecerá aquí.</p>
        ) : (
          <ul className="space-y-3">
            {assigned.map((request) => (
              <li key={request.id} className="border-l-4 border-navy bg-white rounded p-4">
                <div className="flex items-start justify-between gap-3">
                  <p className="font-semibold text-ink min-w-0">#{request.id} · {request.title}</p>
                  <StatusBadge status={request.status} />
                </div>
                {request.status === STATUS.ACCEPTED && (
                  <button
                    onClick={() => act(request, 'entregar', `Entregaste "${request.title}". El solicitante ya puede pagarla.`)}
                    disabled={busyId === request.id}
                    className="mt-3 bg-navy text-white font-semibold px-4 py-2 rounded hover:opacity-90 disabled:opacity-50"
                  >
                    {busyId === request.id ? 'Entregando...' : 'Marcar como entregada'}
                  </button>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>
    </DashboardLayout>
  );
}
