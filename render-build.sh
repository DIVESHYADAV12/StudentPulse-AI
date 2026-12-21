#!/usr/bin/env bash
set -euo pipefail
python -m pip install -r server/requirements.txt
npm --prefix client ci
VITE_ENABLE_DEMO_LOGIN=false npm --prefix client run build
