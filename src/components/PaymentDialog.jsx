import { useState } from 'react';
import apiClient from '../api/apiClient';
import { PRICE_CLP, errorMessage, formatMoney } from '../lib/requests';

const TEST_CARDS = [
  { number: '4242 4242 4242 4242', result: 'aprobada' },
  { number: '4000 0000 0000 0002', result: 'rechazada' }
];

const inputClass = 'w-full border border-ink/20 rounded px-3 py-2 bg-white focus:outline-none focus:ring-2 focus:ring-rust/40';

// Simulated checkout: the card data goes to ms-payments, which only keeps the last 4 digits.
export default function PaymentDialog({ request, email, onClose, onApproved }) {
  const [card, setCard] = useState({ number: '', holder: '', expiry: '', cvv: '' });
  const [paying, setPaying] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');

  const update = (field) => (event) => setCard({ ...card, [field]: event.target.value });

  const submit = async (event) => {
    event.preventDefault();
    setPaying(true);
    setError('');
    setResult(null);
    try {
      const response = await apiClient.post('/api/pagos', {
        solicitudId: request.id,
        numeroTarjeta: card.number,
        titular: card.holder,
        vencimiento: card.expiry,
        cvv: card.cvv,
        email
      });
      setResult({ status: response.data.estado, message: response.data.mensaje });
      if (response.data.estado === 'APROBADO') onApproved();
    } catch (e) {
      setError(errorMessage(e, `No se pudo procesar el pago (${e.response?.status ?? 'sin respuesta'}).`));
    } finally {
      setPaying(false);
    }
  };

  const approved = result?.status === 'APROBADO';

  return (
    <div className="fixed inset-0 z-20 bg-ink/50 flex items-center justify-center p-4" role="dialog" aria-modal="true">
      <div className="w-full max-w-md bg-paper rounded shadow-xl">
        <div className="border-b border-ink/10 px-6 py-4">
          <p className="text-xs uppercase tracking-wider text-ink/50">Pago simulado</p>
          <h3 className="font-display text-xl text-ink">{request.title}</h3>
          <p className="font-display text-3xl text-rust mt-1">{formatMoney(PRICE_CLP)}</p>
        </div>

        {approved ? (
          <div className="px-6 py-6">
            <p className="text-teal font-semibold">{result.message}</p>
            <button onClick={onClose} className="mt-6 w-full bg-teal text-white font-semibold py-2.5 rounded hover:opacity-90">
              Volver a mis solicitudes
            </button>
          </div>
        ) : (
          <form onSubmit={submit} className="px-6 py-5 space-y-3">
            <label className="block">
              <span className="text-sm text-ink/70">Número de tarjeta</span>
              <input id="card-number" className={inputClass} inputMode="numeric" autoComplete="off"
                placeholder="4242 4242 4242 4242" value={card.number} onChange={update('number')} required />
            </label>
            <label className="block">
              <span className="text-sm text-ink/70">Titular</span>
              <input id="card-holder" className={inputClass} placeholder="Como aparece en la tarjeta"
                value={card.holder} onChange={update('holder')} required />
            </label>
            <div className="grid grid-cols-2 gap-3">
              <label className="block">
                <span className="text-sm text-ink/70">Vencimiento</span>
                <input id="card-expiry" className={inputClass} placeholder="MM/AA" value={card.expiry}
                  onChange={update('expiry')} required />
              </label>
              <label className="block">
                <span className="text-sm text-ink/70">CVV</span>
                <input id="card-cvv" className={inputClass} inputMode="numeric" autoComplete="off" placeholder="123"
                  value={card.cvv} onChange={update('cvv')} required />
              </label>
            </div>

            <div className="text-xs text-ink/60 bg-white rounded p-3">
              Tarjetas de prueba:
              {TEST_CARDS.map((c) => (
                <span key={c.number} className="block font-mono">{c.number} → {c.result}</span>
              ))}
              Cualquier vencimiento futuro y CVV de 3 dígitos.
            </div>

            {result && <p className="text-rust text-sm">{result.message}</p>}
            {error && <p className="text-rust text-sm">{error}</p>}

            <div className="flex gap-2 pt-2">
              <button type="button" onClick={onClose}
                className="flex-1 border border-ink/30 text-ink font-semibold py-2.5 rounded hover:bg-ink/5">
                Cancelar
              </button>
              <button type="submit" disabled={paying}
                className="flex-1 bg-rust text-white font-semibold py-2.5 rounded hover:opacity-90 disabled:opacity-50">
                {paying ? 'Procesando...' : `Pagar ${formatMoney(PRICE_CLP)}`}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
