import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { ArrowLeft, Plus, X } from 'lucide-react';
import api, { errMsg, fieldErrors } from '../../services/api';
import { useApi } from '../../hooks/useApi';
import { AdminHeader } from '../../layouts/AdminLayout';
import { ErrorState, Field, PageLoader, ProductImage, Spinner } from '../../components/ui';

const EMPTY = {
  name: '', description: '', brand: '', price: '', comparePrice: '', stock: '', category: '',
  images: [''], sizes: '', colors: '', tags: '', status: 'active', featured: false,
};

const toList = (s) => s.split(',').map((x) => x.trim()).filter(Boolean);
const isUrl = (s) => { try { return ['http:', 'https:'].includes(new URL(s).protocol); } catch { return false; } };

export default function ProductForm() {
  const { id } = useParams();
  const editing = !!id;
  const navigate = useNavigate();
  const cats = useApi('/categories');
  const existing = useApi(editing ? `/products/admin/${id}` : null);
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const p = existing.data?.product;
    if (!p) return;
    setForm({
      name: p.name, description: p.description, brand: p.brand || '', price: String(p.price),
      comparePrice: p.comparePrice ? String(p.comparePrice) : '', stock: String(p.stock), category: p.category?._id || '',
      images: p.images.length ? p.images : [''], sizes: p.sizes.join(', '), colors: p.colors.join(', '), tags: p.tags.join(', '),
      status: p.status, featured: p.featured,
    });
  }, [existing.data]);

  if (editing && existing.loading) return <PageLoader />;
  if (editing && existing.error) return <ErrorState message={existing.error} onRetry={existing.reload} />;

  const set = (name, value) => {
    setForm((f) => ({ ...f, [name]: value }));
    setErrors((e) => ({ ...e, [name]: '' }));
  };
  const onChange = (e) => set(e.target.name, e.target.type === 'checkbox' ? e.target.checked : e.target.value);

  const validate = () => {
    const e = {};
    if (form.name.trim().length < 2) e.name = 'Product name must be at least 2 characters';
    if (form.description.trim().length < 10) e.description = 'Description must be at least 10 characters';
    if (!(Number(form.price) > 0)) e.price = 'Price must be greater than 0';
    if (form.comparePrice && Number(form.comparePrice) < Number(form.price)) e.comparePrice = 'Must be ≥ price';
    if (form.stock === '' || !Number.isInteger(Number(form.stock)) || Number(form.stock) < 0) e.stock = 'Stock must be a whole number ≥ 0';
    if (!form.category) e.category = 'Choose a category';
    const imgs = form.images.map((s) => s.trim()).filter(Boolean);
    if (!imgs.length) e.images = 'Add at least one image URL';
    else if (imgs.some((u) => !isUrl(u))) e.images = 'Each image must be a valid http(s) URL';
    return e;
  };

  const onSubmit = async (ev) => {
    ev.preventDefault();
    const errs = validate();
    setErrors(errs);
    if (Object.keys(errs).length) return toast.error('Please fix the highlighted fields');

    const payload = {
      name: form.name.trim(),
      description: form.description.trim(),
      brand: form.brand.trim(),
      price: Number(form.price),
      comparePrice: form.comparePrice ? Number(form.comparePrice) : 0,
      stock: Number(form.stock),
      category: form.category,
      images: form.images.map((s) => s.trim()).filter(Boolean),
      sizes: toList(form.sizes),
      colors: toList(form.colors),
      tags: toList(form.tags),
      status: form.status,
      featured: form.featured,
    };
    setBusy(true);
    try {
      if (editing) await api.put(`/products/${id}`, payload);
      else await api.post('/products', payload);
      toast.success(editing ? 'Product updated' : 'Product created');
      navigate('/admin/products');
    } catch (err) {
      setErrors(fieldErrors(err));
      toast.error(errMsg(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <Link to="/admin/products" className="mb-4 inline-flex items-center gap-1.5 text-sm font-medium text-muted hover:text-ink"><ArrowLeft className="size-4" /> Products</Link>
      <AdminHeader title={editing ? 'Edit product' : 'New product'} subtitle={editing ? form.name : 'Fill in the details below.'} />

      <form onSubmit={onSubmit} noValidate className="grid gap-6 xl:grid-cols-[1fr_360px]">
        <div className="space-y-6">
          <section className="card space-y-4 p-6">
            <h2 className="text-lg font-bold">Basics</h2>
            <Field label="Product name" name="name" value={form.name} onChange={onChange} error={errors.name} />
            <Field label="Description" name="description" as="textarea" value={form.description} onChange={onChange} error={errors.description} />
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Brand" name="brand" value={form.brand} onChange={onChange} />
              <Field label="Category" name="category" as="select" value={form.category} onChange={onChange} error={errors.category}>
                <option value="">Select…</option>
                {cats.data?.categories.map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}
              </Field>
            </div>
          </section>

          <section className="card space-y-4 p-6">
            <h2 className="text-lg font-bold">Pricing & inventory</h2>
            <div className="grid gap-4 sm:grid-cols-3">
              <Field label="Price (₹)" name="price" type="number" min="0" step="1" value={form.price} onChange={onChange} error={errors.price} />
              <Field label="Compare-at price (₹)" name="comparePrice" type="number" min="0" step="1" value={form.comparePrice} onChange={onChange} error={errors.comparePrice} hint="Original price, shown struck through" />
              <Field label="Stock" name="stock" type="number" min="0" step="1" value={form.stock} onChange={onChange} error={errors.stock} />
            </div>
          </section>

          <section className="card space-y-4 p-6">
            <h2 className="text-lg font-bold">Variants</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Sizes" name="sizes" value={form.sizes} onChange={onChange} placeholder="S, M, L, XL" hint="Comma-separated. Leave empty if none." />
              <Field label="Colours" name="colors" value={form.colors} onChange={onChange} placeholder="Black, White" hint="Comma-separated. Leave empty if none." />
            </div>
            <Field label="Tags" name="tags" value={form.tags} onChange={onChange} placeholder="summer, cotton" hint="Used by search." />
          </section>
        </div>

        <div className="space-y-6">
          <section className="card space-y-4 p-6">
            <h2 className="text-lg font-bold">Visibility</h2>
            <Field label="Status" name="status" as="select" value={form.status} onChange={onChange} hint="Drafts are hidden from the store.">
              <option value="active">Active</option>
              <option value="draft">Draft</option>
            </Field>
            <label className="flex cursor-pointer items-center gap-2 text-sm">
              <input type="checkbox" name="featured" checked={form.featured} onChange={onChange} className="size-4 accent-[var(--color-ink)]" /> Feature on home page
            </label>
          </section>

          <section className="card space-y-3 p-6">
            <h2 className="text-lg font-bold">Images</h2>
            <p className="text-xs text-muted">Paste image URLs (e.g. from Unsplash). The first is the main image.</p>
            {form.images.map((url, i) => (
              <div key={i} className="flex items-center gap-2">
                <ProductImage src={isUrl(url) ? url : ''} alt="" className="size-12 shrink-0 rounded-xl" />
                <input
                  className={`input ${errors.images ? 'input-error' : ''}`}
                  value={url}
                  placeholder="https://…"
                  aria-label={`Image URL ${i + 1}`}
                  onChange={(e) => set('images', form.images.map((u, k) => (k === i ? e.target.value : u)))}
                />
                {form.images.length > 1 && (
                  <button type="button" className="cursor-pointer rounded-full p-2 hover:bg-sand" onClick={() => set('images', form.images.filter((_, k) => k !== i))} aria-label="Remove image">
                    <X className="size-4" />
                  </button>
                )}
              </div>
            ))}
            {errors.images && <p className="field-error">{errors.images}</p>}
            {form.images.length < 8 && (
              <button type="button" className="btn-outline btn-sm" onClick={() => set('images', [...form.images, ''])}><Plus className="size-3.5" /> Add image</button>
            )}
          </section>

          <div className="flex gap-2">
            <button className="btn-primary flex-1 py-3" disabled={busy}>{busy && <Spinner className="size-4" />} {editing ? 'Save changes' : 'Create product'}</button>
            <Link to="/admin/products" className="btn-ghost py-3">Cancel</Link>
          </div>
        </div>
      </form>
    </>
  );
}
