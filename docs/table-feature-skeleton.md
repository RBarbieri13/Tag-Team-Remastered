# TagTeam Knowledge Hub - Table Feature Skeleton

## Logical Structure & Capabilities

```
Table ─────┬─── Cell ───────────┬─── Content type ────┬─── Text / Plain
           │                     │                     ├─── URL / Link
           │                     │                     ├─── Badge / Tag
           │                     │                     ├─── Rating (1-5 stars)
           │                     │                     ├─── Icon + Text
           │                     │                     ├─── Array / List
           │                     │                     └─── Date / Timestamp
           │                     │
           │                     ├─── Interaction ─────┬─── Read-only
           │                     │                     └─── Editable ────┬─── Click to expand
           │                     │                               ├─── Hover to preview
           │                     │                               ├─── Star toggle
           │                     │                               └─── Action menu
           │                     │
           │                     ├─── Content ─────────┬─── Empty
           │                     │                     ├─── Truncated (ellipsis)
           │                     │                     ├─── Full text
           │                     │                     └─── Rich formatted
           │                     │
           │                     ├─── Data quality ────┬─── Valid
           │                     │                     ├─── Missing
           │                     │                     └─── Placeholder
           │                     │
           │                     └─── Accessories ─────┬─── Tooltip on hover
           │                                           ├─── Sort indicator
           │                                           └─── Filter icon
           │
           ├─── Row ────────────┬─── Interaction ─────┬─── Normal (24px height)
           │                     │                     ├─── Hover (highlight)
           │                     │                     ├─── Selected (blue)
           │                     │                     └─── Expanded (variable)
           │                     │
           │                     ├─── States ──────────┬─── Collapsed
           │                     │                     ├─── Expanding (hover 500ms)
           │                     │                     └─── Expanded
           │                     │
           │                     └─── Actions ─────────┬─── Expand/Collapse
           │                                           ├─── Select
           │                                           ├─── Edit
           │                                           ├─── Delete
           │                                           └─── View Relations
           │
           ├─── Column ─────────┬─── Width ───────────┬─── Fixed (ID: 60px)
           │                     │                     ├─── Flexible (Name: 1fr)
           │                     │                     ├─── Min/Max constrained
           │                     │                     └─── Auto-sized
           │                     │
           │                     ├─── Visibility ──────┬─── Always visible
           │                     │                     └─── Conditional
           │                     │
           │                     └─── Actions ─────────┬─── Sort (asc/desc)
           │                                           ├─── Filter ────┬─── Type filter
           │                                           │              ├─── Category filter
           │                                           │              ├─── Rating filter
           │                                           │              └─── Date range
           │                                           └─── Resize (future)
           │
           ├─── Header ─────────┬─── Logo & Title
           │                     ├─── Search bar ──────┬─── Global search
           │                     │                     └─── Instant filter
           │                     │
           │                     ├─── Filter controls ─┬─── Type dropdown
           │                     │                     └─── Clear filters
           │                     │
           │                     └─── View controls ───┬─── Table view
           │                                           └─── Grid view (cards)
           │
           ├─── Tabs ───────────┬─── Category tabs ───┬─── All (blue)
           │                     │                     ├─── AI Tools (purple)
           │                     │                     ├─── SaaS (green)
           │                     │                     ├─── Development (orange)
           │                     │                     ├─── E-commerce (pink)
           │                     │                     └─── [Dynamic categories]
           │                     │
           │                     └─── Tab features ────┬─── Color coding
           │                                           ├─── Item count
           │                                           └─── Active indicator
           │
           ├─── Grid Header ────┬─── Column labels
           │                     ├─── Sort indicators
           │                     └─── Sticky positioning
           │
           ├─── Status Bar ─────┬─── Item count
           │                     └─── Expanded count
           │
           ├─── Keyboard ───────┬─── Navigation ──────┬─── Tab (next field)
           │   support          │                     ├─── Arrow keys
           │                     │                     └─── Enter (expand)
           │                     │
           │                     └─── Actions ─────────┬─── Space (toggle)
           │                                           ├─── Delete key
           │                                           └─── Escape (close)
           │
           └─── Error ──────────┬─── Loading states
               handling         ├─── Empty states
                               ├─── Network errors
                               └─── Validation errors
```

