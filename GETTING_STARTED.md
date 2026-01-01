# Getting Started with E-Commerce Backend

Welcome! This guide will help you get up and running quickly.

## 📋 Quick Overview

This is a **production-ready E-Commerce backend** built with:
- **NestJS** - Progressive Node.js framework
- **PostgreSQL** - Robust relational database
- **Prisma ORM** - Type-safe database access
- **Supabase** - File storage solution
- **JWT** - Secure authentication

## 🚀 5-Minute Quick Start

### 1. Install Dependencies
```bash
npm install
```

### 2. Setup Environment
```bash
cp .env.example .env
# Edit .env with your database and Supabase credentials
```

### 3. Setup Database
```bash
npm run prisma:generate
npm run prisma:migrate
```

### 4. Start Application
```bash
npm run start:dev
```

### 5. Test It
```bash
curl http://localhost:3000/api/v1/health
```

✅ **Done!** Your backend is running at `http://localhost:3000/api/v1`

## 📚 Documentation Structure

### Essential Reading (in order):
1. **README.md** - Start here for complete overview
2. **INSTALLATION.md** - Detailed setup instructions
3. **API_DOCUMENTATION.md** - All API endpoints reference
4. **DEPLOYMENT.md** - Production deployment guide
5. **PROJECT_SUMMARY.md** - Technical details and architecture

## 🎯 What Can You Do?

### Customer Features
- ✅ Register and login users
- ✅ Browse and search products
- ✅ Manage shopping cart
- ✅ Create and track orders
- ✅ Write product reviews
- ✅ Manage wishlist
- ✅ Apply discount coupons

### Admin Features
- ✅ Manage products and inventory
- ✅ Process orders and refunds
- ✅ View analytics and reports
- ✅ Manage users and permissions
- ✅ Create discount coupons
- ✅ Moderate product reviews
- ✅ Track shipments

## 🔑 First Steps After Installation

### 1. Create Admin User
Use Prisma Studio or create via seed:
```bash
npm run prisma:studio
```

### 2. Test Authentication
```bash
# Register a user
curl -X POST http://localhost:3000/api/v1/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@example.com",
    "password": "Test123!",
    "firstName": "Test",
    "lastName": "User"
  }'
```

### 3. Create Sample Data
- Add categories via API
- Add brands via API
- Add products with images
- Create test orders

### 4. Explore API
Use Postman, Insomnia, or curl to test all endpoints.
See `API_DOCUMENTATION.md` for complete endpoint list.

## 📊 Project Structure

```
ecommerce-backend/
├── src/
│   ├── admin/              # Admin management
│   ├── analytics/          # Sales & analytics
│   ├── auth/               # Authentication
│   ├── brands/             # Brand management
│   ├── carts/              # Shopping cart
│   ├── categories/         # Product categories
│   ├── common/             # Shared utilities
│   ├── coupons/            # Discount coupons
│   ├── inventory/          # Stock management
│   ├── notifications/      # User notifications
│   ├── orders/             # Order processing
│   ├── payments/           # Payment handling
│   ├── products/           # Product catalog
│   ├── reviews/            # Product reviews
│   ├── shipping/           # Shipment tracking
│   ├── users/              # User management
│   ├── wishlist/           # User wishlist
│   ├── prisma/             # Database service
│   └── main.ts             # Application entry
├── prisma/
│   └── schema.prisma       # Database schema
├── .env.example            # Environment template
├── package.json            # Dependencies
└── Documentation files     # Guides
```

## 🛠️ Common Commands

```bash
# Development
npm run start:dev           # Start with hot reload
npm run start:debug         # Start in debug mode

# Database
npm run prisma:studio       # Open database GUI
npm run prisma:migrate      # Run migrations
npm run prisma:generate     # Generate Prisma Client

# Production
npm run build               # Build application
npm run start:prod          # Start production server

# Code Quality
npm run lint                # Run linter
npm run format              # Format code
```

## 🔐 Default Credentials

