# Spacia admin: Roofline

- Every admin page now uses the dashboard's roofline frame: the roof line under the admin header, a mono eyebrow, a big title and one plain line saying what needs doing. No icon tiles, no cards inside cards; content is ruled lists.
- Overview: greets you by Lagos time, four figures (users, active listings, to verify, open reports), then "Needs you" and "Manage" lists.
- Launch readiness: the score with its status, eight figures, checks sorted with fails first (each shows value against target), public launch targets as progress lines, latest listings.
- Listings: ruled search line and status filter words; each row has its tags, then a status select, Proof / Visited / Demo / Risk toggles, AI proof and an open link. Controls wrap under the row on mobile.
- Verifications and Reports: list on the left, detail on the right behind a hairline (on mobile the detail opens above the list with a Close link). Reports filter words show counts. A report in "reviewing" now shows its actions instead of a "Dismissed" label.
- Users: search, role filter words, avatar initial, role and verification tags, Suspend / Reactivate.
- Admin login: the same roofline shell as the public log in, with the same admin-only check.
- API calls and data shapes are unchanged on every page. Light mode follows the homepage theme.

Files
- src/components/admin/AdminFrame.tsx (new)
- src/components/admin/admin.css (new)
- src/app/(admin)/admin/page.tsx, launch, listings, verifications, reports, users, login/page.tsx (replaced)

Shared files: none changed. The admin pages import the existing dashboard.css, RooflineHome helpers, AuthShell and auth.css as they are.
