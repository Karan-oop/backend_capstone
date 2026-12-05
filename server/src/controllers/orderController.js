import crypto from 'crypto';
import Order, { ORDER_STATUSES } from '../models/Order.js';
import Cart from '../models/Cart.js';
import Product from '../models/Product.js';
import Address from '../models/Address.js';
import { ApiError } from '../utils/ApiError.js';
import { calcTotals, getPagination } from '../utils/helpers.js';

const newOrderNumber = () =>
  `NST-${Date.now().toString(36).toUpperCase()}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`;

/** Owner or admin may view an order; everyone else gets 404 (no leaking that it exists). */
async function findAccessible(id, user) {
  const order = await Order.findById(id).populate('user', 'name email');
  if (!order) throw ApiError.notFound('Order not found');
  if (user.role !== 'admin' && String(order.user._id) !== String(user._id)) throw ApiError.notFound('Order not found');
  return order;
}

async function restock(order) {
  await Promise.all(
    order.items.map((i) => Product.updateOne({ _id: i.product }, { $inc: { stock: i.quantity, sold: -i.quantity } }))
  );
}

// POST /api/orders — turn the cart into an order. Stock is reserved atomically per item.
export async function createOrder(req, res) {
  const { addressId, paymentMethod } = req.body;
  const address = await Address.findOne({ _id: addressId, user: req.user._id });
  if (!address) throw ApiError.badRequest('Select a valid delivery address');

  const cart = await Cart.findOne({ user: req.user._id }).populate('items.product');
  const items = (cart?.items || []).filter((i) => i.product && i.product.status === 'active');
  if (!items.length) throw ApiError.badRequest('Your cart is empty');

  // Reserve stock: each update only succeeds if enough stock remains. Roll back on any failure.
  const reserved = [];
  for (const i of items) {
    const ok = await Product.updateOne(
      { _id: i.product._id, stock: { $gte: i.quantity } },
      { $inc: { stock: -i.quantity, sold: i.quantity } }
    );
    if (!ok.modifiedCount) {
      await Promise.all(
        reserved.map((r) => Product.updateOne({ _id: r.product._id }, { $inc: { stock: r.quantity, sold: -r.quantity } }))
      );
      throw ApiError.conflict(`"${i.product.name}" has only ${i.product.stock} left. Please update your cart.`);
    }
    reserved.push(i);
  }

  const subtotal = items.reduce((s, i) => s + i.product.price * i.quantity, 0);
  const a = address.toObject();
  const order = await Order.create({
    orderNumber: newOrderNumber(),
    user: req.user._id,
    items: items.map((i) => ({
      product: i.product._id,
      name: i.product.name,
      slug: i.product.slug,
      image: i.product.images[0],
      price: i.product.price,
      quantity: i.quantity,
      size: i.size,
      color: i.color,
    })),
    shippingAddress: {
      fullName: a.fullName, phone: a.phone, line1: a.line1, line2: a.line2,
      city: a.city, state: a.state, postalCode: a.postalCode, country: a.country,
    },
    ...calcTotals(subtotal),
    paymentMethod,
    paymentStatus: 'Pending',
    orderStatus: 'Placed',
    statusHistory: [{ status: 'Placed', note: paymentMethod === 'cod' ? 'Cash on delivery' : 'Awaiting payment' }],
  });

  cart.items = [];
  await cart.save();
  res.status(201).json({ success: true, order });
}

