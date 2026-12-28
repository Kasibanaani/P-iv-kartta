#!/bin/sh
set -eu
cd "$(dirname "$0")"
node rinne.cjs
node selain.cjs
