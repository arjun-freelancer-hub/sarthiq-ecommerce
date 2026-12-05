# Sarthiq E-Commerce

Full-stack MERN e-commerce application with JWT authentication, backend-synced shopping cart, order management, Razorpay online payments & COD, an Admin Panel (`/admin`), and interactive Swagger API documentation (`/api-docs`).

---

## Tech Stack

- **Backend**: Node.js, Express 5, MongoDB + Mongoose, JWT (`jsonwebtoken`), `bcrypt`, Razorpay SDK, Swagger UI (`swagger-ui-express`)
- **Frontend**: React 19, Vite, React Router DOM 7, Context API (`AuthProvider` & `CartProvider`), Razorpay Web Checkout SDK

---

## Project Structure

```text
sarthiq-ecommerce/
├── backend/
│   ├── config/
│   │   ├── db.js              # MongoDB connection
│   │   └── swagger.js         # OpenAPI 3.0 specification
│   ├── controllers/
│   │   ├── cartController.js
│   │   ├── orderController.js
│   │   ├── paymentController.js
│   │   ├── productController.js
│   │   └── usercontroller.js
│   ├── middleware/
│   │   └── auth.js            # isAuthenticated & isAdmin middleware
│   ├── models/
│   │   ├── cartModel.js
│   │   ├── orderModel.js
│   │   ├── paymentModel.js
│   │   ├── productModel.js
│   │   └── userModel.js
│   ├── routes/
│   │   ├── cartRoutes.js
│   │   ├── orderRoutes.js
│   │   ├── paymentRoutes.js
│   │   ├── productRoutes.js
│   │   └── userRoutes.js
│   ├── utils/
│   │   ├── generateToken.js
│   │   ├── razorpay.js
│   │   └── stock.js           # Atomic stock reserve/release helpers
│   ├── .env.example
│   ├── package.json
│   └── server.js
├── frontend/
│   ├── src/
│   │   ├── components/        # Navbar, Footer, Hero, Categories, Featured, BudgetPicks, Offers
│   │   ├── constants/api.js   # Backend endpoint constants
│   │   ├── context/           # authContext.jsx & context.jsx (CartContext)
│   │   ├── pages/             # Products, ProductDetails, Cart, Checkout, Orders, Profile, Admin, Login, Register
│   │   ├── styles/
│   │   ├── utils/razorpay.js  # Razorpay checkout loader & order pricing helpers
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── .env.example
│   ├── index.html
│   └── package.json
├── postman/                   # Postman request collections
└── README.md
```

---

## Environment Setup

### 1. Backend Environment (`backend/.env`)

Copy `backend/.env.example` to `backend/.env` and fill in your credentials:

```env
PORT=8000
MONGO_URI=your_mongodb_connection_string
JWT_SECRET=your_jwt_secret
RAZORPAY_KEY_ID=your_razorpay_test_key_id
RAZORPAY_KEY_SECRET=your_razorpay_test_key_secret
RAZORPAY_WEBHOOK_SECRET=your_razorpay_webhook_secret
```

### 2. Frontend Environment (`frontend/.env`)

Copy `frontend/.env.example` to `frontend/.env`:

```env
VITE_BACKEND_BASE_URL=http://localhost:8000
```

> **Security note**: Never commit `.env` files. Both `backend/.env` and `frontend/.env` are listed in `.gitignore`.

---

## How to Run Locally

### 1. Install Dependencies

```bash
# Backend
cd backend
npm install

# Frontend
cd ../frontend
npm install
```

### 2. Start the Backend Server

```bash
cd backend
npm run dev
```

- Server runs at `http://localhost:8000`
- Health check: `GET http://localhost:8000/`
- **Swagger UI**: `http://localhost:8000/api-docs`
- **OpenAPI JSON**: `http://localhost:8000/api-docs.json`

### 3. Start the Frontend App

In a second terminal:

```bash
cd frontend
npm run dev
```

- Vite dev server runs at `http://localhost:5173` (or the port printed by Vite).

### 4. Production Build & Lint (Frontend)

```bash
cd frontend
npm run lint
npm run build
```

---

## Setting Up an Admin User & Using the Admin Panel

New users register with `role: "user"` by default. To grant admin access:

1. Register a user via `/register` or `POST /api/users/register`.
2. In MongoDB (Compass / Atlas / `mongosh`), update that user's document so `"role": "admin"`.
3. Log out and log back in at `/login` so your JWT token reflects `"role": "admin"`.
4. An **Admin** link will appear in the top navigation bar (or visit `http://localhost:5173/admin`).

### Admin Panel Capabilities (`/admin`)

- **Products Tab**: Create new products (including `stock`, `price`, `offerPrice`, `featured`), edit existing products, and delete products.
- **Delivery & Orders Tab**: Filter orders by status (`Processing`, `Placed`, `Shipped`, `Delivered`, `Cancelled`, `Returned`) and update delivery status. Marking a `COD` order as `Delivered` automatically marks `paymentInfo.status = PAID`, records `deliveredAt` / `paidAt`, and updates the `Payment` status to `SUCCESS`. Marking a `PAID` online order as `Cancelled` triggers a Razorpay refund and restores product stock.
- **Payments Tab**: View all customer payment transactions, filter by status (`SUCCESS`, `PENDING`, `FAILED`, `REFUNDED`), inspect `gatewayOrderId` / `gatewayPaymentId`, and review failure reasons.

---

## API Documentation (Swagger & Endpoint Reference)

Interactive Swagger documentation is available at **`http://localhost:8000/api-docs`**. Use the **Authorize** button in Swagger UI and paste your JWT token (from `/api/users/login`) to test protected endpoints.

