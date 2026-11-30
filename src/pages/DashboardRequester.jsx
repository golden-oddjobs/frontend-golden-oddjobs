import { useCallback, useEffect, useState } from 'react';
import { useAuth } from 'react-oidc-context';
import apiClient from '../api/apiClient';
import { fullSignOut } from '../auth/cognitoLogout';
import DashboardLayout from '../components/DashboardLayout';
import PaymentDialog from '../components/PaymentDialog';
import StatusBadge from '../components/StatusBadge';
import useFollowUps from '../hooks/useFollowUps';
import {
  STATUS, errorMessage, formatDate, formatMoney, fromApiPurchase, fromApiRequest
} from '../lib/requests';

const APP_TYPES = [
  { value: 'WEB', label: 'Web' },
  { value: 'MOVIL', label: 'Móvil' },
  { value: 'ESCRITORIO', label: 'Escritorio' }
];

const inputClass = 'w-full border border-ink/20 rounded px-3 py-2 bg-white focus:outline-none focus:ring-2 focus:ring-rust/40';

async function downloadApp(request) {
  const response = await apiClient.get(`/api/solicitudes/${request.id}/descarga`, { responseType: 'blob' });
  const url = URL.createObjectURL(response.data);
  const link = document.createElement('a');
  link.href = url;
  link.download = `golden-oddjobs-solicitud-${request.id}.zip`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export default function DashboardRequester() {
  const auth = useAuth();
  const email = auth.user?.profile?.email;

  const [form, setForm] = useState({ title: '', description: '', appType: 'WEB' });
  const [creating, setCreating] = useState(false);
  const [requests, setRequests] = useState([]);
  const [purchases, setPurchases] = useState([]);
  const [paying, setPaying] = useState(null);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    try {
      const [mine, bought] = await Promise.all([
        apiClient.get('/api/solicitudes/mias'),
        apiClient.get('/api/pagos/mis-compras')
      ]);
      setRequests(mine.data.map(fromApiRequest));
      setPurchases(bought.data.map(fromApiPurchase));
    } catch (e) {
      setError(errorMessage(e, `No se pudieron cargar tus solicitudes (${e.response?.status ?? 'sin respuesta'}).`));
    }
  }, []);

  const followUp = useFollowUps(load);

  useEffect(() => { load(); }, [load]);

  const create = async (event) => {
    event.preventDefault();
    setCreating(true);
    setError('');
    setNotice('');
    try {
      await apiClient.post('/api/solicitudes', {
        titulo: form.title, descripcion: form.description, tipoApp: form.appType
      });
      setForm({ title: '', description: '', appType: 'WEB' });
      setNotice('Solicitud publicada. Los desarrolladores ya pueden verla.');
      await load();
    } catch (e) {
      setError(errorMessage(e, 'No se pudo publicar la solicitud.'));
    } finally {
      setCreating(false);
    }
  };

  const download = async (request) => {
    setError('');
    try {
      await downloadApp(request);
    } catch (e) {
      setError(e.response?.status === 402
        ? 'Debes pagar la solicitud para descargar la app.'
        : `No se pudo descargar la app (${e.response?.status ?? 'sin respuesta'}).`);
    }
  };

  const titleOf = (requestId) => requests.find((r) => r.id === requestId)?.title ?? `Solicitud #${requestId}`;

  return (
    <DashboardLayout
      roleLabel="Solicitante"
      roleColor="rust"
      email={email}
      onLogout={() => { auth.removeUser(); fullSignOut(); }}
    >
      <section className="border-l-4 border-rust bg-white rounded p-6">
        <h2 className="font-display text-2xl font-semibold text-ink mb-1">Publica lo que necesitas</h2>
        <p className="text-ink/60 mb-5">Un desarrollador la acepta, te entrega la app y tú la pagas para descargarla.</p>
        <form onSubmit={create} className="space-y-3">
          <input id="request-title" className={inputClass} placeholder="Título, por ejemplo: App de reservas para mi barbería"
            value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required maxLength={120} />
          <textarea id="request-description" className={inputClass} rows={3} placeholder="¿Qué debería hacer la app?"
            value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} maxLength={2000} />
          <div className="flex flex-wrap gap-3 items-center">
            <select id="request-type" className="border border-ink/20 rounded px-3 py-2 bg-white"
              value={form.appType} onChange={(e) => setForm({ ...form, appType: e.target.value })}>
              {APP_TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
            </select>
            <button type="submit" disabled={creating}
              className="bg-rust text-white font-semibold px-5 py-2.5 rounded hover:opacity-90 transition disabled:opacity-50">
              {creating ? 'Publicando...' : 'Crear solicitud'}
            </button>
          </div>
        </form>
      </section>

      {notice && <p className="text-teal text-sm mt-4">{notice}</p>}
      {error && <p className="text-rust text-sm mt-4">{error}</p>}

      <section className="mt-10">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-display text-2xl font-semibold text-ink">Mis solicitudes</h2>
          <button onClick={load} className="border border-rust text-rust font-semibold px-4 py-2 rounded hover:bg-rust/5">
            Actualizar
          </button>
        </div>
        {requests.length === 0 ? (
          <p className="text-ink/60">Todavía no has publicado solicitudes.</p>
        ) : (
          <ul className="space-y-3">
            {requests.map((request) => (
              <li key={request.id} className="border-l-4 border-rust bg-white rounded p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-semibold text-ink">#{request.id} · {request.title}</p>
                    {request.description && <p className="text-sm text-ink/70 mt-1">{request.description}</p>}
                    <p className="text-xs text-ink/40 mt-1">Publicada {formatDate(request.createdAt)}</p>
                  </div>
                  <StatusBadge status={request.status} />
                </div>
                {request.status === STATUS.DELIVERED && (
                  <button onClick={() => setPaying(request)}
                    className="mt-3 bg-rust text-white font-semibold px-4 py-2 rounded hover:opacity-90">
                    Pagar y desbloquear
                  </button>
                )}
                {request.status === STATUS.PAID && (
                  <button onClick={() => download(request)}
                    className="mt-3 bg-teal text-white font-semibold px-4 py-2 rounded hover:opacity-90">
                    Descargar app
                  </button>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="mt-10">
        <h2 className="font-display text-2xl font-semibold text-ink mb-4">Mis compras</h2>
        {purchases.length === 0 ? (
          <p className="text-ink/60">Aún no tienes compras.</p>
        ) : (
          <div className="overflow-x-auto bg-white rounded">
            <table className="w-full text-sm">
              <thead className="text-left text-ink/50 border-b border-ink/10">
                <tr>
                  <th className="px-4 py-2 font-semibold">Solicitud</th>
                  <th className="px-4 py-2 font-semibold">Monto</th>
                  <th className="px-4 py-2 font-semibold">Tarjeta</th>
                  <th className="px-4 py-2 font-semibold">Fecha</th>
                </tr>
              </thead>
              <tbody>
                {purchases.map((p) => (
                  <tr key={p.paymentId} className="border-b border-ink/5 last:border-0">
                    <td className="px-4 py-2 text-ink">{titleOf(p.requestId)}</td>
                    <td className="px-4 py-2 tabular-nums">{formatMoney(p.amount, p.currency)}</td>
                    <td className="px-4 py-2 font-mono">•••• {p.cardLast4}</td>
                    <td className="px-4 py-2 text-ink/60">{formatDate(p.paidAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {paying && (
        <PaymentDialog
          request={paying}
          email={email}
          onClose={() => { setPaying(null); load(); }}
          onApproved={followUp}
        />
      )}
    </DashboardLayout>
  );
}
