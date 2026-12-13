# Folio round 2 (parent 13:38) - state at 13:42

## DONE in patch.py: header INSIDE the circle (item 1)
Working, verified at 1440x900 (frame v3shots/h1440/1440-01-orbit.png): 7 books ring the
header, none crossing it, ring centred on the header, stage still 100vh (no scroll needed).
How it works now (all inside the buildPath replacement in patch.py):
- #stage is position:absolute inset:0; .hero is position:absolute; body is position:relative.
- size() reads stage.clientWidth/clientHeight instead of innerWidth/innerHeight.
- The header is vertically centred in the stage (hero.style.paddingTop = (H-hh0)/2).
- The header box is measured with Range over each `h1 i` and over `.sub`. Element rects do
  NOT work: h1/i/p are block-level, so their rects span the full 1440 width and R came out
  ~880 with a 1944px stage. Ranges hug the text (h1 ~540..900, sub 568..872).
- R = max(halfW + BW*.85, halfH + BH*.85) + 24, cx = W/2, cy = H/2, ax = ay = R.
- If 2*(R+BH*.9+16) > innerHeight the stage and body grow to that height and the hero
  re-centres, so the ring still fits (kept for narrow/short viewports).

## REMAINING
1. One book (AI Voice Assistant, top centre) reads almost invisible at 1440: it sits at the
   far side of the ring and the depth fog fades it. Reduce the fog/opacity falloff or pull the
   ring's z spread in so every book stays legible.
2. Row -> circle intro (`formT` still unused): books start in a straight row at the ring's
   centre line, ease into the ring over 1.2s (easeInOutCubic), rotation starts after formT=1.
3. Real page fold: three panels + crease highlight, staggered 90ms, instead of two rotations.
4. Phone 390x844: ring must not clip at the edges and the bottom band must go; check with
   `node v3/probe2.mjs 390 844` for book centres, then a frame.
5. Publish (route in the section below), then live bytes + md5 + frames at 390 and 1440.
6. Repo root cleanup: 3-index.html, 4-index.html and the old staging files.

## Verify
cd /downloads/build/folio && (python3 -m http.server 8097 --bind 127.0.0.1 & echo $! > /tmp/srv.pid) && sleep 1 && node v3/t3.mjs <w> <h> /downloads/build/folio/v3shots/<dir>; kill $(cat /tmp/srv.pid)
Probes: node v3/probe.mjs <w> <h> (stage/hero boxes), node v3/probe2.mjs <w> <h> (book centres).

## Publish route (works)
1. /upload/main, upload-file on the "Choose your files" input, file lands as `<n>-index.html`.
2. Fill Commit summary, click the LAST `button "Commit changes"`, confirm current_url leaves.
3. Open /edit/main/1-index.html, wait-for-selector .cm-content, execute-js: fetch raw temp,
   focus .cm-content, select all contents, document.execCommand('insertText',false,text).
4. Click "Commit changes...", fill the "Commit message" textbox, click "Commit changes".
5. Verify with raw fetch byteLength + md5 from the Pages URL, then /delete/main/<temp>.

## Restore point
index.live.html = the live v6c build (901,259 bytes, md5 331fcd4d0f3f9d346834149c23027e2d).
