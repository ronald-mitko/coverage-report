# Project Instructions for Claude

## Project Overview

Build a branded Coverage & Revenue dashboard for Advantage Solutions using data from a Microsoft Fabric Lakehouse. The dashboard provides hierarchical views of coverage %, revenue %, and priority store lists for active projects across retail service teams.

## Tech Stack

- **Database:** Microsoft Fabric Lakehouse SQL Endpoint
- **Connection String:** `w7twv6jcfksuhe2xvavnnoolom-h5l6vsbxfd4ujnzw6gknuvhwwm.datawarehouse.fabric.microsoft.com`
- **Database Name:** `LH_SyndicatedRetail`
- **Framework:** [React / Next.js / Python — fill in your choice]
- **Cloud:** Azure / Microsoft Fabric
- **AI:** Claude API (claude-sonnet-4-20250514) for natural language insights

---

## Data Sources

### Table 1: `dbo.vw_MCC_Call_Summary`

Master call/coverage table — contains call activity and project targets.

Key columns:
- `Period` — reporting period (join key)
- `StoreID` — store identifier (join key)
- `TeamID` — team identifier (join key)
- `Total_Valid_Calls` — actual completed calls (numerator for coverage %)
- `Client Frequency` — expected/target call count (denominator for coverage %)
- `$ Rate per Visit` — revenue rate used to weight calls into dollars
- `Start Date` — project start date
- `End Date` — project end date
- `Client` — client name
- `ArtsMasterChain` — master chain grouping
- `ArtsChain` — chain grouping

### Table 2: `dbo.SL_Combined`

Supplemental data joined to MCC for enrichment.

Key columns:
- `Period` — reporting period (join key)
- `StoreID` — store identifier (join key)
- `TeamID` — team identifier (join key)
- Additional fields TBD after schema exploration

### Table 3: `dbo.dim_SynCalendarDates`

Calendar dimension — maps dates to reporting periods/cycles.

Key columns:
- Date fields mapping to `Period`
- Cycle start/end dates for determining which cycle a project falls into

### Join Logic

```
vw_MCC_Call_Summary
  JOIN SL_Combined
    ON MCC.Period = SL.Period
    AND MCC.StoreID = SL.StoreID
    AND MCC.TeamID = SL.TeamID
  JOIN dim_SynCalendarDates
    ON [date/period mapping — confirm after schema exploration]
```

---

## Core Calculations

### Coverage %

```
Coverage % = SUM(Total_Valid_Calls) / SUM(Client Frequency)
```

- Numerator: total actual valid calls completed
- Denominator: total expected calls per client frequency target
- Display as percentage, 1 decimal place

### Revenue %

```
Revenue % = SUM(Total_Valid_Calls × [$ Rate per Visit]) / SUM(Client Frequency × [$ Rate per Visit])
```

- Same structure as coverage but dollar-weighted
- Both numerator and denominator are multiplied by the rate per visit
- Display as percentage, 1 decimal place

### Revenue Remaining (for priority store list)

```
Revenue Remaining = (SUM(Client Frequency) - SUM(Total_Valid_Calls)) × [$ Rate per Visit]
```

- Only for **active projects** where current date falls between `Start Date` and `End Date`
- Used to rank/prioritize stores for reps

---

## Cycle Logic (Critical Business Rule)

Projects can span across reporting cycles. Handle as follows:

1. **Current cycle, active project:** Count all completed calls (`Total_Valid_Calls`) toward the current cycle's coverage/revenue
2. **Cycle completes, project still active:** Any remaining uncompleted calls (the gap between `Client Frequency` and `Total_Valid_Calls`) roll forward and appear as **possible calls in the next cycle**
3. Use `dim_SynCalendarDates` to determine cycle boundaries
4. A project is **active** when the current date (or selected period) falls between `Start Date` and `End Date`

### Cycle Rollover Logic (Pseudocode)

```
IF project is active AND current cycle is complete:
    remaining_calls = Client Frequency - Total_Valid_Calls (from completed cycle)
    next_cycle_possible_calls += remaining_calls

IF project is active AND current cycle is in progress:
    show completed calls as current coverage
    show remaining calls as opportunity
```

---

## Hierarchy Structure

The organization rolls up in this order (top → bottom):

```
DROName (District/Regional Operations)
  └── ROMName (Regional Operations Manager)
        └── RSName (Regional Supervisor)
              └── RSMName (Retail Service Manager / Rep)
```

### Hierarchy Views Required

Each level gets its own dashboard view with:

