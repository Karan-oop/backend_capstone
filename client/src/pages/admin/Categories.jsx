import { useState } from 'react';
import toast from 'react-hot-toast';
import { FolderTree, Pencil, Trash2 } from 'lucide-react';
import api, { errMsg, fieldErrors } from '../../services/api';
import { useApi } from '../../hooks/useApi';
import { AdminHeader } from '../../layouts/AdminLayout';
import { ConfirmDialog, EmptyState, ErrorState, Field, PageLoader, ProductImage, Spinner } from '../../components/ui';

const EMPTY = { name: '', description: '', image: '' };

export default function Categories() {
  const { data, loading, error, reload } = useApi('/categories');
  const [form, setForm] = useState(EMPTY);
  const [editId, setEditId] = useState(null);
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const [toDelete, setToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const reset = () => { setForm(EMPTY); setEditId(null); setErrors({}); };

  const onSubmit = async (e) => {
    e.preventDefault();
    const errs = {};
    if (form.name.trim().length < 2) errs.name = 'Name must be at least 2 characters';
    if (form.image && !/^https?:\/\//.test(form.image.trim())) errs.image = 'Image must be a URL';
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setBusy(true);
    const payload = { name: form.name.trim(), description: form.description.trim(), image: form.image.trim() };
    try {
      if (editId) await api.put(`/categories/${editId}`, payload);
      else await api.post('/categories', payload);
      toast.success(editId ? 'Category updated' : 'Category created');
      reset();
      reload();
    } catch (err) {
      setErrors(fieldErrors(err));
      toast.error(errMsg(err));
    } finally {
      setBusy(false);
    }
  };

  const remove = async () => {
    setDeleting(true);
    try {
      await api.delete(`/categories/${toDelete._id}`);
      toast.success('Category deleted');
      if (editId === toDelete._id) reset();
      setToDelete(null);
      reload();
    } catch (err) {
      toast.error(errMsg(err));
      setToDelete(null);
    } finally {
      setDeleting(false);
    }
  };

  const onChange = (e) => { setForm((f) => ({ ...f, [e.target.name]: e.target.value })); setErrors((x) => ({ ...x, [e.target.name]: '' })); };

  return (
    <>
      <AdminHeader title="Categories" subtitle="Organise the catalogue." />
      <div className="grid gap-6 xl:grid-cols-[1fr_360px]">
        <div>
          {loading ? (
            <PageLoader />
          ) : error ? (
            <ErrorState message={error} onRetry={reload} />
          ) : data.categories.length === 0 ? (
            <EmptyState icon={FolderTree} title="No categories yet" message="Create your first category using the form." />
          ) : (
            <div className="grid gap-4 sm:grid-cols-2">
              {data.categories.map((c) => (
                <div key={c._id} className={`card flex gap-4 p-4 ${editId === c._id ? 'border-ink' : ''}`}>
                  <ProductImage src={c.image} alt="" className="size-20 shrink-0 rounded-2xl" />
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold">{c.name}</p>
                    <p className="text-xs text-muted">/{c.slug} · {c.productCount} product{c.productCount === 1 ? '' : 's'}</p>
                    <p className="mt-1 line-clamp-2 text-sm text-muted">{c.description}</p>
                  </div>
                  <div className="flex flex-col gap-1">
                    <button className="cursor-pointer rounded-full p-2 hover:bg-sand" aria-label={`Edit ${c.name}`}
                      onClick={() => { setEditId(c._id); setForm({ name: c.name, description: c.description || '', image: c.image || '' }); setErrors({}); }}>
                      <Pencil className="size-4" />
                    </button>
                    <button className="cursor-pointer rounded-full p-2 text-red-600 hover:bg-red-50" aria-label={`Delete ${c.name}`} onClick={() => setToDelete(c)}>
                      <Trash2 className="size-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <form onSubmit={onSubmit} noValidate className="card space-y-4 self-start p-6">
          <h2 className="text-lg font-bold">{editId ? 'Edit category' : 'New category'}</h2>
          <Field label="Name" name="name" value={form.name} onChange={onChange} error={errors.name} />
          <Field label="Description" name="description" as="textarea" value={form.description} onChange={onChange} />
          <Field label="Image URL" name="image" value={form.image} onChange={onChange} error={errors.image} placeholder="https://…" />
          <div className="flex gap-2">
            <button className="btn-primary flex-1" disabled={busy}>{busy && <Spinner className="size-4" />} {editId ? 'Save' : 'Create'}</button>
            {editId && <button type="button" className="btn-ghost" onClick={reset}>Cancel</button>}
          </div>
        </form>
      </div>

      <ConfirmDialog
        open={!!toDelete}
        title="Delete category?"
        message={toDelete?.productCount ? `“${toDelete.name}” still has products. Move or delete them first.` : `“${toDelete?.name}” will be permanently deleted.`}
        busy={deleting}
        onConfirm={remove}
        onCancel={() => setToDelete(null)}
      />
    </>
  );
}
