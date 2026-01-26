#!/usr/bin/env bash
set -euo pipefail

# Generates a Corepack tarball for yarn@4.12.0 and places it in .ci/
# Run locally and commit the resulting .ci/corepack-yarn-4.12.0.tgz to the repo.

VERSION=4.12.0
OUTFILE=".ci/corepack-yarn-${VERSION}.tgz"

echo "Packing yarn@${VERSION} with corepack into ${OUTFILE}"
corepack pack yarn@${VERSION} -o "${OUTFILE}"

echo "Done. Commit ${OUTFILE} to the repository to enable CI fallback when the registry is down."
