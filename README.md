# Mubaseer Ahamed

The existing Vercel site publishes main at https://mubaseer-portfolio.vercel.app/. Run npm.cmd ci on a fresh checkout, npm.cmd test for isolated authorization and upload checks, npm.cmd run build for the public dist directory, and npm.cmd start for the local site. Use Node 22.12+ or 24+. Never serve the repository root. Vercel serves dist and the single /api/admin function, also routed from /admin.

## Manage projects locally

1. Run npm.cmd start in this checkout with GitHub CLI signed in as MubaseerAhamed. Visit http://127.0.0.1:4173/admin and paste the one-time code printed in that terminal. Restart the server for a new code. Never share that code. The server uses the active gh account and checks numeric ID 194363063 on every private request.
2. Choose Add project or Edit. Fill in title, category, summary and comma-separated technologies. Include only verified dates and HTTPS links. A still PNG, JPEG or WebP up to 2 MB needs a description. The server converts it to WebP. Use Preview and Save draft. Cancel abandons unsaved form changes. Move up and Move down reorder the list. Featuring an entry moves it first in the gallery. Delete requests confirmation before changing the draft.
3. Drafts survive reloads in the same tab. Keep the whole draft under 3.9 MB including encoded images. Closing the tab, discarding or logging out can erase drafts. Never enter secrets. The editor reads the latest GitHub main even when running locally. If main changed, retain your edits separately, discard the stale draft, reload and reapply.
4. Publish saved list and confirm to commit the list and images atomically against the loaded main commit. Protected branch errors may yield a review PR. Respect any required review. Check GitHub and Vercel deployment status and verify the live gallery before announcing publication. Pull main to refresh the local checkout. Log out and stop the local process when finished.

## Optional production activation

Without all settings, production and previews deny private access. Previews always remain disabled. In GitHub developer settings create an OAuth App with homepage https://mubaseer-portfolio.vercel.app/ and callback https://mubaseer-portfolio.vercel.app/admin?action=callback . No repository scope is requested at login. On the existing Vercel project set production-only PORTFOLIO_CLIENT_ID and PORTFOLIO_CLIENT_SECRET from this app, SESSION_SECRET from a password manager (at least 32 random bytes encoded as hex), and PROJECT_TOKEN from a fine-grained GitHub token limited to MubaseerAhamed/Mubaseer-Portfolio with Contents read/write and Pull requests read/write if protected-branch PRs are needed. Keep these outside Git. Redeploy the same project. Test sign-in and logout at /admin. Sessions last 30 minutes. Rotate secrets on suspected exposure. The in-memory request limit applies per warm instance.

## Content and assets

Update the public biography in index.html. Leave sample documents and unverifiable certificates out. For verified credentials only, add entries to data/certificates.json with title, issuer, date (YYYY-MM-DD), preview (images/filename.webp) and optional HTTPS link. Add the preview file under images. The build hides the section if empty.

DM Sans uses DM-Sans-LICENSE.txt. Technology marks come from Devicon (MIT notice copied to logos/LICENSE.txt), except for the custom Power BI bar illustration. Marks belong to their owners. SVG portfolio illustrations are original. The four thumbnails show the linked demos. The contact form uses the existing Formspree endpoint. Browser checks should intercept all submissions.

## Reference and release notes

Measured the direct WeDu canvas at 1440px with a 132px header, regular Alfabet hero at 40.5/48.6px, section titles at 33.75/37.13px and Neue Haas Unica Pro navigation at 15.75/22.05px. Intro text measured 18/25.2px, header button 126 × 43 and hero button 132 × 47. Mobile stacked the illustration before copy. Adaptations include the three-line headline, DM Sans, compact mobile menu, golden diagonal About and pink tools sections. Entry effects use the brief's 15% threshold and 1200ms fallback easing once per element. Exact Wix easing, replay, breakpoints and hover timing were not established.

The previous production commit was dd71db4b5b140ac509ce7ca7debbd7d7a20540b7. To roll back a squash release, create a branch from main, git revert the squash SHA, review, and merge through a PR. For immediate recovery restore the prior production deployment in the existing Vercel project. Never force push.
