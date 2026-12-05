# Nestly — Full-Stack E-Commerce Platform

Capstone project (Project 3 — **E-Commerce Platform**). Customers browse a catalogue, manage a cart and wishlist, check out with a **simulated payment**, and track orders. Admins manage products, categories, inventory, orders and users from a dashboard.

> Payments are mocked for the demo. No card data is ever collected or stored.

## Live demo

| | URL |
|---|---|
| **Store** | https://devoted-generosity-production-67056dbb.up.railway.app |
| **API** | https://backendcapstone-production-cc93cbe7.up.railway.app/api ([health](https://backendcapstone-production-cc93cbe7.up.railway.app/api/health)) |

Hosted on Railway (MongoDB + API + static store). Sign in with the [demo accounts](#demo-accounts) below.

---

## Features

**Customer**
- Register / login / logout, JWT sessions, forgot & reset password, change password, profile editing
- Product catalogue with search, category & price filters, in-stock filter, sorting and pagination
- Product details: image gallery, size/colour variants, stock status, ratings & reviews (only after delivery)
- Cart persisted in MongoDB (quantity controls, stock checks, free-shipping progress, GST)
- Wishlist persisted in MongoDB
- Saved addresses (CRUD, default address)
- Checkout → stock reserved atomically → mock card payment (success / failure / retry) or Cash on Delivery
- Order history, order tracking timeline (Placed → Confirmed → Shipped → Delivered), cancel before shipping (auto-restock + refund status)

**Admin**
- Dashboard: paid revenue, orders by status, 14-day order value chart, low-stock alerts, top sellers, recent orders
- Products: create / edit / delete, drafts, featured flag, images, variants, stock; search & filters
- Categories: CRUD (delete blocked while products use it)
- Orders: filter & search, forward-only status workflow, cancel with restock
- Users: promote/demote role, deactivate/reactivate accounts

**Quality**
- Role-based authorization enforced **on the API** (`protect` + `authorize('admin')` middleware), plus route guards in the UI
- Validation on both sides (zod on the server, matching rules in forms), consistent JSON errors, centralised error handler
- Loading skeletons, empty states, toasts, confirmation dialogs before destructive actions, 404 page, responsive layout

## Tech stack

| Layer | Tech |
|---|---|
| Frontend | React 19, Vite, React Router 7, Tailwind CSS 4, Axios, react-hot-toast, lucide-react |
| Backend | Node.js, Express 5, Mongoose 9, zod, JWT (jsonwebtoken), bcryptjs, morgan, cors |
| Database | MongoDB (local or Atlas) |

Design direction inspired by editorial e-commerce shots on Dribbble (cream canvas, bold display type, single accent colour, rounded cards). Product photos from Unsplash.

## Project structure

```
ecommerce-capstone/
├── client/                 React app
│   └── src/
│       ├── components/     Navbar, Footer, ProductCard, ui (Field, Badge, ConfirmDialog…), OrderTimeline…
│       ├── context/        AuthContext, ShopContext (cart + wishlist)
│       ├── hooks/          useApi
│       ├── layouts/        MainLayout, AccountLayout, AdminLayout
│       ├── pages/          Home, Shop, ProductDetail, Cart, Checkout, Payment, auth/, account/, admin/
│       ├── services/       api.js (axios + JWT interceptor)
│       └── utils/          formatting & validators
└── server/                 Express API
    └── src/
        ├── config/         db.js
        ├── controllers/    auth, address, category, product, cart, wishlist, order, admin
        ├── middleware/     auth (protect/authorize), validate, error
        ├── models/         User, Address, Category, Product, Cart, Wishlist, Order, Review
        ├── routes/         index.js (all endpoints)
        ├── utils/          ApiError, helpers, seed.js
        └── validators/     zod schemas
```

## Getting started (local)

Prerequisites: Node.js 20+, MongoDB running locally (or a MongoDB Atlas connection string).

```bash
# 1. API
cd server
npm install
cp .env.example .env        # then set JWT_SECRET (and MONGO_URI if not local)
npm run seed                # ⚠ wipes and reloads demo data in that database
npm run dev                 # http://localhost:5000

# 2. Client (new terminal)
cd client
npm install
npm run dev                 # http://localhost:5173  (proxies /api → :5000)
```

### Environment variables

`server/.env`

| Name | Example | Purpose |
|---|---|---|
| `PORT` | `5000` | API port |
| `MONGO_URI` | `mongodb://127.0.0.1:27017/nestly` | MongoDB connection |
| `JWT_SECRET` | *(long random string)* | Signs access tokens |
| `JWT_EXPIRES_IN` | `7d` | Token lifetime |
| `CLIENT_URL` | `http://localhost:5173` | CORS origin(s), comma-separated; also used in reset links |
| `NODE_ENV` | `development` | In development the reset link is returned in the API response (no email service) |
| `STORE_TZ` | `Asia/Kolkata` | Optional, timezone for dashboard day buckets |

`client/.env`

| Name | Example | Purpose |
|---|---|---|
| `VITE_API_URL` | `https://your-api.onrender.com/api` | Only needed in production; leave empty locally |

Never commit `.env` files — they are git-ignored.

## Demo accounts

| Role | Email | Password |
|---|---|---|
| Admin | `admin@nestly.dev` | `Admin@123` |
| Customer | `aarav@nestly.dev` | `Customer@123` |
| Customer | `meera@nestly.dev` | `Customer@123` |

The login page has "Fill Customer / Fill Admin" buttons. Seed data: 6 categories, 24 products, 7 orders in different states, reviews, a wishlist and a cart.

## Demo walkthrough

1. Sign in as **Aarav** → browse **Shop**, filter by category/price, open a product.
2. Pick a size → **Add to cart** → adjust quantity in **Cart** → **Checkout**.
3. Choose address → *Card (test mode)* → **Continue to payment** → try *Simulate failed payment*, then *successful*.
4. See **Order confirmed** → **Track order**.
5. Log out, sign in as **Admin** → **Orders** → open the order → Mark confirmed → shipped → delivered.
6. Back as Aarav → order shows *Delivered* → **Write a review** on the product.
7. Admin → **Products** → add/edit/delete a product; **Categories**; **Customers** (deactivate a user → they can no longer log in).

## Database models

| Model | Key fields |
|---|---|
| **User** | name, email (unique), password (bcrypt hash, `select:false`), role `customer`/`admin`, phone, isActive, resetPasswordToken (sha256), resetPasswordExpires |
| **Address** | user → User, label, fullName, phone, line1, line2, city, state, postalCode, country, isDefault |
| **Category** | name (unique), slug (unique), description, image |
| **Product** | name, slug (unique), description, brand, price, comparePrice, images[], category → Category, stock, sizes[], colors[], tags[], status `active`/`draft`, featured, rating, numReviews, sold |
| **Cart** | user → User (unique), items[{ product → Product, quantity, size, color }] |
| **Wishlist** | user → User (unique), products[] → Product |
| **Order** | orderNumber (unique), user → User, items[] *(snapshot: name, price, image, qty, size, color)*, shippingAddress *(snapshot)*, subtotal, shipping, tax, total, paymentMethod `mock_card`/`cod`, paymentStatus `Pending/Paid/Failed/Refunded`, paymentRef, orderStatus `Placed/Confirmed/Shipped/Delivered/Cancelled`, statusHistory[] |
| **Review** | user → User, product → Product, rating 1–5, comment — unique on (user, product) |

Relationships: User 1–N Address/Order/Review · User 1–1 Cart/Wishlist · Category 1–N Product · Product 1–N Review.

Business rules: shipping free above ₹999 (else ₹79), GST 18%, max 20 of one item, stock reserved with conditional atomic updates (`stock >= qty`) and rolled back on failure.

## API endpoints

Base URL: `/api`. 🔒 = needs `Authorization: Bearer <token>` · 👑 = admin only. All responses are JSON `{ success, ... }`; errors are `{ success:false, message, errors? }` with proper status codes (400/401/403/404/409/500).

**Auth**

| Method | Path | |
|---|---|---|
| POST | `/auth/register` | Create customer account → `{ token, user }` |
| POST | `/auth/login` | → `{ token, user }` |
| POST | `/auth/logout` | 🔒 |
| GET | `/auth/me` | 🔒 Current user |
| PUT | `/auth/profile` | 🔒 Update name/phone |
| PUT | `/auth/change-password` | 🔒 |
| POST | `/auth/forgot-password` | Generate reset token (15 min) |
| POST | `/auth/reset-password/:token` | Set new password |

**Catalogue**

| Method | Path | |
|---|---|---|
| GET | `/categories` | List with product counts |
| GET | `/categories/:slug` | |
| POST/PUT/DELETE | `/categories[/:id]` | 👑 |
| GET | `/products` | `?q&category&minPrice&maxPrice&inStock&featured&sort&page&limit` |
| GET | `/products/:slug` | Detail + related products |
| GET | `/products/admin/all` | 👑 Includes drafts, `?lowStock=true` |
| GET | `/products/admin/:id` | 👑 |
| POST | `/products` | 👑 Create |
| PUT | `/products/:id` | 👑 Update |
| DELETE | `/products/:id` | 👑 Delete (also removes from carts/wishlists) |
| GET | `/products/:id/reviews` | |
| POST | `/products/:id/reviews` | 🔒 Create/update own review (must have a delivered order) |
| DELETE | `/products/:id/reviews/:reviewId` | 🔒 Author or admin |

**Cart, wishlist, addresses**

| Method | Path | |
|---|---|---|
| GET | `/cart` | 🔒 Cart with totals |
| POST | `/cart/items` | 🔒 `{ productId, quantity, size, color }` |
| PATCH | `/cart/items/:itemId` | 🔒 `{ quantity }` |
| DELETE | `/cart/items/:itemId` | 🔒 |
| DELETE | `/cart` | 🔒 Clear |
| GET | `/wishlist` | 🔒 |
| POST / DELETE | `/wishlist/:productId` | 🔒 Add / remove |
| GET / POST | `/addresses` | 🔒 |
| PUT / DELETE | `/addresses/:id` | 🔒 Owner only |

**Orders**

| Method | Path | |
|---|---|---|
| POST | `/orders` | 🔒 `{ addressId, paymentMethod }` — creates order from cart, reserves stock |
| POST | `/orders/:id/pay` | 🔒 Mock payment `{ outcome: "success" \| "failure" }` |
| GET | `/orders/mine` | 🔒 Own orders (paginated) |
| GET | `/orders/:id` | 🔒 Owner or admin (others get 404) |
| PATCH | `/orders/:id/cancel` | 🔒 Owner, only Placed/Confirmed |
| GET | `/orders` | 👑 All orders `?status&q&page` |
| PATCH | `/orders/:id/status` | 👑 `{ status, note }` — forward-only transitions |

**Admin**

| Method | Path | |
|---|---|---|
| GET | `/admin/stats` | 👑 Dashboard metrics |
| GET | `/admin/users` | 👑 `?q&role&page` |
| PATCH | `/admin/users/:id` | 👑 `{ role?, isActive? }` (cannot change self) |

`GET /api/health` → `{ status: "ok" }`.

## Deployment

**Current setup (Railway):** one project with three services. The MongoDB service; the API with root `/server` and variables `MONGO_URI=${{MongoDB.MONGO_URL}}`, `JWT_SECRET=${{secret(64)}}`, `JWT_EXPIRES_IN`, `NODE_ENV=production`, `STORE_TZ` and `CLIENT_URL` set to the store URL; and the store with root `/client` and `VITE_API_URL=https://${{<api service>.RAILWAY_PUBLIC_DOMAIN}}/api`. Demo data is loaded with `node src/utils/seed.js` from the API service's console.

Other hosts:

- **Database:** create a free MongoDB Atlas cluster → copy the connection string into `MONGO_URI`.
- **API (Render/Railway):** root `server`, build `npm install`, start `npm start`, set the env vars above (`CLIENT_URL` = your frontend URL, `NODE_ENV=production`). Run `npm run seed` once from a shell to load demo data.
- **Client (Vercel/Netlify):** root `client`, build `npm run build`, output `dist`, set `VITE_API_URL` to the API URL + `/api`. Add a SPA rewrite (all routes → `/index.html`).

## Security notes

- Passwords hashed with bcrypt (12 rounds); never returned by the API.
- JWT verified on every protected request; deactivated users are rejected.
- Admin routes check role server-side; customers can only read/modify their own orders, addresses, cart and reviews.
- Reset tokens are stored hashed and expire after 15 minutes.
- Secrets live in environment variables only.