1. **Summary metrics** — Coverage %, Revenue %, total calls, total revenue
2. **Expandable recaps** of all hierarchies below them
3. **Breakdowns by:**
   - Client
   - ArtsMasterChain
   - ArtsChain
   - Active Projects
4. **Action items** — flagged areas needing attention (low coverage, high revenue remaining)

| View Level | Sees Summary Of | Expandable Detail |
|---|---|---|
| **DRO** | All ROMs under them | ROM → RS → RSM drill-down, by client/chain/project |
| **ROM** | All RSs under them | RS → RSM drill-down, by client/chain/project |
| **RS** | All RSMs under them | RSM detail, by client/chain/project |
| **RSM (Rep)** | Their own stores | Priority store list ranked by revenue remaining |

### Rep View — Priority Store List

For RSM/Rep level:
- Show all stores with active projects (`Start Date` ≤ today ≤ `End Date`)
- Rank by **Revenue Remaining** (descending — highest opportunity first)
- Include: Store name, Client, Chain, Coverage %, Revenue %, Calls Remaining, Revenue Remaining
- Flag stores with 0% coverage on active projects

---

## Dashboard Pages / Views

### Page 1: Executive Summary (DRO Level)
- Top-line KPIs: Overall Coverage %, Revenue %, Total Valid Calls, Total Revenue
- Table: Each DRO with their Coverage % and Revenue %
- Expandable rows → ROM breakdown
- Filters: Period, Client, ArtsMasterChain, ArtsChain

### Page 2: ROM View
- Filtered to selected ROM (or all under a DRO)
- KPIs for that ROM's territory
- Table: RS breakdown with Coverage % and Revenue %
- Expandable rows → RSM breakdown
- Breakdown tabs: By Client, By Chain, By Project

### Page 3: RS View
- Filtered to selected RS
- KPIs for that RS's territory
- Table: RSM/Rep breakdown
- Expandable rows → store-level detail
- Action items: Reps below target, projects at risk

### Page 4: Rep View (RSM)
- Filtered to selected Rep
- Personal KPIs: Coverage %, Revenue %, Calls Completed vs Target
- **Priority Store List** — ranked by revenue remaining for active projects
- Project detail: Each active project with start/end dates, progress, revenue remaining
- Calendar view of cycle dates

### Page 5: Client View
- Cross-hierarchy view grouped by Client
- Coverage % and Revenue % by client across all territories
- Drill into: ArtsMasterChain → ArtsChain → Store

### Page 6: Chain View
- Cross-hierarchy view grouped by ArtsMasterChain → ArtsChain
- Coverage % and Revenue % by chain
- Which clients are in each chain, performance by rep

---

## Action Items Logic

Auto-generate action items for each hierarchy level:

- **Red flag:** Coverage % below 50% on active project
- **Warning:** Coverage % between 50-80% on active project ending within current cycle
- **Revenue alert:** Revenue remaining > $X threshold on projects ending soon
- **Zero coverage:** Active projects with 0 calls made
- **Cycle risk:** Projects crossing cycle boundary with significant remaining calls

---

## Brand Guidelines (Advantage Solutions)

### Colors
- **Primary:** Cream `#FFF3E3`, Green 1 `#AFFFD7`, Green 2 `#00C48D`, Green 3 `#007B4E`, Green 4 `#14332D`
- **Secondary:** Purple (`#D8C7F4`, `#AD96E9`, `#7348C6`), Orange (`#FECC97`, `#FFB653`, `#FF9527`), Yellow (`#F9E285`, `#FEDC00`, `#FFCF00`)
- **Backgrounds:** Use Cream `#FFF3E3` instead of white
- **Text on light:** Green 4 `#14332D`
- **Text on dark:** Cream `#FFF3E3`
- **Accent / highlights:** Green 2 `#00C48D`
- **Alerts:** Orange 3 `#FF9527` (warning), use red only for critical

### Typography
- **Primary font:** Factor A (if available), fallback: Arial, sans-serif
- **Headlines:** Bold weight
- **Body:** Regular weight
- **Minimum size:** 16px body, 18px headings

### Accessibility
- Maintain **WCAG 3:1 minimum contrast** between text and background
- Green 3 and Green 4 text pass on Cream backgrounds
- Green 4 text passes on Green 1 and Green 2 backgrounds

