import { useState } from 'react';
import toast from 'react-hot-toast';
import { MapPin, Pencil, Plus, Trash2 } from 'lucide-react';
import api, { errMsg } from '../../services/api';
import { useApi } from '../../hooks/useApi';
import AddressForm from '../../components/AddressForm';
import { ConfirmDialog, EmptyState, ErrorState, PageLoader } from '../../components/ui';

export default function Addresses() {
  const { data, loading, error, reload } = useApi('/addresses');
  const [editing, setEditing] = useState(null); // null | {} (new) | address
  const [toDelete, setToDelete] = useState(null);
  const [busy, setBusy] = useState(false);

  if (loading) return <PageLoader />;
  if (error) return <ErrorState message={error} onRetry={reload} />;

  const remove = async () => {
    setBusy(true);
    try {
      await api.delete(`/addresses/${toDelete._id}`);
      toast.success('Address deleted');
      setToDelete(null);
      reload();
    } catch (err) {
      toast.error(errMsg(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4">
      {editing ? (
        <div className="card p-6">
          <h2 className="mb-5 text-xl font-bold">{editing._id ? 'Edit address' : 'Add new address'}</h2>
          <AddressForm initial={editing} onSaved={() => { setEditing(null); reload(); }} onCancel={() => setEditing(null)} />
        </div>
      ) : (
        <button className="btn-primary" onClick={() => setEditing({})}><Plus className="size-4" /> Add address</button>
      )}

      {data.addresses.length === 0 && !editing ? (
        <EmptyState icon={MapPin} title="No saved addresses" message="Add one now to check out faster." />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {data.addresses.map((a) => (
            <div key={a._id} className="card p-5">
              <div className="flex items-start justify-between">
                <p className="flex items-center gap-2 font-semibold">
                  <MapPin className="size-4" /> {a.label}
                  {a.isDefault && <span className="rounded-full bg-lime px-2 py-0.5 text-[11px] font-bold">Default</span>}
                </p>
                <div className="flex gap-1">
                  <button className="cursor-pointer rounded-full p-2 hover:bg-sand" onClick={() => setEditing(a)} aria-label="Edit address"><Pencil className="size-4" /></button>
                  <button className="cursor-pointer rounded-full p-2 text-red-600 hover:bg-red-50" onClick={() => setToDelete(a)} aria-label="Delete address"><Trash2 className="size-4" /></button>
                </div>
              </div>
              <p className="mt-2 text-sm">{a.fullName} · {a.phone}</p>
              <p className="text-sm text-muted">{a.line1}{a.line2 && `, ${a.line2}`}</p>
              <p className="text-sm text-muted">{a.city}, {a.state} {a.postalCode}</p>
            </div>
          ))}
        </div>
      )}

      <ConfirmDialog
        open={!!toDelete}
        title="Delete address?"
        message="This address will be removed from your account. Past orders keep their own copy."
        busy={busy}
        onConfirm={remove}
        onCancel={() => setToDelete(null)}
      />
    </div>
  );
}
