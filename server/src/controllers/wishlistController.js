import Wishlist from '../models/Wishlist.js';
import Product from '../models/Product.js';
import { ApiError } from '../utils/ApiError.js';

async function load(userId) {
  const list = await Wishlist.findOneAndUpdate(
    { user: userId },
    { $setOnInsert: { user: userId, products: [] } },
    { upsert: true, new: true }
  ).populate({ path: 'products', match: { status: 'active' }, populate: { path: 'category', select: 'name slug' } });
  return list.products.filter(Boolean);
}

// GET /api/wishlist
export async function getWishlist(req, res) {
  res.json({ success: true, products: await load(req.user._id) });
}

// POST /api/wishlist/:productId
export async function addToWishlist(req, res) {
  if (!(await Product.exists({ _id: req.params.productId, status: 'active' }))) throw ApiError.notFound('Product not found');
  await Wishlist.updateOne({ user: req.user._id }, { $addToSet: { products: req.params.productId } }, { upsert: true });
  res.status(201).json({ success: true, products: await load(req.user._id) });
}

// DELETE /api/wishlist/:productId
export async function removeFromWishlist(req, res) {
  await Wishlist.updateOne({ user: req.user._id }, { $pull: { products: req.params.productId } });
  res.json({ success: true, products: await load(req.user._id) });
}
