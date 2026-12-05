/**
 * Seeds demo data. Run with: npm run seed
 * WARNING: wipes the users, products, categories, carts, wishlists, orders,
 * reviews and addresses collections of the configured database first.
 */
import 'dotenv/config';
import mongoose from 'mongoose';
import { connectDB } from '../config/db.js';
import User from '../models/User.js';
import Category from '../models/Category.js';
import Product from '../models/Product.js';
import Address from '../models/Address.js';
import Cart from '../models/Cart.js';
import Wishlist from '../models/Wishlist.js';
import Order from '../models/Order.js';
import Review from '../models/Review.js';
import { calcTotals, slugify } from './helpers.js';

const img = (id, w = 900) => `https://images.unsplash.com/photo-${id}?w=${w}&q=80&auto=format&fit=crop`;

const CATEGORIES = [
  { name: 'Footwear', description: 'Sneakers and everyday shoes built to move.', image: img('1560769629-975ec94e6a86') },
  { name: 'Apparel', description: 'Wardrobe staples in soft, durable fabrics.', image: img('1521572163474-6864f9cf17ab') },
  { name: 'Bags', description: 'Backpacks, totes and carry-alls.', image: img('1553062407-98eeb64c6a62') },
  { name: 'Accessories', description: 'Watches, eyewear and finishing touches.', image: img('1572635196237-14b3f281503f') },
  { name: 'Audio & Tech', description: 'Headphones, cameras and gadgets.', image: img('1505740420928-5e560c06d30e') },
  { name: 'Beauty', description: 'Skincare essentials for a simple routine.', image: img('1556228578-8c89e6adf883') },
];

const SIZES_SHOE = ['6', '7', '8', '9', '10', '11'];
const SIZES_TOP = ['XS', 'S', 'M', 'L', 'XL'];

