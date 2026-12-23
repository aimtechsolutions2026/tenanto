# UI & UX Guidelines
## Premium, Clean, Mobile-First Property Management PWA

## 1. Design vision
Create a calm, premium and trustworthy product. The interface should feel modern and polished without looking decorative or complicated. White is the dominant surface; aqua is a restrained accent for primary actions, selected states and small highlights.

**Design keywords:** premium, minimal, clear, calm, spacious, mobile-first, trustworthy.

## 2. Color palette
| Token | Hex | Usage |
|---|---|---|
| Background | `#F7FAFA` | App background, very subtle cool tint |
| Surface | `#FFFFFF` | Cards, sheets, navigation |
| Primary text | `#172B33` | Main headings and body |
| Secondary text | `#66777D` | Metadata and helper text |
| Aqua | `#20B8B0` | Primary accent and active states |
| Aqua soft | `#E6F8F6` | Soft accent backgrounds |
| Border | `#E7EEEE` | Dividers and card outlines |
| Success | `#16865B` | Paid / success |
| Warning | `#B7791F` | Due soon / attention |
| Danger | `#D14343` | Errors / overdue |
| Info | `#3978A8` | Informational states |

Use aqua sparingly. Avoid large saturated aqua backgrounds. Keep text contrast accessible.

## 3. Typography
- Recommended font: Inter or Geist Sans.
- Page title: 22–26px mobile, 26–30px desktop; semibold.
- Section heading: 16–18px; semibold.
- Body: 14–16px.
- Metadata: 12–13px.
- Numbers and currency: tabular numerals where available.
- Avoid too many font weights and all-caps labels.

## 4. Layout and spacing
- Use a consistent 4px spacing scale.
- Mobile page padding: 16px; increase to 20px on larger phones.
- Card padding: 16px.
- Card radius: 14–18px.
- Inputs and buttons: generally 48–52px high on mobile.
- Use subtle 1px borders; shadows should be rare and very soft.
- Content width on desktop should be constrained for readability.

## 5. Mobile-first navigation
### Mobile
- Use a compact top bar with page title/context and one relevant action.
- Use a bottom navigation bar for 4–5 primary destinations.
- Landlord suggested tabs: Home, Properties, Tenants, Rent, More.
- Tenant suggested tabs: Home, Property, Rent, Documents, Profile (or place Profile under More if space is tight).
- Respect device safe areas.
- Keep primary actions reachable without covering content.
- Use full-screen pages or bottom sheets for complex forms.

### Desktop
- Convert bottom navigation into a left sidebar.
- Keep top bar for page title, account menu and contextual action.
- Use the same information hierarchy and components as mobile.

## 6. Component guidance
### Cards
- White surface, thin border, rounded corners.
- Use clear title, value and optional supporting label.
- Avoid putting every piece of information in a separate card.

### Buttons
- Primary: aqua fill with high-contrast text.
- Secondary: white with subtle border.
- Destructive: restrained red, confirmation required for irreversible actions.
- Icon-only buttons need accessible labels and adequate touch target.

### Forms
- Labels above inputs.
- Clear required/optional indicators.
- Helpful validation beside the field.
- Group related fields into short sections.
- On mobile, avoid multi-column forms except for very short paired fields.
- Keep save action visible and clear.
- Warn before discarding unsaved changes.

### Status
- Paid: green.
- Pending: neutral/warm amber.
- Overdue: red.
- Vacant: neutral.
- Occupied: aqua/blue.
- Always pair color with text or an icon; never rely on color alone.

### Lists
- Mobile: stacked cards with primary name, status and one key detail.
- Desktop: tables may be used where they improve scanning.
- Provide search, filters and useful empty states.
- Avoid forcing horizontal scrolling for core tasks.

### Dialogs and sheets
- Confirm destructive actions.
- Use bottom sheets for quick actions on mobile.
- Use full-screen form pages when the form is long.
- Keep dialogs short and focused.

## 7. Screen-level UX
### Landlord dashboard
Prioritize:
1. Greeting and current context.
2. Monthly rent summary.
3. Occupancy / unit overview.
4. Pending or overdue rent requiring action.
5. Recent activity or shortcuts.

Do not overload the first viewport with every metric. The most actionable information should appear first.

### Properties
- Search and filter properties.
- Show property name, type, address summary and unit occupancy.
- Add property CTA should be obvious.
- Property detail should group overview, units and documents.

### Tenants
- Show tenant name, assigned unit, rent amount and tenancy status.
- Tenant detail should show contact, current tenancy and rent history.
- Clearly distinguish tenant profile from tenancy record.

### Rent
- Default to current month.
- Provide filters for property, unit, tenant and status.
- Use a clear status label and amount due.
- Payment update should be a short, validated flow.

### Tenant dashboard
- Show property/unit first.
- Show current rent and due date prominently.
- Show payment status in plain language.
- Provide direct links to rent history and shared documents.

## 8. Icons
Use `lucide-react` consistently. Suggested icons:
- LayoutDashboard
- Building2
- DoorOpen
- Users
- Wallet
- FileText
- CalendarDays
- UserRound
- Settings
- Plus
- Search
- Filter
- ChevronRight
- MoreHorizontal
- Bell
- CheckCircle2
- Clock3
- AlertCircle

Use a consistent stroke width (typically 1.8–2). Avoid mixing icon families or using icons as decoration without meaning.

## 9. Motion
Motion should be subtle and purposeful:
- Button press: slight opacity/scale feedback.
- Dialog/sheet: short fade and translate.
- Page transition: light opacity transition if it does not delay navigation.
- Toast: quick slide/fade.
- Skeleton shimmer only while loading, not as decoration.

Keep most transitions around 150–220ms with ease-out. Respect reduced-motion preferences. Avoid parallax, bouncing, animated backgrounds and excessive number counting.

## 10. Accessibility
- Maintain readable contrast.
- Use semantic headings and form labels.
- Keyboard focus must be visible.
- Provide accessible names for icon-only controls.
- Support reduced motion.
- Use touch targets of approximately 44×44px or larger.
- Do not communicate status through color alone.

## 11. Responsive breakpoints
Use Tailwind defaults as a starting point:
- Base: mobile-first, below 640px.
- `sm`: larger phones / small layouts.
- `md`: tablet and compact desktop.
- `lg`: desktop sidebar layout.
- `xl`: wider desktop content.

Test at approximately 360px, 390px, 430px, 768px, 1024px and 1440px widths.

## 12. UX quality checklist
- No horizontal overflow on mobile.
- Main action visible and reachable.
- Forms work with mobile keyboards.
- Loading, error, empty and success states exist.
- Lists remain readable on narrow screens.
- Long addresses and names wrap safely.
- Currency and dates use consistent formatting.
- Private documents are never exposed through public listing URLs.
- Bottom navigation does not cover page content.
