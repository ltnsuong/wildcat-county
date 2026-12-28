#!/bin/sh
# Xcode Cloud runs this after it has fetched the project: let Xcode fetch the Capacitor package itself if it does not accept Package.resolved.
defaults delete com.apple.dt.Xcode IDEPackageOnlyUseVersionsFromResolvedFile 2>/dev/null
defaults delete com.apple.dt.Xcode IDEDisableAutomaticPackageResolution 2>/dev/null
exit 0
