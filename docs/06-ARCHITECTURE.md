# System Architecture
## Property & Tenant Management PWA

## 1. Architecture overview
A single React PWA communicates with an Express REST API. MongoDB stores application records. Cloudinary stores property images and documents. The API is the authority for authentication, authorization, validation and business rules.

```text
             Mobile / Tablet / Desktop Browser
                          |
                          v
                React + Vite PWA
             (Tailwind / shadcn / Router)
                          |
                     HTTPS REST
                          |
                          v
                  Node.js + Express
                          |
           +--------------+--------------+
           |              |              |
           v              v              v
        MongoDB       Cloudinary     Auth / Security
      app records    media storage   middleware
           |
           v
   Aggregations / business rules
```

## 2. Frontend architecture
- App shell: routing, session provider, query provider and global notifications.
- Role layouts: landlord layout and tenant layout.
- Feature modules: properties, units, tenants, tenancies, rent and documents.
- Shared UI: buttons, inputs, cards, status badges, dialogs, sheets, skeletons and empty states.
- Service layer: typed/centralized API functions and common error handling.

Avoid mixing API requests directly into many visual components. Keep API access in feature service files or hooks.

## 3. Backend architecture
Use a modular monolith for the MVP, not microservices.

```text
Express application
├── middleware
│   ├── authenticate
│   ├── authorizeRole
│   ├── validateRequest
│   └── errorHandler
├── modules
│   ├── auth
│   ├── users
│   ├── properties
│   ├── units
│   ├── tenancies
│   ├── rent
│   ├── documents
│   └── dashboard
├── shared
│   ├── database
│   ├── cloudinary
│   ├── logger
│   └── utilities
└── app entry
```

Each module should own its routes, controller, service, model and validation schema where appropriate.

## 4. Data relationships
```text
User (role: landlord)
   |
   | 1-to-many
   v
Property
   |
   | 1-to-many
   v
Unit
   |
   | 1-to-many over time
   v
Tenancy <---------------- User (role: tenant)
   |
   +------ 1-to-many ------> RentRecord
   |
   +------ 1-to-many ------> Document

Property -----------------> Document
Tenant -------------------> Document
```

Use `landlordId` on tenant-owned business records to make ownership filtering explicit and efficient. Keep tenancy history rather than overwriting tenant/unit assignment.

## 5. Trust boundaries
- Browser input is untrusted.
- Frontend route guards improve UX but are not security.
- Express middleware verifies identity and role.
- Services enforce resource ownership and relationship rules.
- Cloudinary access must be mediated by backend authorization for private files.
- MongoDB queries must be scoped to the authenticated landlord or tenant.

## 6. Deployment topology
Suggested simple deployment:
- Frontend: Vercel or another static hosting provider.
- Backend: Render or another Node-compatible host.
- Database: MongoDB Atlas.
- Files: Cloudinary.
- Domain: client-owned domain with HTTPS and configured DNS.

Actual hosting choice, plan limits, backups, uptime and recurring charges must be confirmed separately. Keep frontend and backend origins in environment variables.

## 7. Reliability and operations
- Central error handler and structured logs.
- Health endpoint such as `GET /api/health`.
- Database indexes for common filters.
- Automated database backup plan.
- Upload failure cleanup where practical.
- Graceful handling of expired sessions and network failures.
- Production CORS allowlist and HTTPS only.

## 8. Key indexes
- User: unique normalized email and/or mobile based on login policy.
- Property: `{ landlordId: 1, status: 1 }`.
- Unit: `{ landlordId: 1, propertyId: 1 }`.
- Tenancy: `{ landlordId: 1, tenantId: 1, status: 1 }`.
- RentRecord: unique `{ tenancyId: 1, billingMonth: 1 }`.
- RentRecord: `{ landlordId: 1, status: 1, dueDate: 1 }`.
- Document: `{ landlordId: 1, tenancyId: 1, visibility: 1 }`.

## 9. Architectural decisions
- One application with role-based experiences.
- Modular monolith backend.
- Tenancy is a first-class entity.
- Occupancy is derived from active tenancy.
- Manual rent tracking in MVP.
- Private document delivery requires authorization.
- PWA caches static assets only by default.
