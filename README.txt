VORTIXLY — WEBSITE PACKAGE
==========================

WHAT THIS IS
Every page of the site, the shared design file, the content file the admin
panel edits, and the small PHP endpoints the admin panel saves through.

HOW TO PUT IT ON HOSTINGER
1. hPanel > Websites > Manage > File Manager.
2. Open public_html and delete the placeholder files Hostinger puts there
   (default.php or index.html that is not this one).
3. Upload this zip, then extract it in public_html so that index.html sits
   directly inside public_html (not inside another folder).
4. Visit your domain. The homepage should appear with the video header.

THE ADMIN PANEL
1. Open https://yourdomain.com/admin.html
2. Sign in with the admin password you set. It is stored only as a hash, in
   admin/config.php (and the same hash in admin/auth.js for the offline
   check). The plain password is not in any file in this zip.
3. To change it later, open https://yourdomain.com/admin/set-password.php
   (it asks for the current password, then rewrites both files).
4. In the panel, fill in "Business email" and choose where enquiries go:
   WhatsApp, an email address, or a form endpoint URL.

HOW SAVING WORKS
- On Hostinger the site runs PHP, so the panel writes content.js directly.
  The panel says so at the top of the page.
- If you open the same folder on your own computer (no PHP), the panel
  cannot write to disk from a browser, so it downloads a new content.js.
  Put that file in the site folder, replacing the old one.
- content.js must be writable by PHP: 644 is enough on Hostinger. If saving
  fails with a permission error, set it to 644 (or 664) in File Manager.

VIDEO GALLERY
The 2D Videos & Animation page has a gallery filled from the admin panel:
Site admin > Video gallery. Add a video, give it a title, a file path or full
URL, and a poster image; use the arrows to reorder, untick to hide, Remove to
take it off the list. Videos and posters can be uploaded straight from the
panel when the site runs PHP (they land in assets/uploads). Until there is at
least one video, the page shows a short note instead of an empty grid.

WHAT THE PANEL CONTROLS
Every text on every page, every link, every image path, the order and
visibility of the homepage sections, the service list that feeds the 3D
book section and the services page, the video gallery, the contact details,
and the form's destination. What it does not control is the layout, the CSS and the
animations: those are in site.css, site.js and the page files.

FILES
index.html            homepage
about / services / work / contact / privacy / terms / 404
service-*.html        one page per service (10 of them)
site.css              shared design system for every page
site.js               applies content.js to the page, runs the form
content.js            ALL site content — the file the admin panel edits
map.js                labels for the admin panel only (not used by pages)
admin.html, admin.js  the admin panel
admin/config.php      admin password hash + paths
admin/auth.js         the same hash, used to check the password offline
admin/set-password.php  change the password
api/ping.php          tells the panel whether PHP saving is available
api/login.php         checks the password
api/save.php          writes content.js
api/upload.php        stores uploaded images in assets/uploads
.htaccess             no-cache for content.js, 404 page, compression
robots.txt            keeps the admin panel out of search engines

VIDEOS
1-vortixly-showreel-dec13-v2.mp4        the showreel on the homepage
3-vortixly-hero-background-dec13.mp4    the header background video
