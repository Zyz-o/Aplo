#!/bin/zsh
set -euo pipefail
project_dir="${0:A:h}"
build_dir="$project_dir/build"
mkdir -p "$build_dir"
staging_dir=$(mktemp -d "$build_dir/.Aplo-build.XXXXXX")
trap 'rm -rf "$staging_dir"' EXIT
app_dir="$staging_dir/Aplo.app"
mkdir -p "$app_dir/Contents/MacOS" "$app_dir/Contents/Resources"
swift build --package-path "$project_dir" -c release --arch arm64 --product Aplo
binary_dir=$(swift build --package-path "$project_dir" -c release --arch arm64 --show-bin-path)
cp "$binary_dir/Aplo" "$app_dir/Contents/MacOS/Aplo"
cp "$project_dir/Info.plist" "$app_dir/Contents/Info.plist"
xcrun swift "$project_dir/Scripts/draw-icon.swift" "$build_dir/AppIcon.iconset" "$project_dir/Assets/IconPhoto.jpg"
iconutil -c icns "$build_dir/AppIcon.iconset" -o "$app_dir/Contents/Resources/AppIcon.icns"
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
      /usr/bin/zip -q "$source_archive" -@
  else
    /usr/bin/zip -q -r "$source_archive" "${source_paths[@]}" -x '*.DS_Store' '*/__pycache__/*' '*.pyc'
  fi
)
codesign --force --sign - "$app_dir"
codesign --verify --deep --strict "$app_dir"
rm -rf "$build_dir/Aplo.app"
mv "$app_dir" "$build_dir/Aplo.app"
print "Built: $build_dir/Aplo.app"
