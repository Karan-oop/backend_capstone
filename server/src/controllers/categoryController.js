import Category from '../models/Category.js';
import Product from '../models/Product.js';
import { ApiError } from '../utils/ApiError.js';
import { slugify } from '../utils/helpers.js';

// GET /api/categories — includes a count of active products per category.
export async function listCategories(_req, res) {
  const [categories, counts] = await Promise.all([
    Category.find().sort({ name: 1 }).lean(),
    Product.aggregate([{ $match: { status: 'active' } }, { $group: { _id: '$category', count: { $sum: 1 } } }]),
  ]);
  const map = Object.fromEntries(counts.map((c) => [String(c._id), c.count]));
  res.json({ success: true, categories: categories.map((c) => ({ ...c, productCount: map[String(c._id)] || 0 })) });
}

// GET /api/categories/:slug
export async function getCategory(req, res) {
  const category = await Category.findOne({ slug: req.params.slug });
  if (!category) throw ApiError.notFound('Category not found');
  res.json({ success: true, category });
}

// POST /api/categories (admin)
export async function createCategory(req, res) {
  const slug = slugify(req.body.name);
  if (await Category.exists({ slug })) throw ApiError.conflict('A category with this name already exists');
  const category = await Category.create({ ...req.body, slug });
  res.status(201).json({ success: true, category });
}

// PUT /api/categories/:id (admin)
export async function updateCategory(req, res) {
  const category = await Category.findById(req.params.id);
  if (!category) throw ApiError.notFound('Category not found');
  const slug = slugify(req.body.name);
  if (await Category.exists({ slug, _id: { $ne: category._id } })) {
    throw ApiError.conflict('A category with this name already exists');
  }
  Object.assign(category, req.body, { slug });
  await category.save();
  res.json({ success: true, category });
}

// DELETE /api/categories/:id (admin) — blocked while products still use it.
export async function deleteCategory(req, res) {
  const category = await Category.findById(req.params.id);
  if (!category) throw ApiError.notFound('Category not found');
  const inUse = await Product.countDocuments({ category: category._id });
  if (inUse) throw ApiError.conflict(`Cannot delete: ${inUse} product(s) still use this category`);
  await category.deleteOne();
  res.json({ success: true, message: 'Category deleted' });
}
