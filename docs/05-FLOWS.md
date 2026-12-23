# Application Flows
## Property & Tenant Management PWA

## 1. Entry and role routing
```text
App launch
   |
   v
Session check
   |
   +---- No valid session ----> Login
   |                              |
   |                              +--> Landlord login/register
   |                              |
   |                              +--> Tenant login
   |
   +---- Valid session
          |
          +--> role = landlord --> Landlord dashboard
          |
          +--> role = tenant ----> Tenant dashboard
```

## 2. Landlord property setup
```text
Landlord dashboard
   |
   v
Add property
   |
   v
Enter property details
   |
   v
Save property
   |
   v
Property detail
   |
   +--> Add floor (optional)
   |
   +--> Add unit
          |
          v
      Unit available
```

## 3. Tenant assignment
```text
Tenant directory
   |
   v
Add tenant / select existing tenant
   |
   v
Choose property and available unit
   |
   v
Enter rent and agreement dates
   |
   v
Validate unit availability and dates
   |
   v
Create tenancy
   |
   +--> Tenant account/invitation
   |
   +--> Unit occupancy derived from active tenancy
```

## 4. Monthly rent lifecycle
```text
Rent record created for billing month
   |
   v
Pending
   |
   +--> Full payment recorded --> Paid
   |
   +--> Partial payment recorded --> Partial (if enabled)
   |
   +--> Due date passes with balance --> Overdue
   |
   +--> Remaining balance paid --> Paid
```

Overdue is a derived state. Do not overwrite the payment history to make an overdue record appear as a different payment.

## 5. Document access flow
```text
Landlord uploads file
   |
   v
Server validates user, type and size
   |
   v
Store file and metadata
   |
   v
Set visibility
   |
   +--> landlord_only: landlord access only
   |
   +--> shared_with_tenant: authorized tenant can request access
                                  |
                                  v
                         Server checks tenancy link
                                  |
                                  v
                         Signed/authorized file delivery
```

## 6. Tenant navigation
```text
Tenant dashboard
   |
   +--> My Property
   |
   +--> My Rent
   |      +--> Current month
   |      +--> Previous records
   |
   +--> My Documents
   |
   +--> Profile
```

## 7. Navigation map
### Landlord
```text
Landlord
├── Dashboard
├── Properties
│   └── Property detail
│       ├── Floors & units
│       └── Property documents
├── Tenants
│   └── Tenant detail
│       └── Tenancy details
├── Rent
├── Documents
└── Profile / Settings
```

### Tenant
```text
Tenant
├── Dashboard
├── My Property
├── My Rent
├── My Documents
└── Profile
```

## 8. Data permission flow
1. Verify authentication.
2. Read role and user ID from verified session/token.
3. Resolve requested resource.
4. Check landlord ownership or tenant relationship.
5. Validate requested action against role.
6. Return only permitted fields.
7. Log security-relevant failures without exposing sensitive data.
