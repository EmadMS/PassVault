#!/bin/bash

# Setup paths
HOST_NAME="com.passvault.app"
DIR="$( cd "$( dirname "${BASH_SOURCE[0]}" )" && pwd )"
HOST_PATH="$DIR/desktop/host.js"

# Create the JSON manifest
MANIFEST="{
  \"name\": \"$HOST_NAME\",
  \"description\": \"Passvault Native Messaging Host\",
  \"path\": \"$HOST_PATH\",
  \"type\": \"stdio\",
  \"allowed_origins\": [
    \"chrome-extension://*/*\"
  ]
}"

# Ensure it's executable
chmod +x "$HOST_PATH"

# Paths for Chrome, Brave, Edge on Mac
CHROME_DIR="$HOME/Library/Application Support/Google/Chrome/NativeMessagingHosts"
BRAVE_DIR="$HOME/Library/Application Support/BraveSoftware/Brave-Browser/NativeMessagingHosts"
EDGE_DIR="$HOME/Library/Application Support/Microsoft Edge/NativeMessagingHosts"

mkdir -p "$CHROME_DIR" "$BRAVE_DIR" "$EDGE_DIR"

echo "$MANIFEST" > "$CHROME_DIR/$HOST_NAME.json"
echo "$MANIFEST" > "$BRAVE_DIR/$HOST_NAME.json"
echo "$MANIFEST" > "$EDGE_DIR/$HOST_NAME.json"

# Firefox requires a slightly different format (allowed_extensions instead of allowed_origins)
# To make it simple, we'll just register it for Chrome-based browsers right now.
# To support Firefox properly, we'd need the extension ID from the Addon Store.

echo "Native Messaging Host installed for Chrome, Brave, and Edge."
