// The API keeps Spanish field names; they are mapped to English once, here.
export const fromApiRequest = (r) => ({
  id: r.id,
  title: r.titulo,
  description: r.descripcion,
  appType: r.tipoApp,
  status: r.estado,
  createdAt: r.creadaEn,
  acceptedAt: r.aceptadaEn,
  deliveredAt: r.entregadaEn,
  paidAt: r.pagadaEn
});

export const fromApiPurchase = (p) => ({
  paymentId: p.pagoId,
  requestId: p.solicitudId,
  amount: p.monto,
  currency: p.moneda,
  cardLast4: p.ultimos4,
  paidAt: p.pagadoEn
});

export const STATUS = {
  PUBLISHED: 'PUBLICADA',
  ACCEPTED: 'ACEPTADA',
  DELIVERED: 'ENTREGADA',
  PAID: 'PAGADA'
};

// Shown before paying; the backend (ms-payments) is the one that sets the real amount.
export const PRICE_CLP = 50000;

export function formatMoney(amount, currency = 'CLP') {
  return new Intl.NumberFormat('es-CL', { style: 'currency', currency }).format(amount);
}

export function formatDate(iso) {
  if (!iso) return '';
  return new Date(iso).toLocaleString('es-CL', { dateStyle: 'short', timeStyle: 'short' });
}

// Spring returns { message } when server.error.include-message=always.
export function errorMessage(error, fallback) {
  const data = error?.response?.data;
  if (data && typeof data === 'object' && !(data instanceof Blob)) {
    return data.message || data.error || fallback;
  }
  return fallback;
}
