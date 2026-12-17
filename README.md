# Assem Mohsen — Portfolio

A static site (HTML, CSS, vanilla JS with GSAP, ScrollTrigger and Lenis) plus one PHP file for the contact form. There's no build step: upload the folder and it runs.

## Deploy to Hostinger

1. In hPanel, open **Files → File Manager** for your domain and go to `public_html`.
2. Upload `portfolio.zip`, extract it into `public_html` and delete the zip. `index.html` must sit directly inside `public_html`.
3. No domain yet? The site works on Hostinger's temporary domain as it is. The contact form sends from `no-reply@<current domain>` automatically.
4. When you have a domain, add these back with the full address (e.g. `https://example.com/`):
   - in `index.html`: `<link rel="canonical">`, `<meta property="og:url">`, a full URL for `og:image` and `twitter:image` (link previews need it), and `"url"` in the JSON-LD block
   - in `robots.txt`: a `Sitemap:` line pointing to a `sitemap.xml` that lists the page
   - optionally create a `no-reply@` mailbox in **Emails** and set it as `FROM_EMAIL` in `contact.php`, so mail is less likely to land in spam
5. Enable SSL for the domain (hPanel → Security → SSL). `.htaccess` already redirects HTTP to HTTPS.
6. Test the form. If a message doesn't arrive, Hostinger may be blocking PHP `mail()` on your plan. Switch `contact.php` to SMTP with PHPMailer and the mailbox from step 4. If the server can't send, the form falls back to opening the visitor's email app.

## Update content

- All text is in `index.html`. Each section is marked with a `<!-- ===== NAME ===== -->` comment.
- CV: replace `assets/cv/Assem-Mohsen-CV.pdf`, keeping the file name.
- Project screenshots: `assets/img/projects/<name>-800.webp` and `-1600.webp` (16:10).
- Stack section: each skill button lists where it was used in `data-used="gymivida pharos …"`. The keys match `data-key` in the "resolved in" panel.

## Structure

```
index.html          page markup, SEO and structured data
404.html            not-found page
contact.php         contact endpoint (validation, honeypot, rate limit)
.htaccess           compression, caching, HTTPS, security headers
assets/css/main.css design tokens, components, responsive rules
assets/js/main.js   split text, hero graph, smooth scroll, animations, form
assets/vendor/      gsap, ScrollTrigger, lenis (self-hosted)
assets/fonts/       Bricolage Grotesque, Geist, Geist Mono, Instrument Serif (self-hosted)
```

Motion is turned off for visitors with `prefers-reduced-motion`. The custom cursor and magnetic buttons only run on mouse or trackpad devices.
