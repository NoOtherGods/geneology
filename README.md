# Family tree

An interactive family history: fan chart and pedigree, document viewer with highlighted passages and translations, timeline, map and written summary.

Run it with `python3 -m http.server -d app` and open http://localhost:8000. There is no build step.

## Your data

The app loads `app/data/family.json` if it exists, otherwise the fictional demo in `app/data/demo.json`, which shows the format. You can also import a GEDCOM file from the Add button; that copy stays in your browser.

**This repository is public.** `family.json`, `app/data/family/` (scans) and `.ged` files are git-ignored so that details of living relatives aren't published. Keep it that way unless the repository becomes private.

Each person has an `evidence` value: `documented` (a record supports them), `probable`, or `unproven`. Weaker evidence is drawn paler.

## Sources

Coastlines: Natural Earth, via `world-atlas`. Town coordinates: GeoNames (CC BY 4.0), via `all-the-cities`. `tools/` holds the scripts that build the map and demo files.
