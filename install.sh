#!/bin/bash
set -e

SKILL_DIR="$HOME/.claude/skills/arbitrum-defi"

echo "Installing Arbitrum DeFi Intelligence skill..."

# Check if we're running from a cloned repo or via curl
if [ -f "$(dirname "$0")/SKILL.md" ]; then
  # Running from inside the repo — copy to skills directory
  SRC_DIR="$(cd "$(dirname "$0")" && pwd)"
  mkdir -p "$HOME/.claude/skills"

  if [ "$SRC_DIR" = "$SKILL_DIR" ]; then
    echo "Already in the skill directory."
  else
    echo "Copying from $SRC_DIR to $SKILL_DIR..."
    rm -rf "$SKILL_DIR"
    cp -r "$SRC_DIR" "$SKILL_DIR"
  fi
else
  echo "Error: Run this script from the repo root, or clone the repo first."
  echo ""
  echo "  git clone <repo-url> ~/.claude/skills/arbitrum-defi"
  echo "  cd ~/.claude/skills/arbitrum-defi && npm install"
  exit 1
fi

# Install dependencies
cd "$SKILL_DIR"
npm install --silent

echo ""
echo "Installed to $SKILL_DIR"
echo "Claude Code will auto-detect the skill from SKILL.md on next start."
echo ""
echo "Test it:"
echo "  cd $SKILL_DIR && npx tsx src/tools/chain-info.ts"
