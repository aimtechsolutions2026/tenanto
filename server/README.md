# Tenanto Server API

A Node.js + Express server for the Tenanto Property & Tenant Management PWA.

## Tech Stack

- **Runtime**: Node.js
- **Framework**: Express.js
- **Database**: MongoDB with Mongoose ODM
- **Authentication**: JWT with refresh token rotation
- **File Storage**: Cloudinary
- **Validation**: Zod
- **Security**: Helmet, CORS, Rate Limiting

## Installation

```bash
cd server
npm install
```

## Environment Variables

Create a `.env` file in the root directory:

```env
PORT=5000
NODE_ENV=development
MONGODB_URI=mongodb://localhost:27017/tenanto
JWT_SECRET=your-super-secret-jwt-key
JWT_EXPIRES_IN=7d
JWT_REFRESH_EXPIRES_IN=30d
CORS_ORIGIN=http://localhost:5173
CLOUDINARY_CLOUD_NAME=your-cloud-name
CLOUDINARY_API_KEY=your-api-key
CLOUDINARY_API_SECRET=your-api-secret
```

## Scripts

```bash
# Development (with hot reload)
npm run dev

# Build
npm run build

# Start production server
npm run start

# Seed database with test data
npm run db:seed

# Linting
npm run lint
npm run format
```

## API Structure

All routes are prefixed with `/api/v1`.

### Auth Routes
- `POST /api/v1/auth/register` - Register a new user
- `POST /api/v1/auth/login` - Login
- `POST /api/v1/auth/logout` - Logout
- `POST /api/v1/auth/refresh` - Refresh access token
- `GET /api/v1/auth/me` - Get current user
- `PATCH /api/v1/auth/profile` - Update profile
- `PATCH /api/v1/auth/password` - Update password
- `PATCH /api/v1/auth/preferences` - Update preferences

### Property Routes (requires authentication)
- `GET /api/v1/properties` - List properties
- `GET /api/v1/properties/stats` - Get property statistics
- `GET /api/v1/properties/:id` - Get single property
- `POST /api/v1/properties` - Create property
- `PATCH /api/v1/properties/:id` - Update property
- `DELETE /api/v1/properties/:id` - Delete property

### Unit Routes
- `GET /api/v1/units` - List units
- `GET /api/v1/units/:id` - Get single unit
- `POST /api/v1/units` - Create unit
- `PATCH /api/v1/units/:id` - Update unit
- `DELETE /api/v1/units/:id` - Delete unit

### Tenancy Routes
- `GET /api/v1/tenancies` - List tenancies
- `GET /api/v1/tenancies/history` - Get tenancy history
- `GET /api/v1/tenancies/active` - Get active tenancy
- `GET /api/v1/tenancies/:id` - Get single tenancy
- `POST /api/v1/tenancies` - Create tenancy
- `PATCH /api/v1/tenancies/:id` - Update tenancy
- `PATCH /api/v1/tenancies/:id/end` - End/terminate tenancy
- `DELETE /api/v1/tenancies/:id` - Delete tenancy

### Rent Routes
- `GET /api/v1/rent` - List rent records
- `GET /api/v1/rent/summary` - Get rent summary
- `GET /api/v1/rent/upcoming` - Get upcoming payments
- `GET /api/v1/rent/overdue` - Get overdue payments
- `PATCH /api/v1/rent/mark-overdue` - Mark overdue payments
- `GET /api/v1/rent/:id` - Get single rent record
- `PATCH /api/v1/rent/:id` - Update rent record
- `PATCH /api/v1/rent/bulk` - Bulk update rent records

### Document Routes
- `GET /api/v1/documents` - List documents
- `GET /api/v1/documents/:id` - Get single document
- `GET /api/v1/documents/:id/download` - Get download URL
- `GET /api/v1/documents/by-context/:propertyId/:unitId/:tenantId` - Get documents by context
- `GET /api/v1/documents/tenant/:tenantId` - Get public documents for tenant
- `POST /api/v1/documents/upload` - Upload document (multipart form data)
- `POST /api/v1/documents/receipt/:recordId` - Generate rent receipt
- `PATCH /api/v1/documents/:id` - Update document
- `DELETE /api/v1/documents/:id` - Delete document

### Tenant Routes (self-service)
- `GET /api/v1/tenant/dashboard` - Get tenant dashboard
- `GET /api/v1/tenant/properties` - Get tenant's properties
- `GET /api/v1/tenant/rent` - Get rent history
- `GET /api/v1/tenant/documents` - Get tenant documents
- `GET /api/v1/tenant/profile` - Get tenant profile
- `PATCH /api/v1/tenant/profile` - Update tenant profile
- `PATCH /api/v1/tenant/password` - Update tenant password

## Models

### User
- `name` - User's name
- `email` - Email address (unique)
- `mobile` - Mobile number (unique)
- `password` - Hashed password
- `role` - 'landlord' or 'tenant'
- `avatar` - Avatar URL
- `landlordId` - Reference to landlord (for tenants)

### Property
- `name` - Property name
- `propertyType` - Type of property
- `address`, `city`, `state`, `postalCode`, `country` - Address details
- `description` - Property description
- `amenities` - Array of amenities
- `images` - Array of image URLs
- `landlordId` - Reference to landlord

### Unit
- `propertyId` - Reference to property
- `unitNumber` - Unit identifier
- `type` - Unit type
- `monthlyRent` - Monthly rent amount
- `depositAmount` - Security deposit
- `status` - 'vacant', 'occupied', 'maintenance', 'reserved'
- `currentTenantId` - Reference to current tenant

### Tenancy
- `propertyId`, `unitId`, `tenantId` - References
- `landlordId` - Reference to landlord
- `startDate`, `endDate` - Lease dates
- `monthlyRent` - Monthly rent
- `status` - 'active', 'ended', 'terminated', 'pending'

### RentRecord
- `tenancyId`, `propertyId`, `unitId`, `tenantId`, `landlordId` - References
- `period` - Billing period
- `dueDate` - Payment due date
- `amount`, `paidAmount` - Amount details
- `status` - 'pending', 'paid', 'overdue', 'partial', 'waived'

### Document
- `title`, `category`, `description` - Document metadata
- `propertyId`, `unitId`, `tenantId` - References
- `isPublic` - Visibility flag
- `fileUrl`, `fileId` - Cloudinary references

## Testing Credentials

After seeding the database:

- Landlord: `john@example.com` / `landlord123`
- Tenant: `alice@example.com` / `tenant123`