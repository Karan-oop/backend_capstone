import { Router } from 'express';
import { protect, authorize } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import * as S from '../validators/schemas.js';
import * as auth from '../controllers/authController.js';
import * as addr from '../controllers/addressController.js';
import * as cat from '../controllers/categoryController.js';
import * as prod from '../controllers/productController.js';
import * as cart from '../controllers/cartController.js';
import * as wish from '../controllers/wishlistController.js';
import * as order from '../controllers/orderController.js';
import * as admin from '../controllers/adminController.js';

const router = Router();
const adminOnly = [protect, authorize('admin')];

// ---- Auth & profile ----
router.post('/auth/register', validate(S.registerSchema), auth.register);
router.post('/auth/login', validate(S.loginSchema), auth.login);
router.post('/auth/logout', protect, auth.logout);
router.get('/auth/me', protect, auth.me);
router.post('/auth/forgot-password', validate(S.forgotSchema), auth.forgotPassword);
router.post('/auth/reset-password/:token', validate(S.resetSchema), auth.resetPassword);
router.put('/auth/change-password', protect, validate(S.changePasswordSchema), auth.changePassword);
router.put('/auth/profile', protect, validate(S.profileSchema), auth.updateProfile);

// ---- Addresses (owner only) ----
router.get('/addresses', protect, addr.listAddresses);
router.post('/addresses', protect, validate(S.addressSchema), addr.createAddress);
router.put('/addresses/:id', protect, validate(S.addressSchema), addr.updateAddress);
router.delete('/addresses/:id', protect, addr.deleteAddress);

// ---- Categories ----
router.get('/categories', cat.listCategories);
router.get('/categories/:slug', cat.getCategory);
router.post('/categories', ...adminOnly, validate(S.categorySchema), cat.createCategory);
router.put('/categories/:id', ...adminOnly, validate(S.categorySchema), cat.updateCategory);
router.delete('/categories/:id', ...adminOnly, cat.deleteCategory);

// ---- Products (admin routes declared before /:slug) ----
router.get('/products/admin/all', ...adminOnly, prod.adminListProducts);
router.get('/products/admin/:id', ...adminOnly, prod.adminGetProduct);
router.get('/products', prod.listProducts);
router.get('/products/:slug', prod.getProduct);
router.post('/products', ...adminOnly, validate(S.productSchema), prod.createProduct);
router.put('/products/:id', ...adminOnly, validate(S.productSchema), prod.updateProduct);
router.delete('/products/:id', ...adminOnly, prod.deleteProduct);

// ---- Reviews ----
router.get('/products/:id/reviews', prod.listReviews);
router.post('/products/:id/reviews', protect, validate(S.reviewSchema), prod.upsertReview);
router.delete('/products/:id/reviews/:reviewId', protect, prod.deleteReview);

// ---- Cart ----
router.get('/cart', protect, cart.getCart);
router.post('/cart/items', protect, validate(S.addToCartSchema), cart.addItem);
router.patch('/cart/items/:itemId', protect, validate(S.updateCartSchema), cart.updateItem);
router.delete('/cart/items/:itemId', protect, cart.removeItem);
router.delete('/cart', protect, cart.clearCart);

// ---- Wishlist ----
router.get('/wishlist', protect, wish.getWishlist);
router.post('/wishlist/:productId', protect, wish.addToWishlist);
router.delete('/wishlist/:productId', protect, wish.removeFromWishlist);

// ---- Orders ----
router.post('/orders', protect, validate(S.checkoutSchema), order.createOrder);
router.get('/orders/mine', protect, order.myOrders);
router.get('/orders', ...adminOnly, order.listOrders);
router.get('/orders/:id', protect, order.getOrder);
router.post('/orders/:id/pay', protect, validate(S.mockPaySchema), order.mockPay);
router.patch('/orders/:id/cancel', protect, order.cancelOrder);
router.patch('/orders/:id/status', ...adminOnly, validate(S.orderStatusSchema), order.updateOrderStatus);

// ---- Admin ----
router.get('/admin/stats', ...adminOnly, admin.stats);
router.get('/admin/users', ...adminOnly, admin.listUsers);
router.patch('/admin/users/:id', ...adminOnly, validate(S.adminUserSchema), admin.updateUser);

export default router;
