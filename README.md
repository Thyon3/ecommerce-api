# E-Commerce Backend API

A complete, production-ready E-Commerce backend built with NestJS, PostgreSQL, Prisma ORM, and Supabase Storage..

## 🚀 Features ✨

### Customer Features
- **Authentication & Account Management**
  - User registration and login with JWT tokens
  - Refresh token rotation
  - Password reset and email verification
  - Profile management
  - Address management
  - Account settings

- **Product Browsing**
  - Product listing with pagination and filters
  - Search by name, category, brand
  - Filter by price, rating, availability
  - Product reviews and ratings
  - Product comparisons

- **Shopping Cart & Wishlist**
  - Persistent cart per user
  - Add/remove/update cart items
  - Wishlist management
  - Cart sharing

- **Order Management**
  - Complete checkout flow
  - Order tracking
  - Order history
  - Order cancellation
  - Order reordering

- **Reviews & Ratings**
  - Product reviews with ratings (1-5 stars)
  - Verified purchase badges
  - Review moderation

### Admin Features
- **Dashboard & Analytics**
  - Sales analytics and revenue reports
  - Top-selling products
  - Customer analytics
  - Inventory insights

- **Product Management**
  - CRUD operations for products
  - Image upload via Supabase Storage
  - Product variants (size, color, SKU)
  - Category and brand management

- **Inventory Management**
  - Stock tracking and adjustments
  - Low stock alerts
  - SKU management

- **Order Management**
  - View and manage all orders
  - Update order status
  - Process refunds

- **User Management**
  - View all users
  - Block/unblock users
  - Role management (Admin, Super Admin)

- **Coupons & Discounts**
  - Percentage and fixed amount coupons
  - Usage limits and expiration
  - User-specific coupons

## 🛠️ Tech Stack

- **Framework**: NestJS 10.x
- **Language**: TypeScript
- **Database**: PostgreSQL
- **ORM**: Prisma
- **File Storage**: Supabase Storage
- **Authentication**: JWT (Access & Refresh Tokens)
- **Validation**: class-validator & class-transformer
- **Security**: Helmet, CORS, Rate Limiting, bcrypt

## 📋 Prerequisites

- Node.js >= 18.x
- PostgreSQL >= 14.x
- npm or yarn
- Supabase account (for file storage)

## ⚙️ Installation

1. **Clone the repository**
```bash
git clone <repository-url>
cd ecommerce-backend
```

2. **Install dependencies**
```bash
npm install
```

3. **Set up environment variables**
```bash
cp .env.example .env
```

Edit `.env` file with your configuration:
```env
# Application
NODE_ENV=development
PORT=3000
API_PREFIX=api/v1

# Database
DATABASE_URL="postgresql://user:password@localhost:5432/ecommerce?schema=public"

# JWT
JWT_ACCESS_SECRET=your-access-token-secret-change-this
JWT_ACCESS_EXPIRATION=15m
JWT_REFRESH_SECRET=your-refresh-token-secret-change-this
JWT_REFRESH_EXPIRATION=7d

# Supabase Storage
SUPABASE_URL=your-supabase-url
SUPABASE_KEY=your-supabase-anon-key
SUPABASE_STORAGE_BUCKET=ecommerce-images

# Frontend URL (for CORS)
FRONTEND_URL=http://localhost:3001
```

4. **Set up the database**
```bash
# Generate Prisma Client
npm run prisma:generate

# Run migrations
npm run prisma:migrate

# (Optional) Seed database
npm run prisma:seed
```

5. **Start the application**
```bash
# Development mode
npm run start:dev

# Production mode
npm run build
npm run start:prod
```

The API will be available at `http://localhost:3000/api/v1`

## 📚 API Documentation

### Authentication Endpoints

#### Register
```http
POST /api/v1/auth/register
Content-Type: application/json

{
  "email": "user@example.com",
  "password": "Password123!",
  "firstName": "John",
  "lastName": "Doe",
  "phone": "+1234567890"
}
```

#### Login
```http
POST /api/v1/auth/login
Content-Type: application/json

{
  "email": "user@example.com",
  "password": "Password123!"
}
```

#### Refresh Token
```http
POST /api/v1/auth/refresh
Authorization: Bearer <refresh_token>
Content-Type: application/json

{
  "refreshToken": "<refresh_token>"
}
```

#### Get Current User
```http
GET /api/v1/auth/me
Authorization: Bearer <access_token>
```

### Product Endpoints

#### Get All Products
```http
GET /api/v1/products?page=1&limit=10&search=shirt&categoryId=<uuid>&minPrice=10&maxPrice=100
```

#### Get Product by ID
```http
GET /api/v1/products/:id
```

#### Get Product by Slug
```http
GET /api/v1/products/slug/:slug
```

#### Create Product (Admin)
```http
POST /api/v1/products
Authorization: Bearer <admin_token>
Content-Type: application/json

{
  "name": "Product Name",
  "description": "Product description",
  "price": 29.99,
  "sku": "PROD-001",
  "categoryId": "<category_uuid>",
  "brandId": "<brand_uuid>"
}
```

#### Upload Product Images (Admin)
```http
POST /api/v1/products/:id/images
Authorization: Bearer <admin_token>
Content-Type: multipart/form-data

images: [file1, file2, ...]
```

### Cart Endpoints

#### Get Cart
```http
GET /api/v1/cart
Authorization: Bearer <access_token>
```

