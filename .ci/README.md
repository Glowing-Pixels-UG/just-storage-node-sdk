This directory contains CI helper assets.

generate-corepack-yarn.sh

- Usage: run locally to produce a Corepack tarball for Yarn 4.12.0
  ./generate-corepack-yarn.sh
- Commit the generated file `.ci/corepack-yarn-4.12.0.tgz` to the repository on the branch you want to use it from.

Purpose

- The CI workflow will use this tarball as an offline fallback if `repo.yarnpkg.com` is unreachable.
- Keeping the tarball in the repo avoids unexpected CI failures during registry outages.
Local containerized CI

- Build the same image used in GitHub Actions and run tests locally using your preferred package manager:

  # Build the image

  docker build -t just-storage-node-sdk-ci:latest .ci/docker

  # Run tests with yarn

  docker run --rm -v "$(pwd):/workspace" -w /workspace just-storage-node-sdk-ci:latest /usr/local/bin/run-ci.sh yarn

  # Run tests with pnpm

  docker run --rm -v "$(pwd):/workspace" -w /workspace just-storage-node-sdk-ci:latest /usr/local/bin/run-ci.sh pnpm

  # Run tests with npm

  docker run --rm -v "$(pwd):/workspace" -w /workspace just-storage-node-sdk-ci:latest /usr/local/bin/run-ci.sh npm

The image includes Corepack and can prepare both Yarn and pnpm at runtime. This is useful if your host is missing Corepack or package managers, or if you need a hermetic environment that mirrors CI.
Publishing the CI image to GHCR

We publish the CI helper image to GitHub Container Registry for faster CI runs and reproducible images. The workflow `.github/workflows/ci-image-publish.yml` will build and push the image to `ghcr.io/<org>/just-storage-node-sdk-ci:latest` on pushes to `main`, or you can trigger it manually via the "Run workflow" button. Ensure `GITHUB_TOKEN` has `packages: write` permission (default usually works).
