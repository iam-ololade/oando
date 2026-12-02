# Oando Foundation — homepage (draft preview)

Static HTML/CSS/JS build of the Figma homepage + slide-out menu.

## Putting it live on GitHub Pages (about a minute)
GitHub doesn't unpack zip files, so upload the files, not the zip:

1. Unzip the download. You get `index.html`, `README.md`, `.nojekyll` and the `assets`, `css`, `js` folders.
2. On github.com create a new **public** repository (e.g. `oando-homepage`). Don't add a README.
3. On the empty repo page click **uploading an existing file**, then drag in everything from the
   unzipped folder (the files and the three folders), and click **Commit changes**.
   On a Mac, press Cmd+Shift+. in Finder to show `.nojekyll`; it's optional, the site works without it.
4. Go to **Settings → Pages**, set Source to **Deploy from a branch**, branch **main**, folder **/ (root)**, **Save**.
5. After about a minute the site is live at `https://<your-username>.github.io/oando-homepage/`
   (the link also appears at the top of Settings → Pages).

All asset paths are relative, so it works from that sub-path. Menu and footer links point to
routes like `/about` that don't exist yet; they'll 404 until those pages are built.

## Other ways to view it
- Netlify: drag the unzipped folder onto https://app.netlify.com/drop for a shareable link.
- Locally: in this folder run `python3 -m http.server 8000`, then open http://localhost:8000
  (double-clicking `index.html` mostly works, but the videos and scroll effects need a server).

The page loads GSAP, ScrollTrigger, SplitText and Lenis from cdn.jsdelivr.net, so it needs an
internet connection for smooth scrolling and scroll effects (it still reads fine without them).

## Structure
- `index.html` – page markup (links follow the agreed sitemap routes)
- `css/styles.css` – design tokens + layout; fluid sizing (no max width), responsive down to mobile
- `js/main.js` – menu, hero slideshow with background videos, carousels, count-up stats,
  scroll reveals, map pin cards, footer sign-up validation
- `js/motion.js` – smooth scrolling and scroll-linked effects (word reveals, staggered rows, parallax)
- `assets/` – logo, icons, Africa map (SVG); `assets/photos/` – photography; `assets/video/` – hero videos

## Still to do before launch
- Footer sign-up: wire the submit handler in `js/main.js` to the Foundation's email service.
- Photos and hero videos are AI-generated placeholders; replace them with real Foundation media.
- Slide 3 of the hero has no background video yet (it shows the photo).
- Map pin cards show each state's geopolitical zone; swap in real programme details if wanted.
