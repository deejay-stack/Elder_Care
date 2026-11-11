#!/bin/sh
set -eu

# Only disposable framework files belong here. Durable uploads need an external
# private filesystem adapter; see docs/vercel.md before accepting real uploads.
umask 077
mkdir -p \
    "${LARAVEL_STORAGE_PATH}/framework/cache/data" \
    "${LARAVEL_STORAGE_PATH}/framework/sessions" \
    "${LARAVEL_STORAGE_PATH}/framework/views" \
    "${LARAVEL_STORAGE_PATH}/logs" \
    "${LARAVEL_STORAGE_PATH}/app/private" \
    "${XDG_CONFIG_HOME}" \
    "${XDG_DATA_HOME}"

# No migrations, seeding, key generation, config caching or background daemons.
exec "$@"
