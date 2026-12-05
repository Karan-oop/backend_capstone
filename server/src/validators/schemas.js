import { z } from 'zod';

const str = (label, min = 1, max = 200) =>
  z
    .string({ error: `${label} is required` })
    .trim()
    .min(min, min === 1 ? `${label} is required` : `${label} must be at least ${min} characters`)
    .max(max, `${label} must be at most ${max} characters`);

const email = z.string({ error: 'Email is required' }).trim().toLowerCase().email('Enter a valid email address');
const password = z
  .string({ error: 'Password is required' })
  .min(6, 'Password must be at least 6 characters')
  .max(72, 'Password is too long');
const phone = z
  .string({ error: 'Phone is required' })
  .trim()
  .regex(/^[+]?[0-9\s-]{7,15}$/, 'Enter a valid phone number');

// ---------- auth ----------
export const registerSchema = z.object({ name: str('Name', 2, 60), email, password });
export const loginSchema = z.object({ email, password: z.string({ error: 'Password is required' }).min(1, 'Password is required') });
export const forgotSchema = z.object({ email });
export const resetSchema = z.object({ password });
export const changePasswordSchema = z.object({
  currentPassword: z.string({ error: 'Current password is required' }).min(1, 'Current password is required'),
  newPassword: password,
});
export const profileSchema = z.object({
  name: str('Name', 2, 60),
  phone: z.union([phone, z.literal('')]).optional(),
  avatar: z.union([z.string().trim().url('Avatar must be a URL'), z.literal('')]).optional(),
});

// ---------- address ----------
export const addressSchema = z.object({
  label: z.string().trim().max(20).optional(),
  fullName: str('Full name', 2, 60),
  phone,
  line1: str('Address line 1', 3, 120),
  line2: z.string().trim().max(120).optional(),
  city: str('City', 2, 60),
  state: str('State', 2, 60),
  postalCode: z.string({ error: 'PIN code is required' }).trim().regex(/^[0-9]{6}$/, 'PIN code must be 6 digits'),
  country: z.string().trim().max(60).optional(),
  isDefault: z.boolean().optional(),
});

// ---------- catalogue ----------
export const categorySchema = z.object({
  name: str('Category name', 2, 40),
  description: z.string().trim().max(300).optional(),
  image: z.union([z.string().trim().url('Image must be a URL'), z.literal('')]).optional(),
});

const strList = z.array(z.string().trim().min(1)).max(20).optional();

export const productSchema = z
  .object({
    name: str('Product name', 2, 120),
    description: str('Description', 10, 3000),
    brand: z.string().trim().max(60).optional(),
    price: z.coerce.number({ error: 'Price must be a number' }).positive('Price must be greater than 0'),
    comparePrice: z.coerce.number().min(0).optional(),
    images: z.array(z.string().trim().url('Each image must be a valid URL')).min(1, 'Add at least one image').max(8),
    category: z.string({ error: 'Category is required' }).regex(/^[a-f0-9]{24}$/i, 'Choose a category'),
    stock: z.coerce.number().int('Stock must be a whole number').min(0, 'Stock cannot be negative'),
    sizes: strList,
    colors: strList,
    tags: strList,
    status: z.enum(['active', 'draft']).optional(),
    featured: z.boolean().optional(),
  })
  .refine((d) => !d.comparePrice || d.comparePrice >= d.price, {
    message: 'Compare-at price must be greater than or equal to price',
    path: ['comparePrice'],
  });

export const reviewSchema = z.object({
  rating: z.coerce.number().int().min(1, 'Rating must be 1–5').max(5, 'Rating must be 1–5'),
  comment: z.string().trim().max(1000).optional(),
});

// ---------- cart / orders ----------
export const addToCartSchema = z.object({
  productId: z.string().regex(/^[a-f0-9]{24}$/i, 'Invalid product'),
  quantity: z.coerce.number().int().min(1).max(20).default(1),
  size: z.string().trim().optional().default(''),
  color: z.string().trim().optional().default(''),
});
export const updateCartSchema = z.object({ quantity: z.coerce.number().int().min(1, 'Minimum quantity is 1').max(20, 'Maximum quantity is 20') });

export const checkoutSchema = z.object({
  addressId: z.string({ error: 'Select a delivery address' }).regex(/^[a-f0-9]{24}$/i, 'Select a delivery address'),
  paymentMethod: z.enum(['mock_card', 'cod']).default('mock_card'),
});
export const mockPaySchema = z.object({ outcome: z.enum(['success', 'failure']) });
export const orderStatusSchema = z.object({
  status: z.enum(['Placed', 'Confirmed', 'Shipped', 'Delivered', 'Cancelled']),
  note: z.string().trim().max(200).optional(),
});
export const adminUserSchema = z.object({
  role: z.enum(['customer', 'admin']).optional(),
  isActive: z.boolean().optional(),
});