// [name, category, brand, price, comparePrice, stock, imageIds, sizes, colors, featured, description]
const PRODUCTS = [
  ['Midnight Knit Runner', 'Footwear', 'Stride', 4499, 5999, 24, ['1491553895911-0055eca6402d'], SIZES_SHOE, ['Black', 'Grey'], true,
    'Lightweight knit runners with a responsive foam sole. Breathable upper, padded collar and a grippy rubber outsole for daily miles.'],
  ['Court Classic Low', 'Footwear', 'Stride', 3299, 3999, 30, ['1608231387042-66d1773070a5'], SIZES_SHOE, ['White', 'Black'], true,
    'A clean low-top inspired by vintage court shoes. Smooth synthetic leather, cushioned insole and a timeless silhouette.'],
  ['Retro Colour-Block Sneaker', 'Footwear', 'Northpeak', 3799, 4599, 4, ['1560769629-975ec94e6a86'], SIZES_SHOE, ['Multi'], false,
    'Playful 90s-inspired colour-block sneaker with suede overlays, chunky midsole and contrast laces.'],

  ['Essential Cotton Tee', 'Apparel', 'Nestly Basics', 799, 999, 120, ['1521572163474-6864f9cf17ab', '1503341504253-dff4815485f1'], SIZES_TOP, ['White', 'Black', 'Sand'], true,
    '100% combed cotton tee with a relaxed fit and reinforced neckline. The one you will reach for every morning.'],
  ['Moto Leather Jacket', 'Apparel', 'Urban Hide', 8999, 11999, 8, ['1551028719-00167b16eac5'], SIZES_TOP, ['Black'], true,
    'Classic asymmetric biker jacket in buttery faux leather with quilted lining and silver hardware.'],
  ['Field Utility Jacket', 'Apparel', 'Northpeak', 5499, 6499, 15, ['1591047139829-d91aecb6caea'], SIZES_TOP, ['Khaki', 'Olive'], false,
    'Four-pocket cotton twill jacket with a soft-washed finish. Layers easily over tees and hoodies.'],
  ['Slim Selvedge Denim', 'Apparel', 'Indigo Lab', 2999, 3999, 35, ['1542272604-787c3835535d'], ['28', '30', '32', '34', '36'], ['Indigo', 'Black'], false,
    'Slim-tapered jeans cut from 13oz selvedge denim. Fades beautifully with wear.'],
  ['Cloud Fleece Hoodie', 'Apparel', 'Nestly Basics', 2299, 2799, 0, ['1556821840-3a63f95609a7'], SIZES_TOP, ['Heather', 'Black'], false,
    'Heavyweight brushed fleece hoodie with kangaroo pocket and double-lined hood. Currently sold out.'],

  ['Commuter Backpack 22L', 'Bags', 'Carryall', 3499, 4299, 28, ['1553062407-98eeb64c6a62'], [], ['Charcoal', 'Tan'], true,
    'Water-repellent 22L backpack with padded 16" laptop sleeve, hidden passport pocket and luggage strap.'],
  ['Structured Tote', 'Bags', 'Maison Loom', 4199, 4999, 12, ['1584917865442-de89df76afd3'], [], ['Camel', 'Black'], false,
    'Structured tote in pebbled vegan leather. Fits a laptop, with an interior zip pocket and magnetic closure.'],
  ['Weekend Crossbody', 'Bags', 'Maison Loom', 2599, 2999, 18, ['1548036328-c9fa89d128fa'], [], ['Cream', 'Brown'], false,
    'Compact crossbody with adjustable strap and three compartments for phone, cards and keys.'],
  ['Heritage Leather Backpack', 'Bags', 'Carryall', 5999, 7499, 7, ['1622560480605-d83c853bc5c3'], [], ['Cognac'], false,
    'Full-grain leather rucksack with brass buckles and a padded laptop sleeve. Ages into a rich patina.'],

  ['Minimal Analog Watch', 'Accessories', 'Tempo', 6499, 7999, 14, ['1523275335684-37898b6baf30'], [], ['Silver', 'Gold'], true,
    'Clean 40mm dial, sapphire-coated glass and Japanese quartz movement on a genuine leather strap.'],
  ['Round Acetate Sunglasses', 'Accessories', 'Solace', 1899, 2499, 50, ['1572635196237-14b3f281503f'], [], ['Tortoise', 'Black'], false,
    'Handmade acetate frames with UV400 polarised lenses. Comes with a hard case.'],
  ['Aviator Shades', 'Accessories', 'Solace', 2199, 2699, 22, ['1511499767150-a48a237f0083'], [], ['Gold', 'Gunmetal'], false,
    'Lightweight metal aviators with gradient lenses and adjustable nose pads.'],
  ['Classic Leather Watch', 'Accessories', 'Tempo', 5499, 6999, 3, ['1524592094714-0f0654e20314'], [], ['Tan', 'Black'], false,
    'Slim 38mm dress watch with a cream dial, rose-gold case and a soft Italian leather strap.'],
  ['Insulated Steel Bottle', 'Accessories', 'Carryall', 999, 1299, 70, ['1602143407151-7111542de6e8'], [], ['Sage', 'Black'], false,
    'Double-wall vacuum bottle that keeps drinks cold for 24h or hot for 12h. 750ml, leak-proof lid.'],

  ['Studio Wireless Headphones', 'Audio & Tech', 'Sonik', 7499, 9999, 20, ['1505740420928-5e560c06d30e', '1583394838336-acd977736f90'], [], ['Sunflower', 'Black'], true,
    'Over-ear wireless headphones with 40h battery, active noise cancelling and plush memory-foam cushions.'],
  ['Retro Instant Camera', 'Audio & Tech', 'Lumo', 6999, 7999, 9, ['1526170375885-4d8ecf77b99f'], [], ['Mint', 'Cream'], false,
    'Point-and-shoot instant camera with auto exposure and built-in flash. Prints credit-card-sized photos.'],
  ['Smart Fitness Watch', 'Audio & Tech', 'Pulse', 4999, 6499, 25, ['1546868871-7041f2a55e12'], [], ['Black', 'Rose'], false,
    'Heart-rate, SpO2 and sleep tracking with 10-day battery and 5ATM water resistance.'],
  ['Pro ANC Headphones', 'Audio & Tech', 'Sonik', 11999, 14999, 6, ['1618366712010-f4ae9c647dcb'], [], ['Matte Black'], false,
    'Flagship noise-cancelling headphones with spatial audio, multipoint Bluetooth and USB-C fast charging.'],

  ['Hydrating Face Serum', 'Beauty', 'Glow Theory', 1299, 1599, 60, ['1556228578-8c89e6adf883'], [], [], true,
    'Lightweight hyaluronic acid serum that plumps and hydrates. Fragrance-free, suitable for all skin types.'],
  ['Daily Skincare Set', 'Beauty', 'Glow Theory', 2499, 3199, 30, ['1608571423902-eed4a5ad8108'], [], [], false,
    'Cleanser, toner and moisturiser trio for a simple three-step routine.'],
  ['Botanical Night Oil', 'Beauty', 'Glow Theory', 1899, 2299, 2, ['1611930022073-b7a4ba5fcccd'], [], [], false,
    'Overnight facial oil with squalane, rosehip and bakuchiol. Wake up to softer, brighter skin.'],
];

