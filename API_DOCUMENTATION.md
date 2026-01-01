# API Documentation

Complete API documentation for the E-Commerce Backend.

## Base URL

```
http://localhost:3000/api/v1
```

## Authentication

Most endpoints require authentication using JWT Bearer tokens.

```
Authorization: Bearer <access_token>
```

## Response Format

### Success Response
```json
{
  "success": true,
  "data": { ... },
  "timestamp": "2024-01-01T00:00:00.000Z"
}
```

### Paginated Response
```json
{
  "success": true,
  "data": [...],
  "meta": {
    "total": 100,
    "page": 1,
    "limit": 10,
    "totalPages": 10,
    "hasNextPage": true,
    "hasPreviousPage": false
  },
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

## Endpoints

### Authentication

#### POST /auth/register
Register a new user account.

**Request:**
```json
{
  "email": "user@example.com",
  "password": "Password123!",
  "firstName": "John",
  "lastName": "Doe",
  "phone": "+1234567890"
}
```

**Response:**
```json
{
  "user": {
    "id": "uuid",
    "email": "user@example.com",
    "firstName": "John",
    "lastName": "Doe",
    "role": "CUSTOMER"
  },
  "accessToken": "...",
  "refreshToken": "..."
}
```

#### POST /auth/login
Login to existing account.

**Request:**
```json
{
  "email": "user@example.com",
  "password": "Password123!"
}
```

#### POST /auth/refresh
Refresh access token.

**Headers:** `Authorization: Bearer <refresh_token>`

**Request:**
```json
{
  "refreshToken": "<refresh_token>"
}
```

#### POST /auth/logout
Logout from account.

**Headers:** `Authorization: Bearer <access_token>`

#### GET /auth/me
Get current user information.

**Headers:** `Authorization: Bearer <access_token>`

#### POST /auth/change-password
Change user password.

**Headers:** `Authorization: Bearer <access_token>`

**Request:**
```json
{
  "oldPassword": "OldPassword123!",
  "newPassword": "NewPassword123!"
}
```

#### POST /auth/forgot-password
Request password reset.

**Request:**
```json
{
  "email": "user@example.com"
}
```

#### POST /auth/reset-password
Reset password with token.

**Request:**
```json
{
  "token": "reset-token",
  "newPassword": "NewPassword123!"
}
```

### Users

#### GET /users/profile
Get user profile.

**Headers:** `Authorization: Bearer <access_token>`

#### PUT /users/profile
Update user profile.

**Headers:** `Authorization: Bearer <access_token>`

**Request:**
```json
{
  "firstName": "John",
  "lastName": "Doe",
  "phone": "+1234567890"
}
```

#### DELETE /users/account
Soft delete user account.

**Headers:** `Authorization: Bearer <access_token>`

#### GET /users/stats
Get user statistics.

**Headers:** `Authorization: Bearer <access_token>`

#### GET /users/addresses
Get all user addresses.

**Headers:** `Authorization: Bearer <access_token>`

#### POST /users/addresses
Create new address.

**Headers:** `Authorization: Bearer <access_token>`

**Request:**
```json
{
  "fullName": "John Doe",
  "phone": "+1234567890",
  "addressLine1": "123 Main St",
  "addressLine2": "Apt 4B",
  "city": "New York",
  "state": "NY",
  "postalCode": "10001",
  "country": "USA",
  "isDefault": true
}
```

#### PUT /users/addresses/:id
Update address.

#### DELETE /users/addresses/:id
Delete address.

#### PUT /users/addresses/:id/set-default
Set address as default.

### Products

#### GET /products
Get all products with filters.

**Query Parameters:**
- `page` (number): Page number (default: 1)
- `limit` (number): Items per page (default: 10)
- `search` (string): Search by name, description, SKU
- `categoryId` (uuid): Filter by category
- `brandId` (uuid): Filter by brand
- `minPrice` (number): Minimum price
- `maxPrice` (number): Maximum price
- `isActive` (boolean): Filter by active status
- `isFeatured` (boolean): Filter by featured products
- `sortBy` (string): Sort field (price, createdAt, name)
- `sortOrder` (string): Sort order (asc, desc)

#### GET /products/:id
Get product by ID.

#### GET /products/slug/:slug
Get product by slug.

#### POST /products (Admin)
Create new product.

**Headers:** `Authorization: Bearer <admin_token>`

**Request:**
```json
{
  "name": "Product Name",
  "description": "Detailed product description",
  "shortDescription": "Brief description",
  "price": 29.99,
  "compareAtPrice": 39.99,
  "cost": 15.00,
  "sku": "PROD-001",
  "barcode": "1234567890",
  "categoryId": "uuid",
  "brandId": "uuid",
  "weight": 1.5,
  "dimensions": "10x5x3",
  "isActive": true,
  "isFeatured": false,
  "metaTitle": "SEO Title",
  "metaDescription": "SEO Description",
  "metaKeywords": "keyword1, keyword2"
}
```

#### PUT /products/:id (Admin)
Update product.

#### DELETE /products/:id (Admin)
Delete product.

#### POST /products/:id/images (Admin)
Upload product images.

**Headers:** `Authorization: Bearer <admin_token>`

**Content-Type:** `multipart/form-data`

**Form Data:**
- `images`: Array of image files (max 10)

#### DELETE /products/:id/images/:imageId (Admin)
Delete product image.

#### PUT /products/:id/images/:imageId/set-main (Admin)
Set image as main product image.

### Categories

#### GET /categories
Get all categories.

**Query Parameters:**
- `page`, `limit`: Pagination
- `search`: Search categories
- `isActive`: Filter by active status
- `rootOnly`: Only root categories (no parent)
- `parentId`: Filter by parent category

#### GET /categories/tree
Get category tree structure.

#### GET /categories/:id
Get category by ID.

#### GET /categories/slug/:slug
Get category by slug.

#### POST /categories (Admin)
Create category.

**Request:**
```json
{
  "name": "Electronics",
  "description": "Electronic devices",
  "imageUrl": "https://...",
  "parentId": "uuid",
  "isActive": true
}
```

#### PUT /categories/:id (Admin)
Update category.

#### DELETE /categories/:id (Admin)
Delete category.

### Brands

Similar structure to Categories.

### Cart

#### GET /cart
Get user cart.

**Headers:** `Authorization: Bearer <access_token>`

#### GET /cart/count
Get cart item count.

#### POST /cart/items
Add item to cart.

**Request:**
```json
{
  "productId": "uuid",
  "quantity": 2
}
```

#### PUT /cart/items/:id
Update cart item quantity.

**Request:**
```json
{
  "quantity": 3
}
```

#### DELETE /cart/items/:id
Remove item from cart.

#### DELETE /cart/clear
Clear entire cart.

### Wishlist

#### GET /wishlist
Get user wishlist.

#### GET /wishlist/count
Get wishlist item count.

#### GET /wishlist/check/:productId
Check if product is in wishlist.

#### POST /wishlist/items
Add item to wishlist.

**Request:**
```json
{
  "productId": "uuid"
}
```

#### DELETE /wishlist/items/:id
Remove item from wishlist.

#### DELETE /wishlist/clear
Clear entire wishlist.

### Orders

#### POST /orders
Create order from cart.

**Headers:** `Authorization: Bearer <access_token>`

**Request:**
```json
{
  "addressId": "uuid",
  "couponCode": "SAVE10",
  "shippingCost": 5.99,
  "tax": 2.50,
  "notes": "Leave at door"
}
```

#### GET /orders/my-orders
Get user orders.

**Query Parameters:**
- `page`, `limit`: Pagination
- `status`: Filter by order status

#### GET /orders/:id
Get order details.

#### GET /orders/number/:orderNumber
Get order by order number.

#### PUT /orders/:id/cancel
Cancel order.

#### GET /orders (Admin)
Get all orders.

#### PUT /orders/:id/status (Admin)
Update order status.

**Request:**
```json
{
  "status": "PROCESSING"
}
```

**Order Statuses:**
- PENDING
- CONFIRMED
- PROCESSING
- SHIPPED
- DELIVERED
- CANCELLED
- REFUNDED

### Payments

#### POST /payments
Create payment for order.

**Request:**
```json
{
  "orderId": "uuid",
  "paymentMethod": "CREDIT_CARD",
  "paymentIntentId": "pi_..."
}
```

#### GET /payments/order/:orderId
Get payment by order ID.

#### GET /payments (Admin)
Get all payments.

#### PUT /payments/:id/status (Admin)
Update payment status.

#### PUT /payments/:id/refund (Admin)
Refund payment.

### Shipping

#### GET /shipping/track/:trackingNumber
Track shipment (Public).

#### GET /shipping/order/:orderId
Get shipment by order ID.

#### POST /shipping (Admin)
Create shipment.

**Request:**
```json
{
  "orderId": "uuid",
  "shippingMethod": "STANDARD",
  "carrier": "FedEx",
  "trackingNumber": "1234567890",
  "estimatedDelivery": "2024-12-31"
}
```

#### PUT /shipping/:id (Admin)
Update shipment.

#### PUT /shipping/:id/delivered (Admin)
Mark shipment as delivered.

### Reviews

#### POST /reviews
Create product review.

**Headers:** `Authorization: Bearer <access_token>`

**Request:**
```json
{
  "productId": "uuid",
  "rating": 5,
  "title": "Great product!",
  "comment": "I really love this product..."
}
```

#### GET /reviews/product/:productId
Get product reviews.

#### GET /reviews/my-reviews
Get user reviews.

#### PUT /reviews/:id
Update review.

#### DELETE /reviews/:id
Delete review.

#### GET /reviews (Admin)
Get all reviews.

#### PUT /reviews/:id/approve (Admin)
Approve review.

#### DELETE /reviews/:id/reject (Admin)
Reject and delete review.

### Coupons

#### POST /coupons/validate
Validate coupon code.

**Request:**
```json
{
  "code": "SAVE10",
  "orderTotal": 100.00
}
```

#### POST /coupons (Admin)
Create coupon.

**Request:**
```json
{
  "code": "SAVE10",
  "description": "10% off",
  "type": "PERCENTAGE",
  "value": 10,
  "minPurchase": 50,
  "maxDiscount": 20,
  "usageLimit": 100,
  "isActive": true,
  "startsAt": "2024-01-01",
  "expiresAt": "2024-12-31"
}
```

#### GET /coupons (Admin)
Get all coupons.

#### PUT /coupons/:id (Admin)
Update coupon.

#### DELETE /coupons/:id (Admin)
Delete coupon.

### Inventory (Admin)

#### GET /inventory
Get all inventory records.

#### GET /inventory/stats
Get inventory statistics.

#### GET /inventory/low-stock
Get low stock products.

#### GET /inventory/product/:productId
Get product inventory.

#### PUT /inventory/product/:productId
Update inventory.

**Request:**
```json
{
  "quantity": 100,
  "lowStockThreshold": 10
}
```

#### POST /inventory/product/:productId/adjust
Adjust stock.

**Request:**
```json
{
  "type": "add",
  "quantity": 50
}
```

**Adjustment Types:** add, subtract, set

### Analytics (Admin)

#### GET /analytics/sales
Get sales analytics.

**Query Parameters:**
- `startDate`, `endDate`: Date range

#### GET /analytics/sales/daily
Get daily sales data.

**Query Parameters:**
- `days`: Number of days (default: 30)

#### GET /analytics/products/top-selling
Get top-selling products.

**Query Parameters:**
- `limit`: Number of products (default: 10)

#### GET /analytics/categories/performance
Get category performance.

#### GET /analytics/customers
Get customer analytics.

#### GET /analytics/revenue/payment-method
Get revenue by payment method.

#### GET /analytics/inventory
Get inventory analytics.

#### GET /analytics/orders/status-distribution
Get order status distribution.

### Admin

#### GET /admin/dashboard
Get dashboard statistics.

#### GET /admin/stats/products
Get product statistics.

#### GET /admin/stats/orders
Get order statistics.

#### GET /admin/activities
Get recent activities.

#### GET /admin/users
Get all users.

#### GET /admin/users/:id
Get user by ID.

#### PUT /admin/users/:id/role (Super Admin)
Update user role.

**Request:**
```json
{
  "role": "ADMIN"
}
```

#### PUT /admin/users/:id/block
Block/unblock user.

**Request:**
```json
{
  "isActive": false
}
```

#### DELETE /admin/users/:id (Super Admin)
Delete user.

### Notifications

#### GET /notifications
Get user notifications.

#### GET /notifications/unread-count
Get unread notification count.

#### PUT /notifications/:id/read
Mark notification as read.

#### PUT /notifications/mark-all-read
Mark all notifications as read.

#### DELETE /notifications/:id
Delete notification.

## Rate Limiting

API endpoints are rate-limited to prevent abuse:
- Default: 10 requests per minute
- Can be configured in environment variables

## Error Codes

| Status Code | Description |
|-------------|-------------|
| 200 | Success |
| 201 | Created |
| 400 | Bad Request |
| 401 | Unauthorized |
| 403 | Forbidden |
| 404 | Not Found |
| 409 | Conflict |
| 500 | Internal Server Error |