| Area | Method & Path | Auth | Description |
| :--- | :--- | :--- | :--- |
| Health | `GET /` | Public | Server health check |
| Docs | `GET /api-docs` | Public | Interactive Swagger UI |
| Docs | `GET /api-docs.json` | Public | Raw OpenAPI 3.0 JSON spec |
| Users | `POST /api/users/register` | Public | Register a new user & return JWT |
| Users | `POST /api/users/login` | Public | Login & return JWT + user profile |
| Users | `GET /api/users/me` | Bearer | Get current user profile |
| Users | `PUT /api/users/me` | Bearer | Update `name`, `phone`, `address` |
| Products | `GET /api/products` | Public | List all products |
| Products | `GET /api/products/featured` | Public | List featured products |
| Products | `GET /api/products/:id` | Public | Get single product |
| Products | `POST /api/product` | Admin | Create product |
| Products | `PUT /api/products/:id` | Admin | Update product |
| Products | `DELETE /api/products/:id` | Admin | Delete product |
| Cart | `POST /api/cart/add` | Bearer | Add item to cart or wishlist |
| Cart | `GET /api/cart/details?isWishlisted=false` | Bearer | Fetch cart or wishlist items |
| Cart | `PATCH /api/cart/:itemId` | Bearer | Update cart item quantity |
| Cart | `DELETE /api/cart/:itemId` | Bearer | Remove item from cart |
| Cart | `DELETE /api/cart/clear` | Bearer | Clear active cart items |
| Orders | `POST /api/order/new` | Bearer | Create order (COD reserves stock immediately) |
| Orders | `GET /api/order/mine` | Bearer | List current user's orders |
| Orders | `GET /api/order/:id` | Bearer | Get order by ID (owner/admin) |
| Orders | `PATCH /api/order/:id/cancel` | Bearer | Cancel order, refund if paid, restore stock |
| Orders | `GET /api/order/admin/all` | Admin | List all orders across all users |
| Orders | `PATCH /api/order/admin/:id/status` | Admin | Update delivery status |
| Payments | `GET /api/payment/key` | Bearer | Get public Razorpay Key ID |
| Payments | `POST /api/payment/create` | Bearer | Create Razorpay order for unpaid online order |
| Payments | `POST /api/payment/verify` | Bearer | Verify HMAC signature, mark `PAID`, reserve stock |
| Payments | `POST /api/payment/fail` | Bearer | Record failed payment attempt |
| Payments | `GET /api/payment/mine` | Bearer | List current user's payments |
| Payments | `GET /api/payment/order/:orderId` | Bearer | Get payments for an order |
| Payments | `POST /api/payment/webhook` | Razorpay Sig | Handle `payment.captured` & `payment.failed` |

---

## Testing Plan

### 1. Automated Static & Unit Checks

```bash
# Frontend lint and production build
cd frontend && npm run lint && npm run build

# Backend syntax verification
cd backend && node --check server.js config/db.js config/swagger.js middleware/auth.js controllers/*.js routes/*.js utils/*.js
```

### 2. End-to-End Functional Test Cases

1. **Authentication & Profile**
   - Register a new user at `/register`; verify auto-login and redirect.
   - Logout via Navbar, then log back in at `/login` with uppercase/mixed-case email; verify JWT token is stored and `Hi, <Name>` appears.
   - Open `/profile`, save phone and delivery address, refresh, and confirm persistence via `GET /api/users/me`.
   - Test accessing protected APIs with an invalid/expired token -> verify `401 Invalid or expired token`.

2. **Catalog, Search & Cart Sync**
   - Use Navbar search and Category cards on `/` -> verify `/products` filters via query parameters (`?search=...`, `?category=...`).
   - Add products while logged out (stored in `localStorage`), log in, and confirm guest items merge into `/api/cart/details`.
   - Update quantities (`+` / `-`) and remove items in `/cart`; refresh and verify persistence.

3. **COD Checkout & Delivery Lifecycle**
   - Go to `/checkout` -> fill shipping info -> select **Cash on Delivery (COD)** -> place order.
   - Verify cart clears, `/orders` displays `COD · PENDING`, and product stock decreases in MongoDB.
   - As Admin in `/admin` -> **Delivery & Orders**, change order status to `Shipped` and then `Delivered`.
   - Verify `deliveredAt` is set and COD payment status transitions to `PAID` / `SUCCESS`.

4. **Razorpay Online Payment (Test Mode)**
   - Ensure ordered products have `stock >= quantity`.
   - Go to `/checkout` -> select `UPI` or `CARD` -> click **Proceed to Pay**.
   - Verify Razorpay Checkout modal opens (`POST /api/payment/create`).
   - **Failure / Retry test**: Dismiss the modal or trigger a payment failure in Razorpay Test Mode -> confirm `/api/payment/fail` records `FAILED` and **Retry Payment** / **Pay Now** works from `/checkout` or `/orders` without creating duplicate orders.
   - **Success test**: Complete payment in Razorpay Test Mode -> confirm `/api/payment/verify` succeeds, `gatewayPaymentId` is saved, order becomes `Placed` / `PAID`, stock decreases, and cart clears.

5. **Order Cancellation & Refund**
   - Cancel a `PAID` online order from `/orders` (or as Admin in `/admin`).
   - Verify Razorpay refund is initiated, order/payment status becomes `REFUNDED` / `Cancelled`, and stock is restored.

6. **Admin Access Control**
   - Attempt to call `POST /api/product`, `GET /api/order/admin/all`, or `GET /api/payment/admin/all` with a standard `"user"` token -> verify `403 Admin access required`.
   - Repeat with an `"admin"` token via `/admin` UI or `/api-docs` -> verify product CRUD, delivery updates, and payment listing all succeed.
