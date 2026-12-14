# Spacia: roofline pages (student and remaining pages)

The rest of the app now uses the "Roofline home" dashboard look: the orange roofline across the top, a big title, then plain ruled lists. No cards inside cards. Light mode follows the homepage theme.

Frontend only. Every API call and data shape is unchanged.

Pages
- Viewings (/dashboard/viewings): "Waiting for reply" and "Answered" lists with photo, date, address, status. Students cancel or review; listers confirm or decline and see the student's phone.
- Messages (/messages): inside the dashboard frame. Two panes split by a hairline, orange bubbles for you. On phones the open conversation takes the full screen with a back button.
- Copilot (/copilot): one big request line, example prompts, ranked matches with "why it fits" and "check before viewing", total move-in on the right, questions to ask the lister.
- Saved (/dashboard/saved): listing cards with a Compare tick; picking 2 or 3 shows a plain side-by-side table. Lowest total and shortest walk are marked green.
- Secured (/dashboard/secured): deposit amount and status on each row; Confirm move-in, Request refund, Retry refund; listers get the student's contact, Cancel and refund, Retry payout.
- Schools (/schools): its own ruled index (no longer reuses the homepage section). School guide (/schools/[slug]): roofline title, photo, three facts, rooms near campus.
- Lister profile (/listers/[id]): name as title, five figures (trust score, rating, viewings, live rooms, open reports), a checklist of what Spacia has checked, live rooms.
- Privacy (/privacy): numbered ruled sections, small logo bar.
- Check email, Verify email: the auth roofline pages.
- Listing payment callback: roofline status page. No payment-provider wording. Success copy: "Your order reference will be emailed to you."

Files
- src/components/roofline/RooflinePage.tsx (new)
- src/components/roofline/roofline.css (new, rp-* classes only)
- the 12 page files listed in the zip

Shared files: none edited. DashboardShell, dashboard.css, RooflineHome, AuthShell and auth.css are imported as they are.
Skipped: /test-tour and /designs (internal).