#### Add to Cart
```http
POST /api/v1/cart/items
Authorization: Bearer <access_token>
Content-Type: application/json

{
  "productId": "<product_uuid>",
  "quantity": 2
}
```

#### Update Cart Item
```http
PUT /api/v1/cart/items/:id
Authorization: Bearer <access_token>
Content-Type: application/json

{
  "quantity": 3
}
```

#### Remove from Cart
```http
DELETE /api/v1/cart/items/:id
Authorization: Bearer <access_token>
```

### Order Endpoints

#### Create Order
```http
POST /api/v1/orders
Authorization: Bearer <access_token>
Content-Type: application/json

{
  "addressId": "<address_uuid>",
  "couponCode": "SAVE10",
  "shippingCost": 5.99,
  "tax": 2.50
}
```

#### Get User Orders
```http
GET /api/v1/orders/my-orders?page=1&limit=10&status=DELIVERED
Authorization: Bearer <access_token>
```

#### Get Order Details
```http
GET /api/v1/orders/:id
Authorization: Bearer <access_token>
```

#### Cancel Order
```http
PUT /api/v1/orders/:id/cancel
Authorization: Bearer <access_token>
```

### Admin Endpoints

#### Dashboard Statistics
```http
GET /api/v1/admin/dashboard
Authorization: Bearer <admin_token>
```

#### Get All Orders (Admin)
```http
GET /api/v1/orders?page=1&limit=10&status=PENDING
Authorization: Bearer <admin_token>
```

#### Update Order Status (Admin)
```http
PUT /api/v1/orders/:id/status
Authorization: Bearer <admin_token>
Content-Type: application/json

{
  "status": "PROCESSING"
}
```

#### Get Sales Analytics (Admin)
```http
GET /api/v1/analytics/sales?startDate=2024-01-01&endDate=2024-12-31
Authorization: Bearer <admin_token>
```

#### Get Top Selling Products (Admin)
```http
GET /api/v1/analytics/products/top-selling?limit=10
Authorization: Bearer <admin_token>
```

## 🔒 Security Features

- Password hashing with bcrypt (10 salt rounds)
- JWT-based authentication with access and refresh tokens
- Role-based access control (RBAC)
- Rate limiting on API endpoints
- Input validation on all endpoints
- CORS protection
- Helmet security headers
- SQL injection prevention via Prisma ORM

## 📦 Database Schema

The application uses the following main entities:

- **User**: Customer and admin accounts
- **Product**: Product catalog
- **Category**: Hierarchical product categories
- **Brand**: Product brands
- **Inventory**: Stock management
- **Cart**: Shopping cart
- **Order**: Customer orders
- **OrderItem**: Order line items
- **Payment**: Payment transactions
- **Shipment**: Shipping information
- **Review**: Product reviews
- **Coupon**: Discount coupons
- **Address**: Shipping addresses
- **Wishlist**: Customer wishlists
- **Notification**: User notifications

## 🚦 Order Status Flow

```
PENDING → CONFIRMED → PROCESSING → SHIPPED → DELIVERED
                ↓
            CANCELLED / REFUNDED
```

## 📝 Environment Variables

| Variable | Description | Required |
|----------|-------------|----------|
| `NODE_ENV` | Environment (development/production) | Yes |
| `PORT` | Server port | Yes |
| `DATABASE_URL` | PostgreSQL connection string | Yes |
| `JWT_ACCESS_SECRET` | Secret for access tokens | Yes |
| `JWT_REFRESH_SECRET` | Secret for refresh tokens | Yes |
| `SUPABASE_URL` | Supabase project URL | Yes |
| `SUPABASE_KEY` | Supabase anon key | Yes |
| `SUPABASE_STORAGE_BUCKET` | Storage bucket name | Yes |
| `FRONTEND_URL` | Frontend URL for CORS | Yes |

## 🧪 Testing

```bash
# Unit tests
npm run test

# E2E tests
npm run test:e2e

# Test coverage
npm run test:cov
```

## 📊 Available Scripts

```bash
npm run start          # Start application
npm run start:dev      # Start in development mode
npm run start:prod     # Start in production mode
npm run build          # Build for production
npm run lint           # Lint code
npm run format         # Format code with Prettier
npm run prisma:generate    # Generate Prisma Client
npm run prisma:migrate     # Run database migrations
npm run prisma:studio      # Open Prisma Studio
```

## 🎯 Best Practices Implemented

- Clean architecture with modular design
- SOLID principles
- DTOs for request validation
- Service layer for business logic
- Repository pattern via Prisma
- Global exception handling
- Centralized response formatting
- Pagination for list endpoints
- Soft delete for user accounts
- Transaction support for critical operations
- Inventory reservation during checkout

## 🌐 API Response Format

### Success Response
```json
{
  "success": true,
  "data": { ... },
  "timestamp": "2024-01-01T00:00:00.000Z"
}
```

### Error Response
```json
{
  "success": false,
  "statusCode": 400,
  "timestamp": "2024-01-01T00:00:00.000Z",
  "path": "/api/v1/endpoint",
  "method": "POST",
  "error": "Bad Request",
  "message": "Validation failed"
}
```

## 📄 License

MIT

## 👥 Contributors

Your Name - Initial work

## 🤝 Contributing

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit your changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

## 📧 Contact

For questions or support, please contact: your-email@example.com

---

Built with ❤️ using NestJS
