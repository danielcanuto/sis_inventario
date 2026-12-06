#!/usr/bin/env bash

# Codex Locus - Homologation/Production Build Script
# This script compiles Tailwind CSS v4 assets and runs collectstatic.

# Exit immediately if a command exits with a non-zero status
set -e

echo "=== [1/2] Compiling Tailwind CSS v4 assets ==="
npm run build

echo "=== [2/2] Collecting Django static files ==="
if [ -d ".venv" ]; then
    echo "Using virtualenv .venv/bin/python"
    .venv/bin/python manage.py collectstatic --no-input
else
    echo "Using system python"
    python manage.py collectstatic --no-input
fi

echo "=== Build and assets collection completed successfully! ==="
