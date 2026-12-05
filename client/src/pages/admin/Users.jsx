import { useState } from 'react';
import toast from 'react-hot-toast';
import { Search, Users as UsersIcon } from 'lucide-react';
import api, { errMsg } from '../../services/api';
import { useApi } from '../../hooks/useApi';
import { useAuth } from '../../context/AuthContext';
import { AdminHeader } from '../../layouts/AdminLayout';
import { Badge, ConfirmDialog, EmptyState, ErrorState, PageLoader, Pagination } from '../../components/ui';
import { formatDate } from '../../utils/format';

export default function Users() {
  const { user: me } = useAuth();
  const [page, setPage] = useState(1);
  const [q, setQ] = useState('');
  const [search, setSearch] = useState('');
  const [role, setRole] = useState('');
  const [pending, setPending] = useState(null); // { user, change, label }
  const [busy, setBusy] = useState(false);

  const qs = new URLSearchParams({ page: String(page) });
  if (q) qs.set('q', q);
  if (role) qs.set('role', role);
  const { data, loading, error, reload, setData } = useApi(`/admin/users?${qs}`);

  const apply = async () => {
    setBusy(true);
    try {
      const { data: res } = await api.patch(`/admin/users/${pending.user._id}`, pending.change);
      setData((d) => ({ ...d, users: d.users.map((u) => (u._id === res.user._id ? res.user : u)) }));
      toast.success('User updated');
      setPending(null);
    } catch (err) {
      toast.error(errMsg(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <AdminHeader title="Customers & users" subtitle={data ? `${data.total} account${data.total === 1 ? '' : 's'}` : ' '} />
      <div className="mb-4 flex flex-wrap gap-2">
        <form onSubmit={(e) => { e.preventDefault(); setPage(1); setQ(search.trim()); }} className="relative min-w-60 flex-1 sm:max-w-xs">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted" />
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Name or email…" className="input pl-10" aria-label="Search users" />
        </form>
        <select className="input w-auto" value={role} onChange={(e) => { setPage(1); setRole(e.target.value); }} aria-label="Filter by role">
          <option value="">All roles</option>
          <option value="customer">Customers</option>
          <option value="admin">Admins</option>
        </select>
      </div>

      {loading ? (
        <PageLoader />
      ) : error ? (
        <ErrorState message={error} onRetry={reload} />
      ) : data.users.length === 0 ? (
        <EmptyState icon={UsersIcon} title="No users found" />
      ) : (
        <>
          <div className="card overflow-x-auto">
            <table className="table-base min-w-[680px]">
              <thead><tr><th>User</th><th>Role</th><th>Joined</th><th>Status</th><th className="text-right">Actions</th></tr></thead>
              <tbody>
                {data.users.map((u) => {
                  const self = u._id === me._id;
                  return (
                    <tr key={u._id} className="hover:bg-cream">
                      <td>
                        <div className="flex items-center gap-3">
                          <span className="grid size-9 place-items-center rounded-full bg-sand font-bold">{u.name[0]}</span>
                          <div><p className="font-semibold">{u.name}{self && <span className="text-muted"> (you)</span>}</p><p className="text-xs text-muted">{u.email}</p></div>
                        </div>
                      </td>
                      <td><Badge>{u.role}</Badge></td>
                      <td className="text-muted">{formatDate(u.createdAt)}</td>
                      <td>{u.isActive ? <Badge tone="Paid">Active</Badge> : <Badge tone="Failed">Deactivated</Badge>}</td>
                      <td>
                        <div className="flex justify-end gap-2">
                          <button className="btn-outline btn-sm" disabled={self}
                            onClick={() => setPending({ user: u, change: { role: u.role === 'admin' ? 'customer' : 'admin' }, label: u.role === 'admin' ? 'Make customer' : 'Make admin' })}>
                            {u.role === 'admin' ? 'Make customer' : 'Make admin'}
                          </button>
                          <button className={`btn-sm ${u.isActive ? 'btn-outline text-red-600' : 'btn-primary'}`} disabled={self}
                            onClick={() => setPending({ user: u, change: { isActive: !u.isActive }, label: u.isActive ? 'Deactivate' : 'Reactivate' })}>
                            {u.isActive ? 'Deactivate' : 'Reactivate'}
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <Pagination page={data.page} pages={data.pages} onChange={setPage} />
        </>
      )}

      <ConfirmDialog
        open={!!pending}
        title={`${pending?.label}?`}
        message={
          pending?.change.isActive === false
            ? `${pending.user.name} will be signed out and unable to log in until reactivated.`
            : `Change ${pending?.user.name}’s access level.`
        }
        confirmLabel={pending?.label}
        tone={pending?.change.isActive === false ? 'danger' : 'primary'}
        busy={busy}
        onConfirm={apply}
        onCancel={() => setPending(null)}
      />
    </>
  );
}