## Data Fields Structure

```
Knowledge Item ───┬─── Core Fields ─────────┬─── ID (number)
                  │                           ├─── Name (text)
                  │                           ├─── URL (link)
                  │                           ├─── Type (enum)
                  │                           └─── Status (Active/Inactive)
                  │
                  ├─── Metadata Fields ──────┬─── Category
                  │                           ├─── Tags (array)
                  │                           ├─── Description
                  │                           ├─── Rating (1-5)
                  │                           └─── Favorite (boolean)
                  │
                  ├─── Attribution Fields ───┬─── Creator/Author
                  │                           ├─── Organization
                  │                           └─── Date Added
                  │
                  ├─── Relationship Fields ──┬─── Parent Nodes
                  │                           ├─── Related Topics
                  │                           └─── Linked Tools
                  │
                  └─── Extended Fields ──────┬─── Functionality
                                             ├─── Notes/Comments
                                             ├─── Attachments
                                             └─── Full Description
```

## Interaction States

```
Cell States ──────┬─── Default
                  ├─── Hover ───────────────┬─── Background highlight
                  │                         └─── Cursor pointer
                  │
                  ├─── Active/Focus ────────┬─── Border highlight
                  │                         └─── Keyboard accessible
                  │
                  └─── Disabled ────────────┬─── Grayed out
                                           └─── No interaction

Row States ───────┬─── Default (24px)
                  ├─── Hover ───────────────┬─── Light blue background
                  │                         └─── Auto-expand timer
                  │
                  ├─── Selected ────────────┬─── Blue background
                  │                         └─── Checkbox checked
                  │
                  └─── Expanded ────────────┬─── Variable height
                                           ├─── Detail panel
                                           └─── Action buttons
```

## Feature Capabilities

```
Sorting ──────────┬─── Single column sort
                  ├─── Ascending/Descending
                  └─── Sortable columns ────┬─── ID
                                           ├─── Name
                                           ├─── Type
                                           ├─── Category
                                           ├─── Creator
                                           ├─── Organization
                                           ├─── Date Added
                                           └─── Rating

Filtering ────────┬─── Search (global)
                  ├─── Type filter
                  ├─── Category tabs
                  ├─── Rating filter
                  └─── Multi-criteria

Actions ──────────┬─── Row actions ─────────┬─── Toggle favorite
                  │                         ├─── Edit item
                  │                         ├─── Delete item
                  │                         └─── View relations
                  │
                  └─── Bulk actions ────────┬─── Select all
                                           └─── Bulk operations
```

## Visual Design

```
Typography ───────┬─── Font size ───────────┬─── Ultra-dense: 11px
                  │                         └─── Normal: 14px
                  │
                  ├─── Line height ─────────┬─── Compact: 1.2
                  │                         └─── Normal: 1.5
                  │
                  └─── Font weight ─────────┬─── Normal: 400
                                           ├─── Medium: 500
                                           └─── Bold: 600

Spacing ──────────┬─── Cell padding ─────────┬─── Ultra-dense: 2px 4px
                  │                         └─── Normal: 8px 12px
                  │
                  └─── Row height ──────────┬─── Ultra-dense: 24px
                                           └─── Expanded: auto

Colors ───────────┬─── Category colors ──────┬─── AI Tools: Purple
                  │                         ├─── SaaS: Green
                  │                         ├─── Development: Orange
                  │                         └─── [Dynamic colors]
                  │
                  ├─── State colors ────────┬─── Hover: Blue-50
                  │                         ├─── Selected: Blue-100
                  │                         └─── Active: Blue-500
                  │
                  └─── UI colors ───────────┬─── Border: Gray-200
                                           ├─── Background: White
                                           └─── Text: Gray-900
```