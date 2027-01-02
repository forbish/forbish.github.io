# Maintenance

Use Python 3.10 or later. From the checkout root run `python scripts/check.py` and `trunk check --all`. Preview Markdown, inspect every destination signed out, and keep owner reviews local. Check the [contributor instructions](AGENTS.md) before changes.

Review pinned action updates before merging. Pull requests run on GitHub-hosted runners without deployment credentials.

To roll back, revert the change through a reviewed pull request. Verify the public result after the default branch checks finish.

## Gallery

Use the local server described in the README. Check keyboard focus, scrolling and reduced motion at phone and desktop widths. Every card opens a public repository. Check its anonymous URL, credits and image before adding it.

The [Pages workflow](.github/workflows/pages.yml) builds only the validated site directory. Select GitHub Actions as the source and protect the default branch and github-pages environment before deployment. Verify the deployed revision and check the live site after a release.

The Pages build reads the gallery version from the root VERSION file (MAJOR.MINOR.PATCH). Update it for interface releases. Scheduled project refreshes leave it unchanged. The unbuilt HTML omits the version.

## Refresh the cards

The Pages build uses the GitHub CLI with the read-only job token on pushes, manual runs and the daily 04:17 UTC schedule. Pull requests use the checked-in snapshot offline. The browser never calls the API. A failed query stops deployment and keeps the last successful site available.

Each run rebuilds projects.json and renders the same entries as static HTML. No card images are copied. The browser requests images directly from raw.githubusercontent.com at the default branch commit captured for that run. A new commit changes the URL on the next successful refresh. GitHub and browsers can still cache those URLs.

Public, non-archived originals owned by forbish need a repository name, canonical link, nonblank About description and a social preview. The TITLES map preserves product spelling. Eligible pins lead in profile order, then GitHub's most recently updated order. Missing fields remove a card, even the last one. Query errors fail the build. An image that cannot load hides the card in the browser.

1. Commit a static 2:1 assets/social-preview.jpg to the source project. JPEG, PNG, WebP and AVIF extensions also work. The first matching file wins in that order after JPG. The legacy docs directory is searched last. Use regular nonempty files, without symlinks or LFS pointers.
2. Optionally add a complete matching assets/portfolio-preview.svg, self-contained with embedded artwork and CSS animation. Use the same aspect ratio. WebP, APNG, GIF and AVIF are alternatives in preference order after SVG. The browser loads this as an image only when motion is allowed. Failed alternatives revert to the social preview. Keep the regular social file still for reduced motion.
3. Existing positional effects apply only to reviewed source blob IDs in OVERLAYS and turn off when art changes or a portfolio preview takes precedence. Check alignment before approving a replacement ID.

For a local refresh, authenticate gh and run REFRESH_GALLERY=true bash scripts/Build-Pages.sh with an empty output directory. Review projects.json and index.html together before copying them back to site. Scheduled builds change only the Pages artifact.

Canyon Flow manages frame timing, adaptive resolution and reduced motion in the embedded renderer. Preserve these behaviours when updating the local copy. Check the sticky header, phone landscape layout, keyboard focus and touch feedback.

The animated Dynamic Backgrounds tile is aligned to the 1280 Ãƒâ€” 640 preview. Recheck the tile position whenever that artwork changes. The inline rÃƒÂ©sumÃƒÂ© icon writes three lines, spins the diamond and flashes once on hover or keyboard focus. The page scrolls behind a fixed header. A single full-width mask fades the scroll area behind the header and stops below its rounded corners. Keep the fixed wallpaper inside the masked scroll area so the glass can sample it. The gallery follows the system colour scheme by default. The header toggle remembers an override locally until you switch back to the system colour scheme. The wallpaper changes palette with the panels while keeping its seed. Verify light and dark during scrolling. Verify visible blur as well as computed styles. Test opaque fallbacks and reduced transparency. Recheck the cursor and drive light overlays when changing the sh-helpers or win-volume-calc artwork. Check the first card after narrow reloads and scroll in both directions with a card highlighted. Its edges should fade with the card and the strip above the header should stay clear. The two buttons stay together beside the title or below the centred title. Short screens use a static header without the fade. Check both motion preferences and use a mouse on a touch-capable device when testing hover and press states.

## GlassKitPreset

Load the versioned jsDelivr stylesheet once before gallery.css. Keep anonymous CORS, no-referrer and the data-glasskit-preset body scope. The offline build checks the URL and SHA-384 integrity attribute against glasskit-preset.lock.json. Rendering the preset requires network access or a warm browser cache.

Before the build, Pages verifies the supplier CLI against its pinned SHA-256 and runs it outside the checkout with Node 24. The release command checks the historical archive for v1 or the standalone CSS asset metadata for v2 and later. Its CDN URL and integrity must match the lockfile. Review the CLI commit and digest together, separately from Renovate stylesheet updates. Major updates require manual review.

For upgrades, verify the CDN bytes against the release CSS, retain both MIT notices upstream and update the lock and HTML together. Check both themes, focus and contrast. Revert the delivery change to restore the previous bundle.

## Portfolio hostname

Cloudflare routes `portfolio.forb.sh/*` to the `forbish-portfolio` Worker over a proxied CNAME targeting `forbish.github.io`. Keep the GitHub Pages custom domain unset so other project sites retain their own URLs. The Worker serves only the gallery paths. Pages refreshes need no Worker deployment unless the file list changes.

Run `node --test worker/index.test.mjs` with Node 24 before uploading `worker/index.mjs` as an ES module. Deploy separately from Pages. To retire this alias, remove its DNS record before removing the route and Worker.
