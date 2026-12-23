# Technical Specification
## Property & Tenant Management PWA

## 1. Proposed stack
### Frontend
- React + Vite.
- Tailwind CSS.
- shadcn/ui components (install only components actually used).
- Lucide React icons.
- React Router.
- TanStack Query for server state and caching.
- React Hook Form + Zod for forms and validation.
- Sonner for toast notifications.
- date-fns for date handling.
- vite-plugin-pwa for manifest and service worker.

### Backend
- Node.js + Express.
- MongoDB + Mongoose.
- JWT access/session strategy with secure handling.
- bcrypt or argon2 for password hashing.
- Cloudinary for images and documents.
- Zod or express-validator for request validation.
- Helmet, CORS allowlist and rate limiting.

## 2. Repository structure
```text
property-management/
├── client/
│   ├── public/
│   └── src/
│       ├── app/
│       ├── components/
│       │   ├── ui/
│       │   ├── layout/
│       │   └── shared/
│       ├── features/
│       │   ├── auth/
│       │   ├── landlord/
│       │   └── tenant/
│       ├── hooks/
│       ├── lib/
│       ├── services/
│       └── styles/
└── server/
    └── src/
        ├── config/
        ├── middleware/
        ├── models/
        ├── modules/
        ├── routes/
        ├── services/
        ├── utils/
        └── app.js
```

## 3. Backend modules
- Auth: register, login, logout/session handling, current user.
- Users: profile and tenant account management.
- Properties: CRUD and landlord ownership checks.
- Units: floors/units and occupancy validation.
- Tenancies: assignment, agreement dates, status and history.
- Rent: monthly records and payment status.
- Documents: upload, metadata, access control and signed delivery.
- Dashboard: aggregated landlord and tenant summaries.

## 4. Suggested API endpoints
All routes below are illustrative REST endpoints; finalize request/response schemas during implementation.

### Auth
- `POST /api/auth/landlord/register`
- `POST /api/auth/login`
- `POST /api/auth/logout`
- `GET /api/auth/me`

### Properties and units
- `GET /api/properties`
- `POST /api/properties`
- `GET /api/properties/:propertyId`
- `PATCH /api/properties/:propertyId`
- `DELETE /api/properties/:propertyId` (archive/block if dependencies exist)
- `GET /api/properties/:propertyId/units`
- `POST /api/properties/:propertyId/units`
- `PATCH /api/units/:unitId`

### Tenants and tenancies
- `GET /api/tenants`
- `POST /api/tenants`
- `GET /api/tenants/:tenantId`
- `PATCH /api/tenants/:tenantId`
- `POST /api/tenancies`
- `GET /api/tenancies/:tenancyId`
- `PATCH /api/tenancies/:tenancyId`
- `POST /api/tenancies/:tenancyId/end`

### Rent
- `GET /api/rent-records`
- `POST /api/rent-records`
- `GET /api/rent-records/:rentRecordId`
- `PATCH /api/rent-records/:rentRecordId`

### Documents
- `GET /api/documents`
- `POST /api/documents`
- `GET /api/documents/:documentId/access`
- `DELETE /api/documents/:documentId`

### Dashboard
- `GET /api/dashboard/landlord`
- `GET /api/dashboard/tenant`

## 5. Data model guidance
### User
- `name`
- `email` (optional only if login strategy supports it)
- `mobile`
- `passwordHash`
- `role`: landlord | tenant
- `status`
- timestamps

### Property
- `landlordId`
- `name`
- `type`
- `address`
- `description`
- `images[]`
- `status`: active | archived
- timestamps

### Unit
- `landlordId`
- `propertyId`
- `floorName` or `floorId` (optional)
- `unitNumber`
- `type`
- `notes`
- timestamps

### Tenancy
- `landlordId`
- `tenantId`
- `propertyId`
- `unitId`
- `monthlyRent`
- `startDate`
- `endDate`
- `status`
- timestamps

### RentRecord
- `landlordId`
- `tenancyId`
- `billingMonth` (normalized, e.g. YYYY-MM)
- `amountDue`
- `amountPaid`
- `dueDate`
- `paymentDate`
- `status`
- `remarks`
- timestamps

Create a unique compound index on `tenancyId + billingMonth` to prevent duplicate monthly records.

### Document
- `landlordId`
- `propertyId` (optional)
- `tenantId` (optional)
- `tenancyId` (optional)
- `category`
- `originalName`
- `storagePublicId`
- `visibility`: landlord_only | shared_with_tenant
- `mimeType`
- `size`
- timestamps

## 6. Security requirements
- Hash passwords; never store plaintext passwords.
- Validate all request bodies and query parameters on the server.
- Derive landlord identity from authenticated token, never trust a client-supplied landlordId.
- Every landlord resource query must include authenticated `landlordId`.
- Tenant endpoints must resolve records through authenticated tenant ID and active/authorized tenancy.
- Check document authorization before issuing a signed URL or streaming a file.
- Restrict upload MIME types, extensions and file sizes; do not trust browser-provided MIME alone.
- Use HTTPS in production, secure cookies or appropriately protected tokens, Helmet and rate limits.
- Do not put secrets in frontend environment variables.
- Avoid logging passwords, tokens, private document URLs or sensitive identity details.

## 7. PWA behavior
- Provide app name, icons, theme color and start URL in manifest.
- Cache app shell/static assets.
- Do not cache private API responses or tenant documents in a shared service-worker cache.
- Display an offline notice; disable or queue no sensitive mutations unless a separately designed sync mechanism is implemented.
- Test install behavior on target Android browsers and iOS Safari; capabilities differ.

## 8. State and data handling
- TanStack Query handles API data, caching, invalidation and loading/error states.
- Local component state handles open dialogs, tabs and temporary UI state.
- Do not duplicate server data into global state without a clear need.
- Use optimistic updates only for low-risk operations and rollback on failure.

## 9. Animation and performance
- Use CSS transitions or a small motion library only where necessary.
- Animate opacity/transform, not layout-heavy properties.
- Respect `prefers-reduced-motion`.
- Lazy-load routes and large images.
- Keep dependencies limited and avoid loading large charting libraries unless required.

## 10. Environment variables (example)
```env
# server
PORT=5000
MONGODB_URI=
JWT_SECRET=
CLIENT_ORIGIN=
CLOUDINARY_CLOUD_NAME=
CLOUDINARY_API_KEY=
CLOUDINARY_API_SECRET=

# client
VITE_API_BASE_URL=
```
Never commit real credentials or `.env` files.
