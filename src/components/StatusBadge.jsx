const STYLES = {
  PUBLICADA: { label: 'Publicada', className: 'bg-gold/15 text-gold' },
  ACEPTADA: { label: 'En desarrollo', className: 'bg-navy/10 text-navy' },
  ENTREGADA: { label: 'Lista para pagar', className: 'bg-rust/15 text-rust' },
  PAGADA: { label: 'Pagada', className: 'bg-teal/15 text-teal' }
};

export default function StatusBadge({ status }) {
  const style = STYLES[status] ?? { label: status, className: 'bg-ink/10 text-ink/70' };
  return (
    <span className={`text-xs font-semibold px-2 py-0.5 rounded whitespace-nowrap ${style.className}`}>
      {style.label}
    </span>
  );
}
