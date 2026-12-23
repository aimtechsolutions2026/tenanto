# Property & Tenant Management PWA — Project Documentation

A premium, clean, mobile-first Progressive Web App for landlords and tenants.

## Product direction
- White-first interface with restrained aqua accents.
- Mobile-first responsive layouts; desktop is a wider adaptation, not a separate product.
- Minimal visual noise, clear hierarchy, generous spacing, accessible controls.
- Lucide icons and subtle, purposeful motion.
- Separate landlord and tenant experiences in one application.

## Documents
1. `01-PRD.md` — product requirements, users, scope, acceptance criteria.
2. `02-PRODUCT-DESCRIPTION.md` — product vision, positioning, modules and terminology.
3. `03-WORKFLOW.md` — user journeys and operational workflows.
4. `04-TECHNICAL-SPECIFICATION.md` — stack, modules, API and implementation guidance.
5. `05-FLOWS.md` — navigation, process and state flows.
6. `06-ARCHITECTURE.md` — system architecture, data model and security boundaries.
7. `07-UI-UX-GUIDELINES.md` — design system, responsive behavior and interaction rules.

## MVP assumptions
- One landlord account can manage multiple properties and units.
- A tenant account can access only their current/assigned tenancy and explicitly shared records.
- Rent is tracked manually in the MVP; no payment gateway is included.
- Landlords record payment status and payment date. The app does not independently verify bank transfers.
- Hosting, domain, database hosting and third-party subscription charges are separate.
- Features outside the approved proposal require a separate estimate.

## Suggested implementation sequence
Foundation and design system → authentication and roles → properties and units → tenants and tenancies → rent records → documents → PWA → testing and handover.
