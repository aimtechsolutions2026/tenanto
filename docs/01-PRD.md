# Product Requirements Document (PRD)
## Property & Tenant Management PWA

**Document status:** MVP baseline  
**Product type:** Multi-landlord web application / installable PWA  
**Primary priority:** Mobile-first usability  
**Visual direction:** Premium minimal, white with restrained aqua accents

## 1. Product summary
The application enables landlords to organize properties, floors, units, tenants, rental agreements, documents and monthly rent records in one place. Tenants receive a separate, limited-access portal to view their assigned property, rent status, payment history and shared documents.

## 2. Goals
- Make everyday property and tenant administration straightforward on a phone.
- Give landlords a consolidated view of properties, occupancy and rent status.
- Give tenants clear access to their own rental information.
- Protect information between landlords and between landlord/tenant roles.
- Provide an installable PWA experience on supported devices.

## 3. Non-goals for MVP
- Online payment collection or payment gateway.
- Automated bank reconciliation.
- Accounting, tax filing or legal document generation.
- WhatsApp/SMS/email automation unless separately approved.
- Public property listing marketplace.
- Maintenance ticketing, visitor management or biometric access.
- Advanced multi-branch staff permissions.
- Guaranteed full offline operation or offline mutation sync.

## 4. User roles
### 4.1 Landlord
Can create and manage their own properties, units, tenant records, tenancies, rent records and documents. A landlord must never access another landlord's records.

### 4.2 Tenant
Can view only their own profile, active tenancy, assigned unit, rent records and documents explicitly shared with them. Tenant cannot modify landlord-controlled rent or property data.

### 4.3 System administrator
No separate admin panel is included in the client MVP unless agreed. Operational database administration is not an end-user role.

## 5. Functional requirements

### 5.1 Authentication and account
- Landlord registration and login.
- Tenant login using credentials provisioned/invited by landlord.
- Secure password hashing and JWT-based session authentication.
- Role-aware protected routes.
- Logout and profile management.
- Password reset flow should be included only if email delivery is configured; otherwise document the agreed manual reset process.

**Acceptance:** unauthenticated users cannot access protected pages; a tenant cannot access landlord routes; one landlord cannot access another landlord's data.

### 5.2 Landlord dashboard
Display:
- Total properties.
- Total units, occupied units and vacant units.
- Active tenants.
- Monthly expected rent.
- Paid and pending rent totals for the selected/current month.

Dashboard values must be calculated from persisted records and use clear empty states when no data exists.

### 5.3 Property management
Property fields:
- Property name.
- Property type: building, warehouse, flat, commercial or other.
- Address.
- Description.
- Images (optional).
- Created/updated timestamps.

Landlord can create, view, edit and archive/delete a property subject to dependency checks. Deletion must not silently destroy tenancy or payment history. Prefer archive or block deletion where records exist.

### 5.4 Floors and units
A property may contain optional floors and multiple units. A flat or standalone property may have units without floors.

Unit fields:
- Unit name/number.
- Unit type: room, flat, shop, warehouse section, office or other.
- Floor (optional).
- Notes (optional).
- Occupancy state derived from active tenancy, not independently trusted user input.

Prevent overlapping active tenancies for the same unit unless a future shared-occupancy feature is explicitly specified.

### 5.5 Tenant and tenancy management
Tenant profile:
- Full name.
- Mobile number.
- Email (optional, subject to login requirements).
- Address (optional).
- Profile photo (optional).

Tenancy record:
- Tenant.
- Unit.
- Agreement start date.
- Agreement end date (optional if open-ended).
- Monthly rent.
- Security deposit (optional; confirm whether required).
- Status: upcoming, active, ended or terminated.
- Notes.

A tenant can have historical tenancies. The current tenancy determines what the tenant portal displays as “My Property”.

### 5.6 Document management
Supported file types: PDF, JPG, JPEG and PNG. Enforce server-side file type and size limits.

Document metadata:
- Original file name.
- Storage provider reference/secure URL.
- Category: ownership, rental agreement, identity proof, address proof, property photo or other.
- Related property, tenancy or tenant.
- Visibility: landlord-only or shared with tenant.
- Uploaded by and timestamp.

Tenant access is limited to documents marked as shared and linked to their active tenancy or profile. Do not expose unrestricted public Cloudinary URLs for private documents; use authenticated delivery or signed/expiring URLs where supported.

### 5.7 Rent management
Create monthly rent records for a tenancy:
- Tenancy reference.
- Billing month.
- Amount due.
- Due date.
- Status: pending, paid, partial or overdue.
- Amount paid (needed if partial status is supported).
- Payment date.
- Remarks/reference.

MVP can use landlord-entered payment status. No gateway or automated proof of payment is implied.

Rules:
- Do not create duplicate rent records for the same tenancy and billing month.
- Overdue is derived when due date has passed and outstanding balance remains.
- Paid records require amount paid to meet amount due, unless an agreed adjustment is recorded.
- Preserve historical records when a tenancy ends.

### 5.8 Tenant portal
- Dashboard with assigned property/unit, monthly rent, next due date, current status and agreement end date.
- My Property: property address, unit details and landlord contact details that the landlord has approved for display.
- My Rent: current and previous rent records, payment dates and remarks.
- My Documents: view/download only shared documents.
- Profile: view and update only permitted personal fields.

## 6. Non-functional requirements
- Mobile-first responsive UI for common phone widths, tablets and desktop.
- Accessible contrast, visible focus states and touch targets around 44px.
- Fast initial load; lazy-load non-critical screens and images.
- Server-side validation and authorization for every protected operation.
- Secure storage of secrets in environment variables.
- Error, loading, empty and success states for all key screens.
- PWA installability on supported browsers; clearly communicate browser/platform limitations.
- Database backups and deployment configuration are operational requirements to confirm with client.

## 7. MVP screen inventory
### Landlord
1. Login/register
2. Dashboard
3. Properties list
4. Add/edit property
5. Property detail
6. Floor/unit management
7. Tenants list
8. Add/edit tenant
9. Tenant detail / tenancy
10. Documents
11. Rent management
12. Profile/settings

### Tenant
1. Login
2. Dashboard
3. My property
4. My rent
5. My documents
6. Profile

Add/edit actions can be dialogs, drawers or dedicated mobile pages; screen count does not require separate routes for every form.

## 8. Success criteria
- Landlord can create a property and units, add a tenant, assign a unit and record monthly rent.
- Tenant can sign in and see only their own assigned property, rent and shared documents.
- Landlord dashboard totals match stored records.
- No cross-landlord data access is possible through API manipulation.
- Core workflows are usable at mobile width without horizontal page scrolling.

## 9. Open decisions to confirm before build
- Is tenant login created by landlord, or can tenants self-register with an invitation code?
- Is email mandatory, or can tenant login use mobile number?
- Is security deposit required?
- Are partial payments required in MVP?
- What is the maximum upload size per document?
- Should landlord contact details be visible to tenants?
- Is there one landlord owner per account, or will landlord staff accounts be needed?
