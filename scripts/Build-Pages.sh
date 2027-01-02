#!/usr/bin/env bash
set -euo pipefail
output=${1:?Provide an empty output directory}
version=$(<VERSION)
if [[ ! "$version" =~ ^(0|[1-9][0-9]*)(\.(0|[1-9][0-9]*)){2}$ ]]; then
  echo "Expected MAJOR.MINOR.PATCH in VERSION" >&2
  exit 1
fi
python3 -B -m unittest discover -s scripts
python3 -B scripts/check.py
cp -R site/index.html site/gallery.css site/icons site/canyon-flow "$output/"
if [[ "${REFRESH_GALLERY:-}" == true ]]; then
  python3 scripts/gallery.py "$output"
else
  cp site/projects.json "$output/"
fi
css=$(sha256sum "$output/gallery.css")
sed -i "s|href=\"gallery.css\"|href=\"gallery.css?v=${css:0:12}\"|" "$output/index.html"
sed -i "s/<!--gallery-version-->/ - v${version}/" "$output/index.html"
grep -Fq "forbish/forbish.github.io - v${version}</span></a>" "$output/index.html"
python3 -B scripts/check.py "$output"
