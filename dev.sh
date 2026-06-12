#!/usr/bin/env bash

# Codex Locus - Unified Local Development Bootstrapper
# This script boots the Django backend, Next.js frontend, and Tailwind watcher in parallel.

# Source NVM if available to ensure Node v18+ is used
if [ -f "$HOME/.nvm/nvm.sh" ]; then
    . "$HOME/.nvm/nvm.sh"
    nvm use stable || nvm use default || true
fi


# Clean up background processes on exit
cleanup() {
    echo ""
    echo "=== Shutting down all development servers... ==="
    kill $(jobs -p) 2>/dev/null
    exit 0
}
trap cleanup SIGINT SIGTERM EXIT

echo "=== [1/3] Releasing occupied ports (8000, 3000) ==="
# Find and terminate processes listening on port 8000 (Django)
DJANGO_PID=$(lsof -t -i:8000)
if [ ! -z "$DJANGO_PID" ]; then
    echo "Killing old Django process on port 8000 (PID: $DJANGO_PID)"
    kill -9 $DJANGO_PID 2>/dev/null || true
fi

# Find and terminate processes listening on port 3000 (Next.js)
NEXT_PID=$(lsof -t -i:3000)
if [ ! -z "$NEXT_PID" ]; then
    echo "Killing old Next.js process on port 3000 (PID: $NEXT_PID)"
    kill -9 $NEXT_PID 2>/dev/null || true
fi

echo "=== [2/3] Initializing Django Backend Server ==="
if [ -d ".venv" ]; then
    source .venv/bin/activate
fi

# Run migrations to ensure DB schema is up to date
python manage.py migrate

# Boot Django server in the background
python manage.py runserver 0.0.0.0:8000 &
DJANGO_SERVER_PID=$!

echo "=== [3/3] Starting Tailwind CSS Watcher & Next.js Frontend ==="
# Boot the root Tailwind compiler (Django traditional views)
npm run dev &
TAILWIND_WATCH_PID=$!

# Boot the Next.js frontend
cd frontend
npm run dev &
NEXT_DEV_PID=$!

echo "======================================================="
echo "Codex Locus is booting!"
echo "Backend:  http://localhost:8000"
echo "Frontend: http://localhost:3000"
echo "Press Ctrl+C to terminate all services."
echo "======================================================="

# Wait for user to terminate the session
wait
