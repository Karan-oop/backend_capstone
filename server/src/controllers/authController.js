import crypto from 'crypto';
import User from '../models/User.js';
import { signToken } from '../middleware/auth.js';
import { ApiError } from '../utils/ApiError.js';

const sendAuth = (res, user, status = 200) =>
  res.status(status).json({ success: true, token: signToken(user), user });

// POST /api/auth/register
export async function register(req, res) {
  const { name, email, password } = req.body;
  if (await User.exists({ email })) throw ApiError.conflict('An account with this email already exists');
  const user = await User.create({ name, email, password }); // role is always "customer" here
  sendAuth(res, user, 201);
}

// POST /api/auth/login
export async function login(req, res) {
  const { email, password } = req.body;
  const user = await User.findOne({ email }).select('+password');
  if (!user || !(await user.comparePassword(password))) {
    throw ApiError.unauthorized('Incorrect email or password');
  }
  if (!user.isActive) throw ApiError.forbidden('Your account has been deactivated. Contact support.');
  sendAuth(res, user);
}

// GET /api/auth/me
export async function me(req, res) {
  res.json({ success: true, user: req.user });
}

// POST /api/auth/logout — JWTs are stateless; the client discards the token.
export async function logout(_req, res) {
  res.json({ success: true, message: 'Logged out' });
}

// POST /api/auth/forgot-password
export async function forgotPassword(req, res) {
  const user = await User.findOne({ email: req.body.email });
  const response = { success: true, message: 'If that email is registered, a reset link has been generated.' };
  if (!user) return res.json(response);

  const raw = crypto.randomBytes(32).toString('hex');
  user.resetPasswordToken = crypto.createHash('sha256').update(raw).digest('hex');
  user.resetPasswordExpires = new Date(Date.now() + 15 * 60 * 1000);
  await user.save({ validateBeforeSave: false });

  const link = `${process.env.CLIENT_URL || 'http://localhost:5173'}/reset-password/${raw}`;
  // No email service in this demo: the link is logged, and returned in development only.
  console.log(`[password reset] ${user.email}: ${link}`);
  if (process.env.NODE_ENV !== 'production') response.devResetLink = link;
  res.json(response);
}

// POST /api/auth/reset-password/:token
export async function resetPassword(req, res) {
  const hashed = crypto.createHash('sha256').update(req.params.token).digest('hex');
  const user = await User.findOne({
    resetPasswordToken: hashed,
    resetPasswordExpires: { $gt: new Date() },
  }).select('+resetPasswordToken +resetPasswordExpires');
  if (!user) throw ApiError.badRequest('Reset link is invalid or has expired');

  user.password = req.body.password;
  user.resetPasswordToken = undefined;
  user.resetPasswordExpires = undefined;
  await user.save();
  sendAuth(res, user);
}

// PUT /api/auth/change-password
export async function changePassword(req, res) {
  const user = await User.findById(req.user._id).select('+password');
  if (!(await user.comparePassword(req.body.currentPassword))) {
    throw ApiError.badRequest('Current password is incorrect', { currentPassword: 'Current password is incorrect' });
  }
  user.password = req.body.newPassword;
  await user.save();
  res.json({ success: true, message: 'Password updated' });
}

// PUT /api/auth/profile
export async function updateProfile(req, res) {
  const { name, phone, avatar } = req.body;
  Object.assign(req.user, { name, ...(phone !== undefined && { phone }), ...(avatar !== undefined && { avatar }) });
  await req.user.save();
  res.json({ success: true, user: req.user });
}
