# TECHPULSE UGANDA

A responsive static website starter built with HTML, CSS and vanilla JavaScript.

## Included
- Responsive homepage and mobile navigation
- Article search and category filters
- Eight starter article pages rendered from `script.js`
- About, Contact, Privacy Policy and Disclaimer pages
- Basic SEO metadata, `robots.txt`, `sitemap.xml`, favicon
- Clearly marked ad placeholders (no ads are active)

## Preview locally
Open `index.html` in a browser. For a local server, run:

```bash
python3 -m http.server 8000
```

Then visit `http://localhost:8000`.

## Publish free with GitHub Pages
1. Create or sign in to a GitHub account.
2. Create a new public repository, for example `techpulse-uganda`.
3. Upload all files and folders in this project to the repository root.
4. In the repository, open **Settings → Pages**.
5. Under Build and deployment, choose **Deploy from a branch**, select `main` and `/ (root)`, then Save.
6. Wait for GitHub Pages to publish the site. The URL will usually look like `https://YOUR-USERNAME.github.io/techpulse-uganda/`.

If using a project URL with a path, update the sitemap to the exact public URLs. For AdSense, a custom domain may be more practical, but it is not mandatory in every case. Check Google's current site eligibility and verification requirements.

## Before publishing
- Replace `hello@techpulseuganda.example` in `script.js` with an email address you control.
- Replace the placeholder domain in `robots.txt` and `sitemap.xml` with your actual published URL.
- Review and customise the Privacy Policy and Disclaimer so they accurately describe the live site.
- Proofread and expand the starter articles. Add your own experience, examples, screenshots and reliable references. Do not publish thin, copied or automatically generated material as-is.
- Add a real author/editor identity and a clear editorial/contact process.
- Test every link and form on desktop and mobile.
- Consider adding a consent mechanism if required for your visitors, analytics or advertising setup.

## AdSense
There is no AdSense publisher ID or live ad code in this project. Do not invent one. Apply through your own AdSense account after the site has original, useful content and is ready for review. If approved, copy the exact ad code and `ads.txt` instructions supplied by Google into the site. Ad placeholders are not advertisements and do not earn revenue.

## Contact form
The form uses a `mailto:` link and opens the visitor's email app. It does not submit to a server or store messages. For a production contact form, connect a reputable form service or backend and update the privacy policy.
