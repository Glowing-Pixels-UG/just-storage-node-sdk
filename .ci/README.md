This directory contains CI helper assets.

generate-corepack-yarn.sh

- Usage: run locally to produce a Corepack tarball for Yarn 4.12.0
  ./generate-corepack-yarn.sh
- Commit the generated file `.ci/corepack-yarn-4.12.0.tgz` to the repository on the branch you want to use it from.

Purpose

- The CI workflow will use this tarball as an offline fallback if `repo.yarnpkg.com` is unreachable.
- Keeping the tarball in the repo avoids unexpected CI failures during registry outages.
