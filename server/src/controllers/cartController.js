import Cart from '../models/Cart.js';
import Product from '../models/Product.js';
import { ApiError } from '../utils/ApiError.js';
import { calcTotals } from '../utils/helpers.js';

const PRODUCT_FIELDS = 'name slug price comparePrice images stock status sizes colors';

/** Loads the cart, drops items whose product was deleted/unpublished, and adds totals. */
async function loadCart(userId) {
  let cart = await Cart.findOne({ user: userId }).populate('items.product', PRODUCT_FIELDS);
  if (!cart) cart = await Cart.create({ user: userId, items: [] });

  const valid = cart.items.filter((i) => i.product && i.product.status === 'active');
  if (valid.length !== cart.items.length) {
    cart.items = valid;
    await cart.save();
  }
  return cart;
}

function serialize(cart) {
  const items = cart.items.map((i) => ({
    _id: i._id,
    product: i.product,
    quantity: i.quantity,
    size: i.size,
    color: i.color,
    lineTotal: i.product.price * i.quantity,
    inStock: i.product.stock >= i.quantity,
  }));
  const subtotal = items.reduce((s, i) => s + i.lineTotal, 0);
  return { items, count: items.reduce((s, i) => s + i.quantity, 0), ...calcTotals(subtotal) };
}

// GET /api/cart
export async function getCart(req, res) {
  res.json({ success: true, cart: serialize(await loadCart(req.user._id)) });
}

// POST /api/cart/items
export async function addItem(req, res) {
  const { productId, quantity, size, color } = req.body;
  const product = await Product.findOne({ _id: productId, status: 'active' });
  if (!product) throw ApiError.notFound('Product not found');
  if (product.sizes.length && !product.sizes.includes(size)) throw ApiError.badRequest('Please select a size');
  if (product.colors.length && !product.colors.includes(color)) throw ApiError.badRequest('Please select a colour');

  const cart = await loadCart(req.user._id);
  const existing = cart.items.find((i) => String(i.product._id) === productId && i.size === size && i.color === color);
  const newQty = (existing?.quantity || 0) + quantity;
  if (newQty > product.stock) {
    throw ApiError.badRequest(product.stock === 0 ? 'This product is out of stock' : `Only ${product.stock} left in stock`);
  }
  if (newQty > 20) throw ApiError.badRequest('Maximum 20 of one item per order');

  if (existing) existing.quantity = newQty;
  else cart.items.push({ product: product._id, quantity, size, color });
  await cart.save();
  res.status(201).json({ success: true, cart: serialize(await loadCart(req.user._id)) });
}

// PATCH /api/cart/items/:itemId
export async function updateItem(req, res) {
  const cart = await loadCart(req.user._id);
  const item = cart.items.id(req.params.itemId);
  if (!item) throw ApiError.notFound('Cart item not found');
  if (req.body.quantity > item.product.stock) throw ApiError.badRequest(`Only ${item.product.stock} left in stock`);
  item.quantity = req.body.quantity;
  await cart.save();
  res.json({ success: true, cart: serialize(await loadCart(req.user._id)) });
}

// DELETE /api/cart/items/:itemId
export async function removeItem(req, res) {
  const cart = await loadCart(req.user._id);
  const item = cart.items.id(req.params.itemId);
  if (!item) throw ApiError.notFound('Cart item not found');
  item.deleteOne();
  await cart.save();
  res.json({ success: true, cart: serialize(await loadCart(req.user._id)) });
}

// DELETE /api/cart
export async function clearCart(req, res) {
  await Cart.updateOne({ user: req.user._id }, { items: [] });
  res.json({ success: true, cart: serialize(await loadCart(req.user._id)) });
}
