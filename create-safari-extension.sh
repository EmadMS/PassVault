#!/bin/bash

echo "Passvault: Creating Safari Extension wrapper..."

# Check if Xcode is installed by checking for the converter tool
if ! xcrun -f safari-web-extension-converter > /dev/null 2>&1; then
  echo "Error: safari-web-extension-converter not found."
  echo "You must install the full Xcode app from the Mac App Store to build Safari extensions."
  echo "Once Xcode is installed, run this script again."
  exit 1
fi

xcrun safari-web-extension-converter extension --no-prompt --project-location safari-extension --app-name PassvaultSafari

echo "Successfully generated safari-extension/PassvaultSafari.xcodeproj"
echo "Open this project in Xcode and hit Build/Run to install it into Safari."
