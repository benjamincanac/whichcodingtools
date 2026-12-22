#!/usr/bin/env bash
# Vercel ignored build step: exit 0 skips the build, exit 1 builds.
# Content-only commits are skipped, they go live through /api/revalidate.
PREV=${VERCEL_GIT_PREVIOUS_SHA:-HEAD^}
git cat-file -e "$PREV^{commit}" 2>/dev/null || git fetch --quiet --unshallow 2>/dev/null || true
# A redeploy has the same commit on both sides, so the diff is empty. Build it, it is how env changes ship.
[ "$(git rev-parse "$PREV" 2>/dev/null)" = "$(git rev-parse HEAD)" ] && exit 1
git diff --quiet "$PREV" HEAD -- . ':(exclude)content/' && exit 0 || exit 1
