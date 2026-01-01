# Installation Guide

Quick start guide to get the E-Commerce Backend running locally.

## Prerequisites

Before you begin, ensure you have the following installed:

- **Node.js** >= 18.x ([Download](https://nodejs.org/))
- **npm** or **yarn** (comes with Node.js)
- **PostgreSQL** >= 14.x ([Download](https://www.postgresql.org/download/))
- **Git** ([Download](https://git-scm.com/))
- **Supabase Account** (free tier available at [supabase.com](https://supabase.com))

## Step-by-Step Installation

### 1. Clone the Repository

```bash
git clone <your-repository-url>
cd ecommerce-backend
```

### 2. Install Dependencies

```bash
npm install
```

This will install all required packages including:
- NestJS framework
- Prisma ORM
- Passport & JWT
- Validation libraries
- And more...

### 3. Setup PostgreSQL Database

#### Option A: Local PostgreSQL

**Create Database:**
```bash
# Connect to PostgreSQL
psql -U postgres

# Create database
CREATE DATABASE ecommerce;

# Create user (optional)
CREATE USER ecommerce_user WITH PASSWORD 'your_password';
GRANT ALL PRIVILEGES ON DATABASE ecommerce TO ecommerce_user;

# Exit
\q
```

#### Option B: Use Docker

```bash
docker run --name ecommerce-postgres \
  -e POSTGRES_DB=ecommerce \
  -e POSTGRES_USER=ecommerce_user \
  -e POSTGRES_PASSWORD=your_password \
  -p 5432:5432 \
  -d postgres:14-alpine
```

### 4. Setup Supabase Storage

1. **Create Supabase Project**
   - Go to [supabase.com](https://supabase.com)
   - Create a new project
   - Wait for setup to complete

2. **Create Storage Bucket**
   - Navigate to Storage in Supabase dashboard
   - Create new bucket named `ecommerce-images`
   - Set it as public bucket
   - Configure CORS if needed

3. **Get API Keys**
   - Go to Project Settings > API
   - Copy the `URL` and `anon/public` key

### 5. Configure Environment Variables

```bash
# Copy example env file
cp .env.example .env
```

**Edit `.env` file:**

```env
# Application
NODE_ENV=development
PORT=3000
API_PREFIX=api/v1

# Database - Update with your credentials
DATABASE_URL="postgresql://ecommerce_user:your_password@localhost:5432/ecommerce?schema=public"

# JWT Secrets - Generate strong random strings
JWT_ACCESS_SECRET=your-super-secret-access-token-min-32-chars-long
JWT_ACCESS_EXPIRATION=15m
JWT_REFRESH_SECRET=your-super-secret-refresh-token-min-32-chars-long
JWT_REFRESH_EXPIRATION=7d

# Supabase - Use your Supabase project credentials
SUPABASE_URL=https://your-project-id.supabase.co
SUPABASE_KEY=your-supabase-anon-key
SUPABASE_STORAGE_BUCKET=ecommerce-images

# Email (Optional for development)
SMTP_HOST=smtp.example.com
SMTP_PORT=587
SMTP_USER=your-email@example.com
SMTP_PASSWORD=your-email-password
SMTP_FROM=noreply@ecommerce.com

# Rate Limiting
THROTTLE_TTL=60
THROTTLE_LIMIT=10

# Frontend URL (for CORS)
FRONTEND_URL=http://localhost:3001
```

**Generate Strong Secrets:**
```bash
# On Linux/Mac
openssl rand -base64 32

# On Windows (PowerShell)
[Convert]::ToBase64String((1..32 | ForEach-Object { Get-Random -Maximum 256 }))

# Or use Node.js
node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
```

### 6. Setup Database Schema

```bash
# Generate Prisma Client
npm run prisma:generate

# Run database migrations
npm run prisma:migrate

# This will create all tables and relationships
```

### 7. (Optional) Seed Database

Create a seed file `prisma/seed.ts`:

```typescript
import { PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function main() {
  // Create admin user
  const hashedPassword = await bcrypt.hash('Admin123!', 10);
  
  const admin = await prisma.user.create({
    data: {
      email: 'admin@ecommerce.com',
      password: hashedPassword,
      firstName: 'Admin',
      lastName: 'User',
      role: 'SUPER_ADMIN',
      isEmailVerified: true,
      isActive: true,
    },
  });

  console.log('Admin user created:', admin.email);

  // Create sample category
  const category = await prisma.category.create({
    data: {
      name: 'Electronics',
      slug: 'electronics',
      description: 'Electronic devices and accessories',
      isActive: true,
    },
  });

  console.log('Category created:', category.name);

  // Add more seed data as needed...
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
```

Run seed:
```bash
npm run prisma:seed
```

### 8. Start the Application

**Development Mode:**
```bash
npm run start:dev
```

**Production Mode:**
```bash
# Build the application
npm run build

# Start production server
npm run start:prod
```

### 9. Verify Installation

The API should now be running at: `http://localhost:3000`

**Test the API:**

```bash
# Health check
curl http://localhost:3000/api/v1/health

# Get API info
curl http://localhost:3000/api/v1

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

**Expected Response:**
```json
{
  "success": true,
  "data": {
    "user": { ... },
    "accessToken": "...",
    "refreshToken": "..."
  },
  "timestamp": "2024-01-01T00:00:00.000Z"
}
```

## Useful Commands

### Database Management

```bash
# Open Prisma Studio (Database GUI)
npm run prisma:studio

# Create new migration
npx prisma migrate dev --name your-migration-name

# Reset database (⚠️ Deletes all data)
npx prisma migrate reset

# Generate Prisma Client after schema changes
npm run prisma:generate

# Check migration status
npx prisma migrate status
```

### Development

```bash
# Start with hot reload
npm run start:dev

# Start in debug mode
npm run start:debug

# Build for production
npm run build

# Run linter
npm run lint

# Format code
npm run format
```

### Testing (When implemented)

```bash
# Run unit tests
npm run test

# Run e2e tests
npm run test:e2e

# Generate coverage report
npm run test:cov
```

## Troubleshooting

### Port Already in Use

```bash
# Change PORT in .env file
PORT=3001
```

Or kill the process using port 3000:

```bash
# On Linux/Mac
lsof -ti:3000 | xargs kill -9

# On Windows
netstat -ano | findstr :3000
taskkill /PID <PID> /F
```

### Database Connection Error

1. Verify PostgreSQL is running:
```bash
# Check status
sudo systemctl status postgresql  # Linux
brew services list  # Mac
```

2. Test connection:
```bash
psql -U ecommerce_user -d ecommerce -h localhost
```

3. Check DATABASE_URL in `.env`

### Prisma Client Not Found

```bash
npm run prisma:generate
```

### Module Not Found Errors

```bash
# Clear node_modules and reinstall
rm -rf node_modules package-lock.json
npm install
```

### Supabase Storage Issues

1. Verify bucket exists in Supabase dashboard
2. Check bucket is set to public
3. Verify API keys in `.env`
4. Test bucket access in Supabase dashboard

## Next Steps

1. ✅ **Test the API** - Use Postman or curl to test endpoints
2. ✅ **Read API Documentation** - Check `API_DOCUMENTATION.md`
3. ✅ **Configure Frontend** - Update `FRONTEND_URL` in `.env`
4. ✅ **Setup Email** - Configure SMTP for production
5. ✅ **Review Security** - Update JWT secrets for production
6. ✅ **Deploy** - Follow `DEPLOYMENT.md` guide

## Getting Help

### Documentation
- `README.md` - Project overview
- `API_DOCUMENTATION.md` - API endpoint reference
- `DEPLOYMENT.md` - Deployment guide
- `PROJECT_SUMMARY.md` - Project details

### Common Issues
- Check environment variables are set correctly
- Ensure database is running and accessible
- Verify Node.js version (18.x or higher)
- Check Supabase credentials

### Development Tools

**Recommended VS Code Extensions:**
- ESLint
- Prettier
- Prisma
- REST Client
- GitLens

**Recommended Tools:**
- Postman or Insomnia (API testing)
- TablePlus or pgAdmin (Database GUI)
- Docker Desktop (Container management)

## Success Indicators

✅ Server starts without errors
✅ Health check endpoint returns 200
✅ Database migrations completed
✅ Prisma Studio opens successfully
✅ Can register and login users
✅ API endpoints respond correctly

---

**Congratulations!** Your E-Commerce Backend is now running locally. 🎉

For production deployment, refer to `DEPLOYMENT.md`.
