# User Workflows
## Property & Tenant Management PWA

## 1. First-time landlord journey
1. Open application.
2. Choose Landlord login/register.
3. Register with required details.
4. Verify/login according to configured authentication method.
5. Land on an empty dashboard with a clear “Add property” call to action.
6. Create first property.
7. Add floors/units, if applicable.
8. Add tenant and create tenancy.
9. Assign tenant to a unit and set rent/agreement dates.
10. Add relevant documents and choose tenant visibility.
11. Dashboard updates with property, occupancy and rent information.

## 2. Returning landlord journey
1. Sign in.
2. Review dashboard summary.
3. Open a property or tenant.
4. Complete an action: edit details, change unit, update tenancy, upload document or record rent.
5. Receive a clear success/error message.
6. Return to dashboard or relevant list.

## 3. Add property workflow
1. Landlord selects “Add property”.
2. Enters name, type and address.
3. Optionally adds description and images.
4. Reviews details.
5. Saves.
6. Application opens property detail or returns to property list.
7. Landlord can add floors and units.

Validation:
- Property name required.
- Property type required.
- Address required unless client approves a reduced address requirement.
- Image upload optional and validated.

## 4. Add unit workflow
1. Open property.
2. Select “Add unit”.
3. Select unit type and enter unit number/name.
4. Optionally select floor.
5. Save.
6. Unit appears in property structure with availability derived from active tenancy.

## 5. Add tenant and assign unit
1. Landlord selects “Add tenant”.
2. Enters tenant name and contact details.
3. Selects an available property unit.
4. Enters monthly rent and agreement dates.
5. Creates tenant account/invitation according to the chosen login method.
6. Confirms assignment.
7. System creates tenant profile and tenancy relationship.
8. Tenant can access the assigned information after valid login.

Do not mark a unit occupied until the tenancy is active according to its dates/status.

## 6. Record rent payment
1. Landlord opens Rent.
2. Selects month/tenant/tenancy.
3. Opens a pending rent record.
4. Enters amount received, payment date and optional remarks.
5. Saves payment status.
6. Record and dashboard totals update.
7. Tenant sees updated status after refresh.

If partial payment is not included, use only Pending/Paid and omit amount received below full amount.

## 7. Upload and share document
1. Landlord opens property, tenant or tenancy documents.
2. Selects file.
3. Chooses category.
4. Sets visibility to landlord-only or shared with tenant.
5. Uploads.
6. Backend validates file and authorization.
7. Tenant sees only shared documents linked to their tenancy/profile.

## 8. Tenant journey
1. Tenant signs in.
2. Opens tenant dashboard.
3. Reviews assigned unit and rent status.
4. Opens My Property for address and landlord details.
5. Opens My Rent for monthly records.
6. Opens My Documents for shared files.
7. Updates allowed profile fields.

## 9. Important exception workflows
- **No properties:** show an empty state with Add property.
- **No tenants:** show Add tenant guidance.
- **No active tenancy:** tenant sees a helpful “No active tenancy assigned” state, not another tenant's data.
- **Agreement expired:** show an expired/ended state; landlord decides renewal or closure.
- **Duplicate rent month:** reject duplicate record and show existing record.
- **Upload failure:** retain form state and allow retry.
- **Network failure:** show retry action and do not claim data was saved.
- **Unit already occupied:** prevent a second overlapping active tenancy.
