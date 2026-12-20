# Mubaseer Ahamed’s portfolio

Static HTML, CSS and JavaScript. No build step, database, or client-side GitHub credentials. DM Sans is served locally under the SIL Open Font License in DM-Sans-LICENSE.txt.

- [Public site](https://mubaseer-portfolio.vercel.app/) tracks the original release while v2 is under review.
- [Review branch](https://github.com/MubaseerAhamed/Mubaseer-Portfolio/tree/feature/portfolio-v2) starts at `dd71db4b5b140ac509ce7ca7debbd7d7a20540b7`.
- Run `npx.cmd --yes http-server . -a 127.0.0.1 -p 4173 -c-1` from the project root. Visit [the portfolio](http://127.0.0.1:4173/) or [the project editor](http://127.0.0.1:4173/manage/). Use HTTP so modules and JSON can load.
- Run `node validate.mjs` to check the data and local image files.

## Add or update a project

1. On the latest preview, open **Manage projects** in the footer. The editor is public. Only GitHub contributors with permission can publish. Changes stay in the current browser and origin. A different preview URL has separate storage.
2. Click **Add project**, enter a title, summary, category and comma-separated skills. Add a case study and HTTPS links if available. Leave both image fields empty for an automatic illustration.
3. For a custom cover, use a square image. Choose the file after entering the title, enter an image description and download the WebP **before** saving. Only the path survives reload. [Upload the WebP to images](https://github.com/MubaseerAhamed/Mubaseer-Portfolio/upload/feature/portfolio-v2/images) with its exact filename on the review branch. The editor does not upload files.
4. Click **Save to draft list**. Use the arrows to reorder projects. One featured project can appear first. Undo reverses list changes in the current session. **Download draft backup** saves your list and any unfinished form for manual recovery.
5. Check the [latest JSON](https://github.com/MubaseerAhamed/Mubaseer-Portfolio/blob/feature/portfolio-v2/data/projects.json) and pending pull requests. Reload and export compare with the JSON served at your current origin. A local checkout or an older immutable preview cannot detect newer unpublished commits. If warned, download a backup, open the latest preview, refresh and reapply your changes.
6. Choose **Copy updated projects** or **Download JSON**. If copying is blocked, use Ctrl+C on the selected text. [Open GitHub editor](https://github.com/MubaseerAhamed/Mubaseer-Portfolio/edit/feature/portfolio-v2/data/projects.json), click in the file, press Ctrl+A then Ctrl+V. Compare the diff, especially unrelated entries. If another contributor’s work would be lost, cancel and reconcile before continuing.
7. Commit to the review branch or propose a pull request. Check the new Vercel preview, including the uploaded image. Production requires separate approval. Before retiring the review branch, update the upload and edit links in manage/index.html and this guide to the next publishing branch.

## Profile and contact

Edit index.html for the introduction, experience, skills, social links, email and About text. Replace images/portrait.webp with an optimized square portrait and update its alt text. Update images/social.png and the canonical and social metadata if the name or domain changes. Keep the email fallback in form.html in sync. Its POST target is the original Formspree endpoint.

The old assests/resume-example.pdf is a sample for another person. Leave it unlinked. To enable a résumé, add a reviewed public PDF to the repository, then replace the About contact action with a link to that file using the download attribute. Do not include private contact information.

## Review and rollback

The original main branch remains separate. To reverse the redesign on a branch where it was committed, use git revert with the redesign commit ID. For a later squash merge, revert the squash commit instead. Review the revert on a branch before publishing. Never force-push main.
