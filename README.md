# Mubaseer Ahamed

The existing Vercel site publishes main at https://mubaseer-portfolio.vercel.app/. Run npm.cmd ci on a fresh checkout, npm.cmd test for isolated authorization and upload checks, npm.cmd run build for the public dist directory, and npm.cmd start for the local site. Use Node 22.12+ or 24+. Never serve the repository root. Vercel serves only the public dist output. No project management API or launcher is deployed. The theme follows the operating system until a visitor chooses a preference, stored separately per origin.

## Manage projects locally

1. Double-click **Manage My Portfolio** on the Desktop, run Manage-My-Portfolio.cmd in the repository, or use npm.cmd run dashboard. The launcher checks the GitHub CLI account, verifies or starts the loopback server and opens http://127.0.0.1:4173/admin. Paste the one-time code shown in the launcher if prompted. It expires after five minutes. Reopen the shortcut for a fresh code. The server checks GitHub numeric ID 194363063 on every private request. Sessions last 30 minutes. Keep the code private. The existing npm.cmd start command still works.
2. Choose Add New Project or Edit. Fill in title, category, summary and comma-separated technologies. Include only verified dates and HTTPS links. A still PNG, JPEG or WebP up to 2 MB needs a description. The server converts it to WebP. Use Preview and Save draft. Cancel abandons unsaved form changes. Move up and Move down reorder the list. Featuring an entry moves it first in the gallery. Delete requests confirmation before changing the draft.
3. Drafts survive reloads in the same tab. Keep the whole draft under 3.9 MB including encoded images. Closing the tab, discarding or logging out can erase drafts. Never enter secrets. The editor reads the latest GitHub main even when running locally. If main changed, retain your edits separately, discard the stale draft, reload and reapply.
4. Choose Publish Changes, review the pending list and confirm to commit the list and images atomically against the loaded main commit. Protected branch errors may yield a review PR. Respect any required review. Check GitHub and Vercel deployment status and verify the live gallery before announcing publication. Pull main to refresh the local checkout. Log out and stop the local process when finished.

The dashboard checks the Vercel status of the GitHub commit and compares live project data with the submitted file. If verification times out, refresh and check the live site before retrying. Use Log out when finished. Type S and Enter in the launcher to stop the server. Pressing Enter alone leaves it running.

## Content and assets

Update the public biography in index.html. Leave sample documents and unverifiable certificates out. For verified credentials only, add entries to data/certificates.json with title, issuer, date (YYYY-MM-DD), preview (images/filename.webp) and optional HTTPS link. Add the preview file under images. The build hides the section if empty.

DM Sans uses DM-Sans-LICENSE.txt. Technology marks come from Devicon (MIT notice copied to logos/LICENSE.txt), except for the custom Power BI bar illustration. Marks belong to their owners. SVG portfolio illustrations are original. The four thumbnails show the linked demos. The contact form uses the existing Formspree endpoint. Browser checks should intercept all submissions.

## Reference and release notes

Measured the direct WeDu canvas at 1440px with a 132px header, regular Alfabet hero at 40.5/48.6px, section titles at 33.75/37.13px and Neue Haas Unica Pro navigation at 15.75/22.05px. Intro text measured 18/25.2px, header button 126 × 43 and hero button 132 × 47. Mobile stacked the illustration before copy. Adaptations include the three-line headline, DM Sans, compact mobile menu, golden diagonal About and pink tools sections. Entry effects use the brief's 15% threshold and 1200ms fallback easing once per element. Exact Wix easing, replay, breakpoints and hover timing were not established.

The production commit before the sticky header and local-only manager was 22dd76ebd0cc05feb755ef44113839df2530385d. To roll back a squash release, create a branch from main, git revert the squash SHA, review, and merge through a PR. For immediate recovery restore the prior production deployment in the existing Vercel project. Never force push.
