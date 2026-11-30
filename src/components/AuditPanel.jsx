import { useCallback, useEffect, useState } from 'react';
import apiClient from '../api/apiClient';
import { errorMessage, formatDate } from '../lib/requests';

// Operation log: Kafka -> c_logs -> Lambda -> DynamoDB, read through GET /api/audit (Lambda).
const EVENT_TYPES = {
  REQUEST_CREATED: 'Solicitud creada',
  REQUEST_ACCEPTED: 'Solicitud aceptada',
  REQUEST_DELIVERED: 'App entregada',
  REQUEST_DOWNLOADED: 'App descargada',
  PAYMENT_APPROVED: 'Pago aprobado',
  PAYMENT_REJECTED: 'Pago rechazado',
  REPORT_REQUESTED: 'Informe solicitado',
  USER_REGISTERED: 'Usuario registrado'
};

const TYPE_STYLES = {
  PAYMENT_APPROVED: 'text-teal',
  PAYMENT_REJECTED: 'text-rust'
};

// The log is partitioned by UTC day (occurredAt is stored in UTC).
const todayUtc = () => new Date().toISOString().slice(0, 10);

const fromApi = (item) => ({
  eventId: item.eventId,
  type: item.type,
  occurredAt: item.occurredAt,
  actor: item.actor,
  role: item.actorRole,
  entity: item.entityType && item.entityId ? `${item.entityType} #${item.entityId}` : ''
});

export default function AuditPanel() {
  const [filters, setFilters] = useState({ day: todayUtc(), actor: '', type: '' });
  const [items, setItems] = useState([]);
  const [cursor, setCursor] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const fetchPage = useCallback(async (activeFilters, pageCursor) => {
    setLoading(true);
    setError('');
    try {
      const params = { day: activeFilters.day, limit: 25 };
      if (activeFilters.actor.trim()) params.actor = activeFilters.actor.trim();
      if (activeFilters.type) params.type = activeFilters.type;
      if (pageCursor) params.cursor = pageCursor;
      const response = await apiClient.get('/api/audit', { params });
      const page = response.data.items.map(fromApi);
      setItems((previous) => (pageCursor ? [...previous, ...page] : page));
      setCursor(response.data.nextCursor);
    } catch (e) {
      setError(errorMessage(e, `No se pudo leer la auditoría (${e.response?.status ?? 'sin respuesta'}).`));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchPage(filters, null); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const search = (event) => {
    event.preventDefault();
    fetchPage(filters, null);
  };

  return (
    <section className="mt-10">
      <h2 className="font-display text-2xl font-semibold text-ink mb-1">Auditoría</h2>
      <p className="text-ink/60 text-sm mb-4">Cada operación del sistema, registrada vía Kafka en DynamoDB.</p>

      <form onSubmit={search} className="flex flex-wrap gap-3 items-end bg-white rounded p-4 mb-4">
        <label className="flex flex-col text-sm text-ink/70">
          Día (UTC)
          <input id="audit-day" type="date" className="border border-ink/20 rounded px-3 py-2" value={filters.day}
            onChange={(e) => setFilters({ ...filters, day: e.target.value })} required />
        </label>
        <label className="flex flex-col text-sm text-ink/70 flex-1 min-w-[12rem]">
          Usuario
          <input id="audit-actor" className="border border-ink/20 rounded px-3 py-2" placeholder="correo@ejemplo.com"
            value={filters.actor} onChange={(e) => setFilters({ ...filters, actor: e.target.value })} />
        </label>
        <label className="flex flex-col text-sm text-ink/70">
          Operación
          <select id="audit-type" className="border border-ink/20 rounded px-3 py-2 bg-white" value={filters.type}
            onChange={(e) => setFilters({ ...filters, type: e.target.value })}>
            <option value="">Todas</option>
            {Object.entries(EVENT_TYPES).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
        </label>
        <button type="submit" disabled={loading}
          className="bg-navy text-white font-semibold px-5 py-2.5 rounded hover:opacity-90 disabled:opacity-50">
          Buscar
        </button>
      </form>

      {error && <p className="text-rust text-sm mb-3">{error}</p>}

      {items.length === 0 && !loading ? (
        <p className="text-ink/60">No hay operaciones para esos filtros.</p>
      ) : (
        <div className="overflow-x-auto bg-white rounded">
          <table className="w-full text-sm">
            <thead className="text-left text-ink/50 border-b border-ink/10">
              <tr>
                <th className="px-4 py-2 font-semibold">Fecha</th>
                <th className="px-4 py-2 font-semibold">Operación</th>
                <th className="px-4 py-2 font-semibold">Usuario</th>
                <th className="px-4 py-2 font-semibold">Entidad</th>
              </tr>
            </thead>
            <tbody>
              {items.map((item) => (
                <tr key={item.eventId} className="border-b border-ink/5 last:border-0">
                  <td className="px-4 py-2 text-ink/60 whitespace-nowrap tabular-nums">{formatDate(item.occurredAt)}</td>
                  <td className={`px-4 py-2 font-semibold ${TYPE_STYLES[item.type] ?? 'text-ink'}`}>
                    {EVENT_TYPES[item.type] ?? item.type}
                  </td>
                  <td className="px-4 py-2 text-ink">
                    {item.actor}
                    {item.role && <span className="text-ink/40"> · {item.role}</span>}
                  </td>
                  <td className="px-4 py-2 text-ink/60">{item.entity}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {cursor && (
        <button onClick={() => fetchPage(filters, cursor)} disabled={loading}
          className="mt-3 border border-navy text-navy font-semibold px-4 py-2 rounded hover:bg-navy/5 disabled:opacity-50">
          {loading ? 'Cargando...' : 'Cargar más'}
        </button>
      )}
    </section>
  );
}
