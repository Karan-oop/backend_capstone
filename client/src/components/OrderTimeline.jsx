import { Check, Package, PackageCheck, Truck, X, ClipboardCheck } from 'lucide-react';
import { formatDateTime } from '../utils/format';

const STEPS = [
  ['Placed', Package],
  ['Confirmed', ClipboardCheck],
  ['Shipped', Truck],
  ['Delivered', PackageCheck],
];

/** Visual tracker (Placed → Confirmed → Shipped → Delivered) plus the full history log. */
export default function OrderTimeline({ order }) {
  const cancelled = order.orderStatus === 'Cancelled';
  const current = STEPS.findIndex(([s]) => s === order.orderStatus);
  // First time the order entered each status (later entries with the same status are payment notes).
  const at = (s) => order.statusHistory.find((h) => h.status === s)?.at;

  return (
    <div>
      {cancelled ? (
        <div className="flex items-center gap-3 rounded-2xl bg-zinc-100 p-4">
          <span className="grid size-10 place-items-center rounded-full bg-zinc-700 text-white"><X className="size-5" /></span>
          <div>
            <p className="font-semibold">Order cancelled</p>
            <p className="text-sm text-muted">{formatDateTime(at('Cancelled'))}{order.paymentStatus === 'Refunded' && ' · Payment refunded'}</p>
          </div>
        </div>
      ) : (
        <ol className="grid grid-cols-4">
          {STEPS.map(([label, Icon], i) => {
            const done = i <= current;
            return (
              <li key={label} className="relative flex flex-col items-center text-center">
                {i > 0 && <span className={`absolute right-1/2 top-5 h-0.5 w-full ${i <= current ? 'bg-ink' : 'bg-line'}`} aria-hidden />}
                <span className={`relative z-10 grid size-10 place-items-center rounded-full border-2 ${done ? 'border-ink bg-ink text-cream' : 'border-line bg-white text-muted'}`}>
                  {done && i < current ? <Check className="size-4" /> : <Icon className="size-4" />}
                </span>
                <span className={`mt-2 text-xs font-semibold sm:text-sm ${done ? '' : 'text-muted'}`}>{label}</span>
                <span className="text-[11px] text-muted">{done ? formatDateTime(at(label)) : ''}</span>
              </li>
            );
          })}
        </ol>
      )}

      <details className="mt-6 text-sm">
        <summary className="cursor-pointer font-medium text-muted hover:text-ink">Activity log ({order.statusHistory.length})</summary>
        <ul className="mt-3 space-y-2 border-l-2 border-line pl-4">
          {[...order.statusHistory].reverse().map((h, i) => (
            <li key={i}>
              <span className="font-semibold">{h.status}</span>
              {h.note && <span className="text-muted"> — {h.note}</span>}
              <span className="block text-xs text-muted">{formatDateTime(h.at)}</span>
            </li>
          ))}
        </ul>
      </details>
    </div>
  );
}
