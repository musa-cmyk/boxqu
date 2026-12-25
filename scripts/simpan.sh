#!/usr/bin/env bash
# Menyimpan perubahan data/ ke main. Diulang bila robot lain menyimpan lebih dulu.
set -euo pipefail
git config user.name "github-actions[bot]"
git config user.email "41898282+github-actions[bot]@users.noreply.github.com"
git add data
git diff --cached --quiet && { echo "Tidak ada perubahan."; exit 0; }
git commit -qm "$1"
for ke in 1 2 3 4 5; do
  git push -q origin HEAD:main && exit 0
  sleep $((ke * 2))
  git pull -q --rebase -X theirs origin main
done
echo "Gagal menyimpan setelah 5 kali." >&2
exit 1
