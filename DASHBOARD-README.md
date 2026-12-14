# Spacia dashboard: Roofline home

- The auth roofline now runs across the top of every dashboard page. The page title sits under it, and the sections are one ruled row of links (the old sidebar is gone).
- Overview (`/dashboard`) greets you by Lagos time and says what's next, then shows three plain lists.
  - Students: Viewings, Saved, Messages, plus one line about a held deposit (or no-agent rooms if none).
  - Landlords/agents: four figures (requests, live listings, deposits held, verification), then Viewing requests, Listings (with Pay fee on pending ones), Messages, plus one line about verification or payout.
- Data calls are the same as before. One read was added for students: `api.saved.getAll()` (the call the Saved page already uses) so saved rooms can show with photos. The saved count still comes from `getIds`.
- Light mode follows the homepage theme.

Files
- src/components/dashboard/DashboardShell.tsx (replaced, same props)
- src/components/dashboard/dashboard.css (new)
- src/components/dashboard/RooflineHome.tsx (new)
- src/app/(main)/dashboard/page.tsx (replaced)