No default users are created. You must:
1. Register via API, or
2. Create admin user via Prisma Studio, or
3. Use seed script (see INSTALLATION.md)

## 📡 API Endpoints Overview

### Public Endpoints (No Auth)
- `POST /auth/register` - Register new user
- `POST /auth/login` - Login
- `GET /products` - Browse products
- `GET /categories` - View categories
- `GET /brands` - View brands

### Customer Endpoints (Auth Required)
- `GET /cart` - View cart
- `POST /orders` - Create order
- `GET /orders/my-orders` - View orders
- `POST /reviews` - Write review
- `GET /wishlist` - View wishlist

### Admin Endpoints (Admin Only)
- `GET /admin/dashboard` - Dashboard stats
- `POST /products` - Create product
- `PUT /orders/:id/status` - Update order
- `GET /analytics/sales` - Sales reports
- `POST /coupons` - Create coupon

**See API_DOCUMENTATION.md for complete list**

## 🎓 Key Concepts

### Authentication Flow
1. User registers → Receives access & refresh tokens
2. Access token expires (15 min) → Use refresh token
3. Refresh token rotates on each use
4. Logout invalidates refresh token

### Order Flow
1. User adds items to cart
2. Cart validates stock availability
3. User proceeds to checkout
4. Order created with PENDING status
5. Payment processed → Order CONFIRMED
6. Admin processes → Order PROCESSING
7. Admin ships → Order SHIPPED
8. Order delivered → Order DELIVERED

### Inventory Management
- **Quantity**: Total stock
- **Reserved**: Stock held for pending orders
- **Available**: Quantity - Reserved
- Stock adjustments: add, subtract, set

### Role-Based Access
- **CUSTOMER**: Standard user access
- **ADMIN**: Product & order management
- **SUPER_ADMIN**: Full system access including user roles

## 🐛 Troubleshooting

### Server won't start
- Check `.env` file exists and is configured
- Verify PostgreSQL is running
- Check port 3000 is available

### Database connection error
- Verify `DATABASE_URL` in `.env`
- Test PostgreSQL connection
- Check database exists

### Prisma errors
```bash
npm run prisma:generate
npm run prisma:migrate
```

### Module not found
```bash
rm -rf node_modules package-lock.json
npm install
```

## 📞 Need Help?

1. Check relevant documentation file
2. Review code comments
3. Check error logs
4. Verify environment variables
5. Test database connection

## 🎯 Next Steps

### For Development
1. ✅ Read API_DOCUMENTATION.md
2. ✅ Test endpoints with Postman
3. ✅ Create sample data
4. ✅ Integrate with frontend

### For Production
1. ✅ Read DEPLOYMENT.md
2. ✅ Update environment variables
3. ✅ Setup SSL certificates
4. ✅ Configure monitoring
5. ✅ Setup backups

## 💡 Tips

- Use **Prisma Studio** to view/edit database data
- Use **Postman Collections** to organize API tests
- Enable **debug logs** during development
- Use **git branches** for features
- Keep **secrets secure** in production

## ✨ Features Highlights

### Security
- JWT authentication with refresh tokens
- Password hashing with bcrypt
- Role-based access control
- Input validation on all endpoints
- Rate limiting protection

### Performance
- Database indexing for fast queries
- Pagination on list endpoints
- Efficient Prisma queries
- Connection pooling ready

### Developer Experience
- TypeScript for type safety
- Clean modular architecture
- Comprehensive error messages
- Detailed API documentation
- Git history with clear commits

## 🎉 You're Ready!

You now have a complete, production-ready E-Commerce backend with:
- ✅ 16 functional modules
- ✅ 100+ API endpoints
- ✅ Secure authentication
- ✅ Complete order flow
- ✅ Admin dashboard
- ✅ Analytics & reports
- ✅ File upload support
- ✅ Comprehensive documentation

**Happy coding!** 🚀

---

**Questions?** Check the documentation files or review the code comments.
