FROM node:24-bullseye-slim

# Non-root user for safer builds
ARG USER=ci
ARG UID=1000
ARG GID=1000

RUN apt-get update && apt-get install -y --no-install-recommends \
    curl ca-certificates git build-essential python3 && \
    rm -rf /var/lib/apt/lists/* \
    && groupadd -g ${GID} ${USER} || true \
    && useradd -m -u ${UID} -g ${GID} ${USER} || true

# Install corepack if missing and prepare pnpm & yarn (done at runtime too)
RUN corepack enable || npm install -g corepack && corepack enable

# Create workspace
WORKDIR /workspace

# Add a lightweight entrypoint script (will be overridden by mounted repo)
COPY ./run-ci.sh /usr/local/bin/run-ci.sh
RUN chmod +x /usr/local/bin/run-ci.sh

USER ${USER}

ENV PATH="/home/${USER}/.local/bin:$PATH"

# Default entrypoint prints help
ENTRYPOINT ["/usr/local/bin/run-ci.sh"]
