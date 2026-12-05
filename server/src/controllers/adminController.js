import User from '../models/User.js';
import Order from '../models/Order.js';
import Product from '../models/Product.js';
import { ApiError } from '../utils/ApiError.js';
import { escapeRegex, getPagination } from '../utils/helpers.js';

// GET /api/admin/stats — dashboard numbers.
// Days are bucketed in the store's timezone so "today" matches what the admin sees.
const TZ = process.env.STORE_TZ || 'Asia/Kolkata';
const dayKey = (d) => new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit' }).format(d);

export async function stats(_req, res) {
  const since = new Date(Date.now() - 15 * 24 * 60 * 60 * 1000); // a little wider; trimmed to 14 days below

  const [revenueAgg, ordersByStatus, customers, products, lowStock, recentOrders, daily, topProducts] = await Promise.all([
    Order.aggregate([{ $match: { paymentStatus: 'Paid' } }, { $group: { _id: null, total: { $sum: '$total' } } }]),
    Order.aggregate([{ $group: { _id: '$orderStatus', count: { $sum: 1 } } }]),
    User.countDocuments({ role: 'customer' }),
    Product.countDocuments(),
    Product.find({ stock: { $lte: 5 } }).select('name stock slug images').sort({ stock: 1 }).limit(5).lean(),
    Order.find().sort({ createdAt: -1 }).limit(5).populate('user', 'name').lean(),
    Order.aggregate([
      { $match: { createdAt: { $gte: since }, orderStatus: { $ne: 'Cancelled' } } },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt', timezone: TZ } },
          revenue: { $sum: '$total' },
          orders: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]),
    Product.find({ sold: { $gt: 0 } }).sort({ sold: -1 }).limit(5).select('name sold price images slug').lean(),
  ]);

  // Fill missing days so the chart has 14 evenly spaced points.
  const byDay = Object.fromEntries(daily.map((d) => [d._id, d]));
  const series = Array.from({ length: 14 }, (_, k) => {
    const key = dayKey(new Date(Date.now() - (13 - k) * 86400000));
    return { date: key, revenue: byDay[key]?.revenue || 0, orders: byDay[key]?.orders || 0 };
  });

  const statusCounts = Object.fromEntries(ordersByStatus.map((s) => [s._id, s.count]));
  res.json({
    success: true,
    stats: {
      revenue: revenueAgg[0]?.total || 0,
      orders: Object.values(statusCounts).reduce((a, b) => a + b, 0),
      statusCounts,
      customers,
      products,
      lowStock,
      recentOrders,
      series,
      topProducts,
    },
  });
}

// GET /api/admin/users ?q=&role=
export async function listUsers(req, res) {
  const { page, limit, skip } = getPagination(req.query, 10);
  const filter = {};
  if (['customer', 'admin'].includes(req.query.role)) filter.role = req.query.role;
  if (req.query.q) {
    const rx = new RegExp(escapeRegex(req.query.q), 'i');
    filter.$or = [{ name: rx }, { email: rx }];
  }
  const [users, total] = await Promise.all([
    User.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
    User.countDocuments(filter),
  ]);
  res.json({ success: true, users, page, pages: Math.ceil(total / limit) || 1, total });
}

// PATCH /api/admin/users/:id — change role or (de)activate. Admins cannot lock themselves out.
export async function updateUser(req, res) {
  if (String(req.params.id) === String(req.user._id)) throw ApiError.badRequest('You cannot change your own role or status');
  const user = await User.findById(req.params.id);
  if (!user) throw ApiError.notFound('User not found');
  if (req.body.role !== undefined) user.role = req.body.role;
  if (req.body.isActive !== undefined) user.isActive = req.body.isActive;
  await user.save();
  res.json({ success: true, user });
}
