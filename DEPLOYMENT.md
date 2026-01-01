# Deployment Guide

This guide covers deploying the E-Commerce Backend to production environments.

## Prerequisites

- Node.js 18.x or higher
- PostgreSQL database
- Supabase account for file storage
- Domain name (optional)
- SSL certificate (recommended)

## Environment Setup

### 1. Production Environment Variables

Create a `.env.production` file:

```env
NODE_ENV=production
PORT=3000
API_PREFIX=api/v1

# Database - Use production PostgreSQL URL
DATABASE_URL="postgresql://user:password@host:5432/ecommerce?schema=public&sslmode=require"

# JWT - Use strong, unique secrets
JWT_ACCESS_SECRET=your-strong-production-access-secret-min-32-chars
JWT_ACCESS_EXPIRATION=15m
JWT_REFRESH_SECRET=your-strong-production-refresh-secret-min-32-chars
JWT_REFRESH_EXPIRATION=7d

# Supabase
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_KEY=your-supabase-anon-key
SUPABASE_STORAGE_BUCKET=ecommerce-images

# Email Configuration (for production use)
SMTP_HOST=smtp.sendgrid.net
SMTP_PORT=587
SMTP_USER=apikey
SMTP_PASSWORD=your-sendgrid-api-key
SMTP_FROM=noreply@yourdomain.com

# Rate Limiting
THROTTLE_TTL=60
THROTTLE_LIMIT=100

# CORS
FRONTEND_URL=https://yourdomain.com
```

### 2. Security Checklist

- [ ] Change all default secrets and passwords
- [ ] Use strong, random JWT secrets (minimum 32 characters)
- [ ] Enable SSL/TLS for database connections
- [ ] Configure CORS to allow only trusted domains
- [ ] Set secure cookie options
- [ ] Enable rate limiting
- [ ] Review and update security headers
- [ ] Implement request logging
- [ ] Set up monitoring and alerting

## Deployment Options

### Option 1: Deploy to Railway

1. **Install Railway CLI**
```bash
npm i -g @railway/cli
```

2. **Login to Railway**
```bash
railway login
```

3. **Initialize Project**
```bash
railway init
```

4. **Add PostgreSQL**
```bash
railway add
# Select PostgreSQL
```

5. **Set Environment Variables**
```bash
railway variables set JWT_ACCESS_SECRET=your-secret
railway variables set JWT_REFRESH_SECRET=your-secret
railway variables set SUPABASE_URL=your-url
railway variables set SUPABASE_KEY=your-key
# ... set all other variables
```

6. **Deploy**
```bash
railway up
```

### Option 2: Deploy to Heroku

1. **Install Heroku CLI**
```bash
npm install -g heroku
```

2. **Login**
```bash
heroku login
```

3. **Create App**
```bash
heroku create your-app-name
```

4. **Add PostgreSQL**
```bash
heroku addons:create heroku-postgresql:hobby-dev
```

5. **Set Environment Variables**
```bash
heroku config:set NODE_ENV=production
heroku config:set JWT_ACCESS_SECRET=your-secret
heroku config:set JWT_REFRESH_SECRET=your-secret
# ... set all other variables
```

6. **Deploy**
```bash
git push heroku main
```

7. **Run Migrations**
```bash
heroku run npm run prisma:migrate
```

### Option 3: Deploy to DigitalOcean App Platform

1. **Connect Repository**
   - Go to DigitalOcean App Platform
   - Create new app from GitHub repository

2. **Configure Build**
   - Build Command: `npm install && npm run build && npm run prisma:generate`
   - Run Command: `npm run start:prod`

3. **Add Database**
   - Add PostgreSQL database component
   - Database will be automatically connected

4. **Set Environment Variables**
   - Add all environment variables in the app settings

5. **Deploy**
   - Click "Deploy" button

### Option 4: Deploy to AWS EC2

1. **Launch EC2 Instance**
   - Ubuntu Server 22.04 LTS
   - t2.medium or larger
   - Configure security group (ports 22, 80, 443, 3000)

