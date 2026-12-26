#!/bin/zsh
set -euo pipefail
project_dir="${0:A:h}"
build_dir="$project_dir/build"
case "$#:${1:-}" in
  0:) staging_parent="${TMPDIR:-/tmp}" ;;
  1:--bundle-only) staging_parent="$build_dir"; mkdir -p "$build_dir" ;;
  *) print -u2 "Usage: $0 [--bundle-only]"; exit 2 ;;
esac
staging_dir=$(mktemp -d "$staging_parent/.Aplo-build.XXXXXX")
trap 'rm -rf "$staging_dir"' EXIT
app_dir="$staging_dir/Aplo.app"
mkdir -p "$app_dir/Contents/MacOS" "$app_dir/Contents/Resources"
swift build --package-path "$project_dir" -c release --arch arm64 --product Aplo \
  -Xlinker -dead_strip
binary_dir=$(swift build --package-path "$project_dir" -c release --arch arm64 --show-bin-path)
cp "$binary_dir/Aplo" "$app_dir/Contents/MacOS/Aplo"
strip -x "$app_dir/Contents/MacOS/Aplo"
cp "$project_dir/Info.plist" "$app_dir/Contents/Info.plist"
xcrun swift "$project_dir/Scripts/draw-icon.swift" "$staging_dir/AppIcon.iconset" "$project_dir/Assets/IconPhoto.jpg"
iconutil -c icns "$staging_dir/AppIcon.iconset" -o "$app_dir/Contents/Resources/AppIcon.icns"
cp "$project_dir/LICENSE" "$project_dir/THIRD_PARTY_NOTICES.md" "$project_dir/CHANGELOG.md" "$app_dir/Contents/Resources/"
source_archive="$app_dir/Contents/Resources/CorrespondingSource.zip"
rm -f "$source_archive"
(
  cd "$project_dir"
  source_paths=(Sources Scripts Assets Tests Package.swift Info.plist build.sh test.sh LICENSE THIRD_PARTY_NOTICES.md README.md CHANGELOG.md BRAND_COMPATIBILITY.md LAUNCHNEXT_CONFIG_REVIEW.md)
  if git rev-parse --is-inside-work-tree >/dev/null 2>&1; then
    # Exactly the files that are built: tracked and new (non-ignored) files with their
    # working-tree contents, never ignored local leftovers such as .DS_Store or caches.
    git ls-files -z --cached --others --exclude-standard --deduplicate -- "${source_paths[@]}" |
      while IFS= read -r -d '' file; do [[ -f "$file" ]] && print -r -- "$file"; done |
      /usr/bin/zip -q -9 "$source_archive" -@
  else
    /usr/bin/zip -q -9 -r "$source_archive" "${source_paths[@]}" -x '*.DS_Store' '*/__pycache__/*' '*.pyc'
  fi
)
codesign --force --sign - "$app_dir"
codesign --verify --deep --strict "$app_dir"
if [[ "${1:-}" == "--bundle-only" ]]; then
  rm -rf "$build_dir/Aplo.app"
  mv "$app_dir" "$build_dir/Aplo.app"
  print "Built: $build_dir/Aplo.app"
else
  zsh "$project_dir/Scripts/install-local.sh" --from-stage "$app_dir"
fi
