import Address from '../models/Address.js';
import { ApiError } from '../utils/ApiError.js';

const findOwned = async (id, userId) => {
  const address = await Address.findOne({ _id: id, user: userId });
  if (!address) throw ApiError.notFound('Address not found');
  return address;
};

// GET /api/addresses
export async function listAddresses(req, res) {
  const addresses = await Address.find({ user: req.user._id }).sort({ isDefault: -1, createdAt: -1 });
  res.json({ success: true, addresses });
}

// POST /api/addresses
export async function createAddress(req, res) {
  const count = await Address.countDocuments({ user: req.user._id });
  if (count >= 10) throw ApiError.badRequest('You can save up to 10 addresses');
  const isDefault = req.body.isDefault || count === 0;
  if (isDefault) await Address.updateMany({ user: req.user._id }, { isDefault: false });
  const address = await Address.create({ ...req.body, isDefault, user: req.user._id });
  res.status(201).json({ success: true, address });
}

// PUT /api/addresses/:id
export async function updateAddress(req, res) {
  const address = await findOwned(req.params.id, req.user._id);
  if (req.body.isDefault) await Address.updateMany({ user: req.user._id }, { isDefault: false });
  Object.assign(address, req.body);
  await address.save();
  res.json({ success: true, address });
}

// DELETE /api/addresses/:id
export async function deleteAddress(req, res) {
  const address = await findOwned(req.params.id, req.user._id);
  await address.deleteOne();
  if (address.isDefault) {
    const next = await Address.findOne({ user: req.user._id }).sort({ createdAt: -1 });
    if (next) await next.updateOne({ isDefault: true });
  }
  res.json({ success: true, message: 'Address deleted' });
}
