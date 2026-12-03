---
name: AgroConexión Dominicana
colors:
  surface: '#faf8ff'
  surface-dim: '#d2d9f4'
  surface-bright: '#faf8ff'
  surface-container-lowest: '#ffffff'
  surface-container-low: '#f2f3ff'
  surface-container: '#eaedff'
  surface-container-high: '#e2e7ff'
  surface-container-highest: '#dae2fd'
  on-surface: '#131b2e'
  on-surface-variant: '#44474f'
  inverse-surface: '#283044'
  inverse-on-surface: '#eef0ff'
  outline: '#747780'
  outline-variant: '#c4c6d0'
  surface-tint: '#425e91'
  primary: '#002452'
  on-primary: '#ffffff'
  primary-container: '#1b3a6b'
  on-primary-container: '#89a5dd'
  inverse-primary: '#acc7ff'
  secondary: '#006398'
  on-secondary: '#ffffff'
  secondary-container: '#5bb8fe'
  on-secondary-container: '#00476e'
  tertiary: '#471400'
  on-tertiary: '#ffffff'
  tertiary-container: '#6b2300'
  on-tertiary-container: '#ff814d'
  error: '#ba1a1a'
  on-error: '#ffffff'
  error-container: '#ffdad6'
  on-error-container: '#93000a'
  primary-fixed: '#d7e2ff'
  primary-fixed-dim: '#acc7ff'
  on-primary-fixed: '#001a40'
  on-primary-fixed-variant: '#294678'
  secondary-fixed: '#cce5ff'
  secondary-fixed-dim: '#93ccff'
  on-secondary-fixed: '#001d31'
  on-secondary-fixed-variant: '#004b73'
  tertiary-fixed: '#ffdbce'
  tertiary-fixed-dim: '#ffb599'
  on-tertiary-fixed: '#370e00'
  on-tertiary-fixed-variant: '#7f2b00'
  background: '#faf8ff'
  on-background: '#131b2e'
  surface-variant: '#dae2fd'
typography:
  headline-xl:
    fontFamily: Inter
    fontSize: 36px
    fontWeight: '800'
    lineHeight: 44px
    letterSpacing: -0.02em
  headline-xl-mobile:
    fontFamily: Inter
    fontSize: 28px
    fontWeight: '800'
    lineHeight: 34px
    letterSpacing: -0.01em
  headline-lg:
    fontFamily: Inter
    fontSize: 30px
    fontWeight: '700'
    lineHeight: 38px
    letterSpacing: -0.01em
  headline-lg-mobile:
    fontFamily: Inter
    fontSize: 22px
    fontWeight: '700'
    lineHeight: 28px
  headline-md:
    fontFamily: Inter
    fontSize: 20px
    fontWeight: '600'
    lineHeight: 26px
  headline-sm:
    fontFamily: Inter
    fontSize: 18px
    fontWeight: '600'
    lineHeight: 24px
  body-lg:
    fontFamily: Inter
    fontSize: 16px
    fontWeight: '400'
    lineHeight: 24px
  body-md:
    fontFamily: Inter
    fontSize: 14px
    fontWeight: '400'
    lineHeight: 20px
  body-sm:
    fontFamily: Inter
    fontSize: 12px
    fontWeight: '400'
    lineHeight: 16px
  label-lg:
    fontFamily: Inter
    fontSize: 15px
    fontWeight: '600'
    lineHeight: 20px
    letterSpacing: 0.01em
  label-md:
    fontFamily: Inter
    fontSize: 13px
    fontWeight: '600'
    lineHeight: 18px
  label-sm:
    fontFamily: Inter
    fontSize: 11px
    fontWeight: '700'
    lineHeight: 14px
    letterSpacing: 0.04em
rounded:
  sm: 0.25rem
  DEFAULT: 0.5rem
  md: 0.75rem
  lg: 1rem
  xl: 1.5rem
  full: 9999px
spacing:
  gutter: 1rem
  gutter-sm: 0.75rem
  margin: 1rem
  margin-tablet: 1.5rem
  margin-desktop: 2.5rem
  space-xs: 0.25rem
  space-sm: 0.5rem
  space-md: 1rem
  space-lg: 1.5rem
  space-xl: 2rem
---

## Brand & Style

### Visual Identity & Philosophy
This design system bridges direct agricultural trade across the Dominican Republic, linking rural farmers, local cooperatives, and urban merchants. Rooted in dignity, mutual trust, and practical utility, the aesthetic balances high-contrast legibility under intense outdoor sunlight with a clean, contemporary mobile interface.

### Design Movement
- **Modern Utilitarian with Warm Folkloric Energy:** Clear, uncluttered layouts with generous tap zones and strong structural hierarchy.
- **Approachable Accessibility:** High touch affordances, low cognitive load, and visual simplicity designed for diverse digital literacy levels.
- **Atmosphere:** Clean white surfaces paired with deep maritime navy, vibrant sky blue, warm citrus orange, and field-fresh greenery that mirrors Dominican soil and harvests.

## Colors

### Core Color Roles
- **Primary (`#1B3A6B`):** Deep Navy. Represents commercial reliability, stability, and institutional trust. Used for primary top bars, prominent headers, key structural elements, and main brand touchpoints.
- **Secondary (`#0284C7`):** Vibrant Sky Blue. Directly extracted from the handshake emblem. Guides interactive pathways, links, secondary calls-to-action, active tabs, and informational badges.
- **Tertiary (`#EA580C`):** Warm Terracotta / Harvest Orange. Symbolizes the warm human handshake, harvest urgency, and primary transactional actions (e.g., "Comprar Cosecha", "Publicar Lote", "Ofertar").
- **Supporting Fresh Green (`#16A34A`):** Agro Field Green. Serves as positive confirmation, verified producer badges, in-stock availability indicators, and successful transaction stamps.
- **Neutral Canvas (`#FFFFFF` background, `#F8FAFC` surface neutral, `#0F172A` text):** Ensures crisp readability in high-glare environments.