### Dashboard Styling
- Use Cream backgrounds, not white
- Card/panel borders in Green 1 `#AFFFD7` or subtle
- KPI numbers in Green 3 `#007B4E` (bold)
- Table headers in Green 4 `#14332D` with Green 2 `#00C48D` accent line
- Positive trends: Green 2 `#00C48D`
- Negative trends: Orange 3 `#FF9527`
- Charts: Use Green 2 as primary data color, secondary colors for additional series
- Logo: Include Advantage Solutions logo in header area

### Voice (for AI-generated insights)
- Warm, confident, direct
- No jargon — write for the skimmer
- Use "Teammates" not employees, "Shoppers" not consumers, "Clients" not customers
- Get to the point — lead with the insight, then supporting data

---

## Terminology

| Internal Term | Use In Dashboard |
|---|---|
| Employees | Teammates |
| Consumers (general) | People |
| Consumers (retail) | Shoppers |
| Retail customers | Retailers |
| Manufacturer clients | Brands |
| All clients grouped | Clients / The People We Serve |
| Consumer Packaged Goods | CPG (spell out on first use) |
| DROName | DRO |
| ROMName | ROM |
| RSName | RS |
| RSMName | Rep |

---

## Code Standards

- Use descriptive variable names (e.g., `coverage_pct` not `cp`)
- Add docstrings / JSDoc to all functions
- Write tests for calculation logic (coverage %, revenue %, cycle rollover)
- Use type hints / TypeScript strict mode
- SQL queries should use CTEs for readability
- All monetary values formatted as USD with 2 decimal places
- All percentages displayed with 1 decimal place

---

## File Structure

```
├── CLAUDE.md                  # This file — Claude Code reads automatically
├── .vscode/
│   ├── settings.json
│   ├── extensions.json
│   └── tasks.json
├── src/
│   ├── components/            # Dashboard UI components
│   ├── queries/               # SQL queries for Fabric
│   ├── calculations/          # Business logic (coverage %, revenue %, cycle)
│   ├── api/                   # API routes / data fetching
│   └── utils/                 # Helpers, formatters
├── data/
│   └── sample/                # Sample data for local dev
├── docs/
│   └── brand-guidelines.md    # Full Advantage Solutions brand reference
├── assets/                    # Logos, brand assets
├── tests/
│   ├── calculations.test.*    # Tests for coverage/revenue calcs
│   └── cycle-logic.test.*     # Tests for cycle rollover logic
├── .env.example
├── .gitignore
└── README.md
```

---

## Environment Variables

```
FABRIC_SQL_ENDPOINT=w7twv6jcfksuhe2xvavnnoolom-h5l6vsbxfd4ujnzw6gknuvhwwm.datawarehouse.fabric.microsoft.com
FABRIC_DATABASE=LH_SyndicatedRetail
AZURE_TENANT_ID=
AZURE_CLIENT_ID=
AZURE_CLIENT_SECRET=
ANTHROPIC_API_KEY=
```

---

## First Steps

1. Connect to Fabric SQL endpoint and explore full schemas of all 3 tables
2. Confirm column names, data types, and join relationships
3. Confirm dim_SynCalendarDates structure and how Period maps to cycles
4. Build and test core calculations (coverage %, revenue %) with sample data
5. Implement cycle rollover logic
6. Build hierarchy drill-down views
7. Build priority store list for rep view
8. Apply brand styling
9. Add AI-powered insights using Claude API

---

## Dashboard and Visualization Guidelines

Dashboard & Data Visualization Guidelines
Skills
When building dashboards, analytics pages, or data visualizations, always read the relevant skill files before starting:

Dashboard layout & structure: Read .claude/skills/dashboard-design/SKILL.md and its references before building any dashboard, admin panel, or metrics page.
Chart & visualization quality: Read .claude/skills/data-visualization/SKILL.md and its references before creating any chart, graph, or data visualization.

Read both skills when the task involves a full dashboard with charts.
Stack Preferences

Framework: React with functional components and hooks
Charts: Recharts (preferred), Chart.js as fallback
Styling: Tailwind CSS; use CSS variables for theme colors
UI Components: shadcn/ui when available
Data: Generate realistic sample data with natural variance when no real data is provided

Dashboard Conventions

Always use a dark theme by default (offer light theme toggle when feasible)
Every KPI card must show: value, trend direction, and comparison to previous period
Charts must have titles that state the insight, not just the metric name
Tables must be sortable and searchable
All number formatting must use abbreviations for large values ($1.2M, 340K)
Include loading skeleton states, never blank space
Responsive: must work at desktop (1200px+), tablet (768px), and mobile (<768px)