2. **Connect to Instance**
```bash
ssh -i your-key.pem ubuntu@your-ec2-ip
```

3. **Install Dependencies**
```bash
# Update system
sudo apt update && sudo apt upgrade -y

# Install Node.js 18
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt install -y nodejs

# Install PostgreSQL
sudo apt install postgresql postgresql-contrib -y

# Install Nginx
sudo apt install nginx -y

# Install PM2
sudo npm install -g pm2
```

4. **Setup PostgreSQL**
```bash
sudo -u postgres psql
CREATE DATABASE ecommerce;
CREATE USER ecommerce_user WITH PASSWORD 'your-password';
GRANT ALL PRIVILEGES ON DATABASE ecommerce TO ecommerce_user;
\q
```

5. **Clone and Setup Application**
```bash
cd /var/www
sudo git clone your-repo-url ecommerce-backend
cd ecommerce-backend
sudo npm install
sudo npm run build
```

6. **Configure Environment**
```bash
sudo nano .env.production
# Add all environment variables
```

7. **Run Migrations**
```bash
npm run prisma:generate
npm run prisma:migrate
```

8. **Start with PM2**
```bash
pm2 start npm --name "ecommerce-api" -- run start:prod
pm2 save
pm2 startup
```

9. **Configure Nginx**
```bash
sudo nano /etc/nginx/sites-available/ecommerce-api
```

Add configuration:
```nginx
server {
    listen 80;
    server_name your-domain.com;

    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

Enable site:
```bash
sudo ln -s /etc/nginx/sites-available/ecommerce-api /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl restart nginx
```

10. **Setup SSL with Let's Encrypt**
```bash
sudo apt install certbot python3-certbot-nginx -y
sudo certbot --nginx -d your-domain.com
```

### Option 5: Deploy with Docker

1. **Create Dockerfile**
```dockerfile
FROM node:18-alpine

WORKDIR /app

COPY package*.json ./
RUN npm ci --only=production

COPY . .
RUN npm run build
RUN npx prisma generate

EXPOSE 3000

CMD ["npm", "run", "start:prod"]
```

2. **Create docker-compose.yml**
```yaml
version: '3.8'

services:
  app:
    build: .
    ports:
      - "3000:3000"
    environment:
      - NODE_ENV=production
      - DATABASE_URL=${DATABASE_URL}
      - JWT_ACCESS_SECRET=${JWT_ACCESS_SECRET}
      - JWT_REFRESH_SECRET=${JWT_REFRESH_SECRET}
    depends_on:
      - postgres
    restart: unless-stopped

  postgres:
    image: postgres:14-alpine
    environment:
      POSTGRES_DB: ecommerce
      POSTGRES_USER: ecommerce_user
      POSTGRES_PASSWORD: ${POSTGRES_PASSWORD}
    volumes:
      - postgres_data:/var/lib/postgresql/data
    restart: unless-stopped

volumes:
  postgres_data:
```

3. **Build and Run**
```bash
docker-compose up -d
```

## Database Migration

### Run Migrations in Production

```bash
# Generate Prisma Client
npm run prisma:generate

# Run migrations
npm run prisma:migrate deploy

# Check migration status
npx prisma migrate status
```

### Rollback Migrations

If needed, manually rollback:
```bash
npx prisma migrate resolve --rolled-back <migration_name>
```

## Monitoring and Logging

### 1. Application Logging

Use Winston or Pino for structured logging:

```bash
npm install winston
```

### 2. PM2 Monitoring

```bash
# View logs
pm2 logs

# Monitor
pm2 monit

