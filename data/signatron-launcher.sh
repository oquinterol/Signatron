#!/bin/bash
# Signatron launcher script

URL="http://localhost:5000"
SIGNATRON_DIR="__SIGNATRON_DIR__"

# Check if container is running, if not start it
if ! curl -s --connect-timeout 2 "$URL" > /dev/null 2>&1; then
    if [ -d "$SIGNATRON_DIR" ]; then
        (cd "$SIGNATRON_DIR" && docker compose up -d) &>/dev/null
        sleep 3
    fi
fi

# Open in GNOME Web (single instance)
epiphany --new-window "$URL" &>/dev/null &
disown
exit 0
