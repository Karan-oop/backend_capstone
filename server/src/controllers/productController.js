import mongoose from 'mongoose';
import Product from '../models/Product.js';
import Category from '../models/Category.js';
import Review from '../models/Review.js';
import Order from '../models/Order.js';
import Cart from '../models/Cart.js';
import Wishlist from '../models/Wishlist.js';
import { ApiError } from '../utils/ApiError.js';
import { escapeRegex, getPagination, slugify } from '../utils/helpers.js';

const SORTS = {
  newest: { createdAt: -1 },
  price_asc: { price: 1 },
  price_desc: { price: -1 },
  rating: { rating: -1, numReviews: -1 },
  popular: { sold: -1 },
  name: { name: 1 },
};

/** Builds a Mongo filter from ?q, ?category, ?minPrice, ?maxPrice, ?inStock, ?featured, ?size. */
async function buildFilter(query, { includeDrafts = false } = {}) {
  const filter = {};
  if (!includeDrafts) filter.status = 'active';
  else if (['active', 'draft'].includes(query.status)) filter.status = query.status;

  if (query.q) {
    const rx = new RegExp(escapeRegex(String(query.q).trim()), 'i');
    filter.$or = [{ name: rx }, { brand: rx }, { tags: rx }, { description: rx }];
  }
  if (query.category) {
    const slugs = String(query.category).split(',');
    const cats = await Category.find({ slug: { $in: slugs } }).select('_id');
    filter.category = { $in: cats.map((c) => c._id) };
  }
  const min = Number(query.minPrice);
  const max = Number(query.maxPrice);
  if (query.minPrice && !Number.isNaN(min)) filter.price = { ...filter.price, $gte: min };
  if (query.maxPrice && !Number.isNaN(max)) filter.price = { ...filter.price, $lte: max };
  if (query.inStock === 'true') filter.stock = { $gt: 0 };
  if (query.featured === 'true') filter.featured = true;
  if (query.size) filter.sizes = String(query.size);
  return filter;
}

// GET /api/products
export async function listProducts(req, res) {
  const { page, limit, skip } = getPagination(req.query);
  const filter = await buildFilter(req.query);
  const sort = SORTS[req.query.sort] || SORTS.newest;
  const [products, total] = await Promise.all([
    Product.find(filter).sort(sort).skip(skip).limit(limit).populate('category', 'name slug').lean(),
    Product.countDocuments(filter),
  ]);
  res.json({ success: true, products, page, pages: Math.ceil(total / limit) || 1, total });
}

// GET /api/products/admin/all (admin) — includes drafts.
export async function adminListProducts(req, res) {
  const { page, limit, skip } = getPagination(req.query, 10);
  const filter = await buildFilter(req.query, { includeDrafts: true });
  if (req.query.lowStock === 'true') filter.stock = { $lte: 5 };
  const sort = SORTS[req.query.sort] || SORTS.newest;
  const [products, total] = await Promise.all([
    Product.find(filter).sort(sort).skip(skip).limit(limit).populate('category', 'name slug').lean(),
    Product.countDocuments(filter),
  ]);
  res.json({ success: true, products, page, pages: Math.ceil(total / limit) || 1, total });
}

// GET /api/products/admin/:id (admin)
export async function adminGetProduct(req, res) {
  const product = await Product.findById(req.params.id).populate('category', 'name slug');
  if (!product) throw ApiError.notFound('Product not found');
  res.json({ success: true, product });
}

// GET /api/products/:slug
export async function getProduct(req, res) {
  const product = await Product.findOne({ slug: req.params.slug, status: 'active' }).populate('category', 'name slug');
  if (!product) throw ApiError.notFound('Product not found');
  const related = await Product.find({ category: product.category._id, _id: { $ne: product._id }, status: 'active' })
    .limit(4)
    .populate('category', 'name slug')
    .lean();
  res.json({ success: true, product, related });
}

async function uniqueSlug(name, excludeId) {
  const base = slugify(name) || 'product';
  let slug = base;
  for (let i = 2; await Product.exists({ slug, ...(excludeId && { _id: { $ne: excludeId } }) }); i++) {
    slug = `${base}-${i}`;
  }
  return slug;
}

// POST /api/products (admin)
export async function createProduct(req, res) {
  if (!(await Category.exists({ _id: req.body.category }))) throw ApiError.badRequest('Category does not exist');
  const product = await Product.create({ ...req.body, slug: await uniqueSlug(req.body.name) });
  res.status(201).json({ success: true, product });
}

// PUT /api/products/:id (admin)
export async function updateProduct(req, res) {
  const product = await Product.findById(req.params.id);
  if (!product) throw ApiError.notFound('Product not found');
  if (!(await Category.exists({ _id: req.body.category }))) throw ApiError.badRequest('Category does not exist');
  if (req.body.name !== product.name) product.slug = await uniqueSlug(req.body.name, product._id);
  Object.assign(product, req.body);
  await product.save();
  res.json({ success: true, product });
}

// DELETE /api/products/:id (admin) — also removes it from carts, wishlists and reviews.
export async function deleteProduct(req, res) {
  const product = await Product.findById(req.params.id);
  if (!product) throw ApiError.notFound('Product not found');
  await Promise.all([
    product.deleteOne(),
    Review.deleteMany({ product: product._id }),
    Cart.updateMany({}, { $pull: { items: { product: product._id } } }),
    Wishlist.updateMany({}, { $pull: { products: product._id } }),
  ]);
  res.json({ success: true, message: 'Product deleted' });
}

// ---------- reviews ----------
async function recalcRating(productId) {
  const [agg] = await Review.aggregate([
    { $match: { product: new mongoose.Types.ObjectId(String(productId)) } },
    { $group: { _id: null, avg: { $avg: '$rating' }, n: { $sum: 1 } } },
  ]);
  await Product.findByIdAndUpdate(productId, {
    rating: agg ? Math.round(agg.avg * 10) / 10 : 0,
    numReviews: agg ? agg.n : 0,
  });
}

// GET /api/products/:id/reviews
export async function listReviews(req, res) {
  const reviews = await Review.find({ product: req.params.id }).sort({ createdAt: -1 }).populate('user', 'name avatar').lean();
  res.json({ success: true, reviews });
}

// POST /api/products/:id/reviews — only customers who received the product; one review each (re-posting updates it).
export async function upsertReview(req, res) {
  const product = await Product.findById(req.params.id);
  if (!product) throw ApiError.notFound('Product not found');
  const purchased = await Order.exists({ user: req.user._id, 'items.product': product._id, orderStatus: 'Delivered' });
  if (!purchased) throw ApiError.forbidden('You can review a product after it has been delivered to you');

  const review = await Review.findOneAndUpdate(
    { user: req.user._id, product: product._id },
    { rating: req.body.rating, comment: req.body.comment || '' },
    { upsert: true, new: true, runValidators: true, setDefaultsOnInsert: true }
  );
  await recalcRating(product._id);
  res.status(201).json({ success: true, review });
}

// DELETE /api/products/:id/reviews/:reviewId — author or admin.
export async function deleteReview(req, res) {
  const review = await Review.findOne({ _id: req.params.reviewId, product: req.params.id });
  if (!review) throw ApiError.notFound('Review not found');
  if (String(review.user) !== String(req.user._id) && req.user.role !== 'admin') throw ApiError.forbidden();
  await review.deleteOne();
  await recalcRating(req.params.id);
  res.json({ success: true, message: 'Review deleted' });
}