// POST /api/orders/:id/pay — MOCK payment. No card data is ever sent or stored.
export async function mockPay(req, res) {
  const order = await findAccessible(req.params.id, req.user);
  if (String(order.user._id) !== String(req.user._id)) throw ApiError.forbidden();
  if (order.paymentMethod !== 'mock_card') throw ApiError.badRequest('This order is cash on delivery');
  if (order.paymentStatus === 'Paid') throw ApiError.badRequest('Order is already paid');
  if (order.orderStatus === 'Cancelled') throw ApiError.badRequest('Order was cancelled');

  if (req.body.outcome === 'success') {
    order.paymentStatus = 'Paid';
    order.paymentRef = `MOCK-${crypto.randomBytes(5).toString('hex').toUpperCase()}`;
    order.statusHistory.push({ status: order.orderStatus, note: `Payment received (${order.paymentRef})` });
  } else {
    order.paymentStatus = 'Failed';
    order.statusHistory.push({ status: order.orderStatus, note: 'Payment failed (simulated)' });
  }
  await order.save();
  res.json({ success: true, order });
}

// GET /api/orders/mine
export async function myOrders(req, res) {
  const { page, limit, skip } = getPagination(req.query, 10);
  const filter = { user: req.user._id };
  const [orders, total] = await Promise.all([
    Order.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    Order.countDocuments(filter),
  ]);
  res.json({ success: true, orders, page, pages: Math.ceil(total / limit) || 1, total });
}

// GET /api/orders/:id
export async function getOrder(req, res) {
  res.json({ success: true, order: await findAccessible(req.params.id, req.user) });
}

// PATCH /api/orders/:id/cancel — customer may cancel before shipping.
export async function cancelOrder(req, res) {
  const order = await findAccessible(req.params.id, req.user);
  if (String(order.user._id) !== String(req.user._id)) throw ApiError.forbidden();
  if (!['Placed', 'Confirmed'].includes(order.orderStatus)) {
    throw ApiError.badRequest(`Orders that are ${order.orderStatus.toLowerCase()} cannot be cancelled`);
  }
  order.orderStatus = 'Cancelled';
  if (order.paymentStatus === 'Paid') order.paymentStatus = 'Refunded';
  order.statusHistory.push({ status: 'Cancelled', note: 'Cancelled by customer' });
  await order.save();
  await restock(order);
  res.json({ success: true, order });
}

// ---------- admin ----------

// GET /api/orders (admin) ?status=&q=&page=
export async function listOrders(req, res) {
  const { page, limit, skip } = getPagination(req.query, 10);
  const filter = {};
  if (ORDER_STATUSES.includes(req.query.status)) filter.orderStatus = req.query.status;
  if (req.query.q) filter.orderNumber = { $regex: String(req.query.q).replace(/[^A-Za-z0-9-]/g, ''), $options: 'i' };
  const [orders, total] = await Promise.all([
    Order.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).populate('user', 'name email').lean(),
    Order.countDocuments(filter),
  ]);
  res.json({ success: true, orders, page, pages: Math.ceil(total / limit) || 1, total });
}

const NEXT = { Placed: ['Confirmed', 'Cancelled'], Confirmed: ['Shipped', 'Cancelled'], Shipped: ['Delivered'], Delivered: [], Cancelled: [] };

// PATCH /api/orders/:id/status (admin) — forward-only status changes.
export async function updateOrderStatus(req, res) {
  const order = await Order.findById(req.params.id).populate('user', 'name email');
  if (!order) throw ApiError.notFound('Order not found');
  const { status, note } = req.body;
  if (!NEXT[order.orderStatus].includes(status)) {
    throw ApiError.badRequest(`Cannot change status from ${order.orderStatus} to ${status}`);
  }
  if (status === 'Confirmed' && order.paymentMethod === 'mock_card' && order.paymentStatus !== 'Paid') {
    throw ApiError.badRequest('Cannot confirm an order that has not been paid');
  }

  order.orderStatus = status;
  if (status === 'Delivered' && order.paymentMethod === 'cod') order.paymentStatus = 'Paid';
  if (status === 'Cancelled') {
    if (order.paymentStatus === 'Paid') order.paymentStatus = 'Refunded';
    await restock(order);
  }
  order.statusHistory.push({ status, note: note || `Marked ${status.toLowerCase()} by admin` });
  await order.save();
  res.json({ success: true, order });
}