async function run() {
  await connectDB(process.env.MONGO_URI);
  console.log('Clearing collections…');
  await Promise.all([User, Category, Product, Address, Cart, Wishlist, Order, Review].map((M) => M.deleteMany({})));

  console.log('Creating users…');
  const admin = await User.create({ name: 'Store Admin', email: 'admin@nestly.dev', password: 'Admin@123', role: 'admin' });
  const aarav = await User.create({ name: 'Aarav Sharma', email: 'aarav@nestly.dev', password: 'Customer@123', phone: '9876543210' });
  const meera = await User.create({ name: 'Meera Iyer', email: 'meera@nestly.dev', password: 'Customer@123', phone: '9123456780' });

  console.log('Creating categories & products…');
  const cats = await Category.insertMany(CATEGORIES.map((c) => ({ ...c, slug: slugify(c.name) })));
  const catId = Object.fromEntries(cats.map((c) => [c.name, c._id]));
  const products = await Product.insertMany(
    PRODUCTS.map(([name, cat, brand, price, comparePrice, stock, images, sizes, colors, featured, description], i) => ({
      name, slug: slugify(name), description, brand, price, comparePrice, stock,
      images: images.map((id) => img(id)), category: catId[cat], sizes, colors, featured,
      tags: [cat.toLowerCase(), brand.toLowerCase()],
      createdAt: new Date(Date.now() - (PRODUCTS.length - i) * 3600 * 1000),
    }))
  );
  const P = Object.fromEntries(products.map((p) => [p.name, p]));

  console.log('Creating addresses, orders & reviews…');
  const addr = await Address.create({
    user: aarav._id, label: 'Home', fullName: 'Aarav Sharma', phone: '9876543210',
    line1: '42, 3rd Cross, Indiranagar', line2: 'Near Metro Station', city: 'Bengaluru', state: 'Karnataka',
    postalCode: '560038', country: 'India', isDefault: true,
  });
  await Address.create({
    user: meera._id, label: 'Home', fullName: 'Meera Iyer', phone: '9123456780',
    line1: '7 Marine Drive', city: 'Mumbai', state: 'Maharashtra', postalCode: '400002', country: 'India', isDefault: true,
  });

  const mkOrder = async (user, address, lines, status, daysAgo, paymentMethod = 'mock_card') => {
    const items = lines.map(([p, qty, size = '', color = '']) => ({
      product: p._id, name: p.name, slug: p.slug, image: p.images[0], price: p.price, quantity: qty,
      size: size || p.sizes[0] || '', color: color || p.colors[0] || '',
    }));
    const flow = ['Placed', 'Confirmed', 'Shipped', 'Delivered'];
    const created = new Date(Date.now() - daysAgo * 86400000);
    const history = status === 'Cancelled'
      ? [{ status: 'Placed', at: created }, { status: 'Cancelled', note: 'Cancelled by customer', at: created }]
      : flow.slice(0, flow.indexOf(status) + 1).map((s, k) => ({ status: s, at: new Date(created.getTime() + k * 86400000) }));
    const paid = status !== 'Cancelled' && (paymentMethod === 'mock_card' || status === 'Delivered');
    for (const it of items) await Product.updateOne({ _id: it.product }, { $inc: { sold: it.quantity } });
    return Order.create({
      orderNumber: `NST-SEED${String(Math.floor(Math.random() * 1e6)).padStart(6, '0')}`,
      user: user._id, items,
      shippingAddress: { fullName: address.fullName, phone: address.phone, line1: address.line1, line2: address.line2, city: address.city, state: address.state, postalCode: address.postalCode, country: address.country },
      ...calcTotals(items.reduce((s, i) => s + i.price * i.quantity, 0)),
      paymentMethod, paymentStatus: status === 'Cancelled' ? 'Refunded' : paid ? 'Paid' : 'Pending',
      paymentRef: paid ? `MOCK-SEED${Math.floor(Math.random() * 1e5)}` : undefined,
      orderStatus: status, statusHistory: history, createdAt: created,
    });
  };

  const meeraAddr = await Address.findOne({ user: meera._id });
  await mkOrder(aarav, addr, [[P['Midnight Knit Runner'], 1, '9', 'Black'], [P['Essential Cotton Tee'], 2, 'M', 'White']], 'Delivered', 12);
  await mkOrder(aarav, addr, [[P['Studio Wireless Headphones'], 1]], 'Shipped', 3);
  await mkOrder(aarav, addr, [[P['Minimal Analog Watch'], 1]], 'Placed', 0, 'cod');
  await mkOrder(meera, meeraAddr, [[P['Hydrating Face Serum'], 2], [P['Structured Tote'], 1]], 'Delivered', 9);
  await mkOrder(meera, meeraAddr, [[P['Moto Leather Jacket'], 1, 'S', 'Black']], 'Confirmed', 1);
  await mkOrder(meera, meeraAddr, [[P['Round Acetate Sunglasses'], 1]], 'Cancelled', 6);
  await mkOrder(meera, meeraAddr, [[P['Commuter Backpack 22L'], 1], [P['Court Classic Low'], 1, '7', 'White']], 'Delivered', 5);

  const reviews = [
    [aarav, 'Midnight Knit Runner', 5, 'Super comfortable from day one. True to size.'],
    [aarav, 'Essential Cotton Tee', 4, 'Great fabric, slightly roomy fit. Bought two more.'],
    [meera, 'Hydrating Face Serum', 5, 'My skin feels so much softer. No fragrance, which I love.'],
    [meera, 'Structured Tote', 4, 'Holds my 14" laptop easily. Strap could be longer.'],
    [meera, 'Commuter Backpack 22L', 5, 'Survived a monsoon commute. Laptop stayed dry!'],
    [meera, 'Court Classic Low', 4, 'Clean look, goes with everything.'],
  ];
  for (const [u, name, rating, comment] of reviews) {
    await Review.create({ user: u._id, product: P[name]._id, rating, comment });
    const all = await Review.find({ product: P[name]._id });
    await Product.updateOne({ _id: P[name]._id }, { rating: all.reduce((s, r) => s + r.rating, 0) / all.length, numReviews: all.length });
  }

  await Wishlist.create({ user: aarav._id, products: [P['Moto Leather Jacket']._id, P['Retro Instant Camera']._id] });
  await Cart.create({ user: aarav._id, items: [{ product: P['Commuter Backpack 22L']._id, quantity: 1, color: 'Charcoal' }] });

  console.log('\nSeed complete ✔');
  console.log('  Admin:    admin@nestly.dev / Admin@123');
  console.log('  Customer: aarav@nestly.dev / Customer@123');
  console.log('  Customer: meera@nestly.dev / Customer@123');
  console.log(`  Admin id: ${admin._id}`);
  await mongoose.disconnect();
}

run().catch(async (err) => {
  console.error(err);
  await mongoose.disconnect();
  process.exit(1);
});