## Typography

The typography uses Inter across all levels for geometric clarity and screen legibility across diverse Android and iOS devices.

- **Weight Hierarchy:** Bold (700/800) for prices, lot numbers, and primary product titles; Semi-Bold (600) for controls and section headings; Regular (400) for descriptive metadata, locations, and harvest terms.
- **Numbers & Units:** Tabular figures (`tnum`) must be enabled on all pricing displays, weight units (e.g., "RD$ 45 / lb", "Quintales"), and quantity pickers to preserve clean alignment in data rows.

## Layout & Spacing

### Layout Structure
- **Mobile-First Grid:** 4-column layout on mobile devices (`< 640px`) with a fixed `1rem` (16px) margin and `1rem` gutter. Scales to an 8-column layout on tablet (`640px–1024px`) and a 12-column fixed-max container (`1280px`) on desktop.
- **Safe Tap Bounds:** Interactive touch targets maintain a minimum dimension of 48px height to accommodate quick thumb interactions outdoors.
- **Rhythm:** Standard base spacing unit of 8px (0.5rem), using `space-xs` (4px) for badge paddings, `space-sm` (8px) for inline text-to-icon gaps, and `space-md` (16px) for standard component interior padding.

## Elevation & Depth

Visual depth combines clean surface layering with subtle, diffused shadows that do not muddy the interface.

- **Level 0 (Flat / Canvas):** Pure `#FFFFFF` and off-white `#F8FAFC`. Used for screens, background panels, and full-width list items.
- **Level 1 (Card & Product Tiles):** Subtle elevation with a tinted shadow: `0 2px 8px -2px rgba(27, 58, 107, 0.08), 0 1px 3px -1px rgba(27, 58, 107, 0.04)`. Accompanied by a delicate neutral edge border (`#E2E8F0`).
- **Level 2 (Floating Action Buttons & Bottom Sheets):** `0 8px 24px -4px rgba(27, 58, 107, 0.14)`. Used for bottom navigation bars, quick-buy sticky footers, and modal filters.
- **Level 3 (Alerts & Modals):** `0 16px 36px -6px rgba(15, 23, 42, 0.20)`. Provides focused pop-over prominence for negotiation modals and confirmations.

## Shapes

The geometry uses rounded curves (`roundedness: 2`, base radius 8px) that echo the smooth hand-drawn curves of the logo's clasped hands.

- **Buttons & Form Inputs:** 8px (`rounded-md` / base) for solid, stable form fields and primary controls.
- **Product & Category Cards:** 12px to 16px (`rounded-lg` to `rounded-xl`) to establish an approachable, friendly visual presence.
- **Tags, Chips & Badges:** Full pill-shaped rounding (`rounded-full` / 9999px) for category filters, status indicators, and price tags.

## Components

### Buttons
- **Primary Action (Transactional):** Terracotta Orange (`#EA580C`) background with white text, 48px minimum height, font-weight 600. Active states show `#C2410C`. Used for critical operations: "Comprar Ahora", "Hacer Oferta", "Publicar Cosecha".
- **Secondary Action (Navigation / Inquiries):** Sky Blue (`#0284C7`) or Deep Navy outline with 1.5px border, white fill, and matching text color. Used for "Contactar Productor" and "Ver Detalles".
- **Tertiary / Ghost:** Transparent background with Deep Navy (`#1B3A6B`) text for dismissive or secondary actions.

### Cards (Product & Harvest Listings)
- **Structure:** White background, 16px rounded corners, 1px border (`#E2E8F0`), Level 1 shadow.
- **Image Treatment:** Aspect ratio 4:3 with 12px top corner rounding, featuring a floating availability chip in the upper-left (e.g., "Disponible de inmediato", "En Cosecha").
- **Content Hierarchy:** Product name (Headline SM), Location badge with pin icon (Body SM, e.g., "La Vega, RD"), and price unit in bold tabular Inter (e.g., "RD$ 1,200 / Saco").

### Filter Chips & Tags
- **Default State:** Light grey background (`#F1F5F9`), `#334155` text, pill shape, 32px height.
- **Selected State:** Deep Navy (`#1B3A6B`) fill with pure white text.
- **Status Tags:**
  - *Verificado / Disponible:* Tinted green fill (`#DCFCE7`) with `#15803D` text and check icon.
  - *En Negociación:* Tinted blue fill (`#E0F2FE`) with `#0369A1` text.
  - *Agotado:* Tinted grey fill (`#F3F4F6`) with `#6B7280` text.

### Form Inputs & Selectors
- **Fields:** 48px height, 8px radius, `#FFFFFF` surface with 1.5px border in `#CBD5E1`.
- **Focus State:** 2px border in Deep Navy (`#1B3A6B`) with a soft sky-blue ring (`#0284C7` at 20% opacity).
- **Steppers & Quantity Pickers:** High-contrast plus/minus buttons with clear RD$ unit indicators.

### Navigation & Top Bar
- **Header:** Clean white surface or solid Deep Navy (`#1B3A6B`), displaying the marketplace logo lockup alongside quick-search access.
- **Bottom Navigation Bar (Mobile):** 64px height with Level 2 elevation, hosting 4-5 core anchors: "Mercado", "Mis Pedidos", "Vender / Lotes", "Mensajes", and "Perfil". Active item marked by Sky Blue indicator and label.