#!/usr/bin/env bash
# lfc installer — clone, install, link
set -euo pipefail

LFC_DIR="${LFC_DIR:-$HOME/.lfc}"

# Check bun
if ! command -v bun &>/dev/null; then
  echo "bun not found — installing..."
  curl -fsSL https://bun.sh/install | bash
  export PATH="$HOME/.bun/bin:$PATH"
fi

# Clone or update
if [ -d "$LFC_DIR" ]; then
  echo "Updating lfc..."
  cd "$LFC_DIR" && git pull
else
  echo "Installing lfc..."
  git clone https://github.com/gyrusdentatus/lfc.git "$LFC_DIR"
  cd "$LFC_DIR"
fi

bun install
bun link

echo ""
echo "✓ lfc installed. Run 'lfc --help' to get started."
echo "  Set up auth: lfc auth setup --name default --public-key pk-lf-... --secret-key sk-lf-..."