# Web dashboard
pm2 plus
```

### 3. Setup Error Tracking

Consider using:
- Sentry for error tracking
- LogRocket for session replay
- New Relic for APM

### 4. Database Monitoring

- Enable PostgreSQL slow query log
- Monitor connection pool
- Set up alerts for high CPU/memory usage

## Performance Optimization

### 1. Enable Caching

Consider implementing:
- Redis for session storage
- API response caching
- Database query caching

### 2. Database Optimization

```sql
-- Add indexes for frequently queried columns
CREATE INDEX idx_products_category ON products(category_id);
CREATE INDEX idx_orders_user ON orders(user_id);
CREATE INDEX idx_orders_status ON orders(status);
```

### 3. CDN Setup

- Serve static assets via CDN
- Use Cloudflare for DDoS protection
- Enable gzip compression

### 4. Load Balancing

For high traffic, consider:
- Multiple application instances
- Nginx load balancing
- AWS ALB/ELB

## Backup Strategy

### 1. Database Backups

**Automated Daily Backups:**
```bash
# Create backup script
#!/bin/bash
BACKUP_DIR="/backups/postgres"
TIMESTAMP=$(date +%Y%m%d_%H%M%S)
BACKUP_FILE="$BACKUP_DIR/ecommerce_$TIMESTAMP.sql"

pg_dump -U ecommerce_user ecommerce > $BACKUP_FILE
gzip $BACKUP_FILE

# Keep only last 7 days
find $BACKUP_DIR -name "*.gz" -mtime +7 -delete
```

**Setup Cron Job:**
```bash
crontab -e
# Add: 0 2 * * * /path/to/backup-script.sh
```

### 2. File Storage Backups

Supabase automatically handles backups, but also:
- Enable versioning in storage bucket
- Regular export of important files
- Monitor storage usage

## Health Checks

Add health check endpoint monitoring:

```typescript
// Already implemented in app.controller.ts
GET /health
GET /
```

Setup monitoring service:
- UptimeRobot
- Pingdom
- StatusCake

## Scaling Considerations

### Horizontal Scaling
- Use PM2 cluster mode
- Deploy multiple instances behind load balancer
- Implement session store (Redis)

### Vertical Scaling
- Increase server resources
- Optimize database queries
- Implement caching

### Database Scaling
- Read replicas for read-heavy operations
- Connection pooling with PgBouncer
- Consider PostgreSQL partitioning

## Security Hardening

### 1. Firewall Configuration
```bash
sudo ufw allow 22/tcp
sudo ufw allow 80/tcp
sudo ufw allow 443/tcp
sudo ufw enable
```

### 2. Fail2Ban Setup
```bash
sudo apt install fail2ban -y
sudo systemctl enable fail2ban
```

### 3. Regular Updates
```bash
# Setup unattended upgrades
sudo apt install unattended-upgrades
sudo dpkg-reconfigure unattended-upgrades
```

### 4. Security Headers
Already implemented via Helmet middleware.

## Rollback Plan

### Application Rollback
```bash
# With PM2
pm2 delete ecommerce-api
git checkout previous-version
npm install
npm run build
pm2 start npm --name "ecommerce-api" -- run start:prod
```

### Database Rollback
```bash
# Restore from backup
gunzip ecommerce_backup.sql.gz
psql -U ecommerce_user ecommerce < ecommerce_backup.sql
```

## Post-Deployment Checklist

- [ ] Verify all environment variables are set
- [ ] Database migrations completed successfully
- [ ] Health check endpoint responding
- [ ] SSL certificate installed and working
- [ ] CORS configured correctly
- [ ] Rate limiting enabled
- [ ] Logging and monitoring active
- [ ] Backups configured and tested
- [ ] Documentation updated
- [ ] Team notified of deployment

## Troubleshooting

### Application Won't Start
```bash
# Check logs
pm2 logs

# Check environment variables
pm2 env 0

# Verify database connection
npm run prisma:studio
```

### Database Connection Issues
```bash
# Test connection
psql -U ecommerce_user -d ecommerce -h localhost

# Check PostgreSQL status
sudo systemctl status postgresql
```

### High Memory Usage
```bash
# Check PM2 status
pm2 monit

# Restart if needed
pm2 restart ecommerce-api
```

## Support

For deployment issues:
1. Check application logs
2. Verify environment variables
3. Test database connectivity
4. Review Nginx error logs
5. Contact team lead if unresolved

---

**Remember:** Always test deployment in staging environment before production!
