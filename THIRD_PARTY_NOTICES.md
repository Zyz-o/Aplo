# Third-party notices

Aplo is distributed under GNU GPL version 3. The installed app includes LICENSE, this notice, and CorrespondingSource.zip in Contents/Resources. The archive contains the sources, assets and scripts used to build it. No warranty is provided. See LICENSE for details.

The current build uses Aplo's AppNameIndex, AppReading and LauncherSounds implementations. The four files listed below were removed from the build and source tree after commit `734dcef`.

## Historical use of LaunchNext

Earlier Aplo builds included code from LaunchNext by RoversX and contributors, based on LaunchNow by ggkevinnnn and contributors.

Upstream: https://github.com/RoversX/LaunchNext
Revision: d3dd4a39335bc7d46f01545692cd672e7e1ee0e2
License: GNU General Public License version 3 (see LICENSE).

The following files came from LaunchNext/LaunchNext/Search:
- Sources/Vendor/LaunchNextSearch/FuzzyMatcher.swift
- Sources/Vendor/LaunchNextSearch/SearchIndexEntry.swift
- Sources/Vendor/LaunchNextSearch/CJKTransliterator.swift

The original integration used unmodified SearchIndexEntry.swift and CJKTransliterator.swift. Aplo 3.12.0 added a prepared-query scoring entry point to FuzzyMatcher.swift to reuse query normalization. Aplo 3.12.2 added Sendable conformance to SearchIndexEntry for background indexing.

Aplo 3.2 adapted LaunchNext/LaunchNext/SoundManager.swift as Sources/Vendor/LaunchNextSound/SoundManager.swift. It connected playback to LauncherModel preferences, removed the voice-feedback dependency and added volume control, navigation throttling and MainActor isolation. The upstream GPL-3.0 license and attribution apply to these historical sources.
