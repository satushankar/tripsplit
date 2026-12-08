#!/usr/bin/env bash
# Run a SQL file on the Supabase project via the Management API (no dashboard).
# Needs SUPABASE_ACCESS_TOKEN and SUPABASE_PROJECT_REF in .env.local
set -euo pipefail
set -a; source .env.local; set +a
jq -n --rawfile q "$1" '{query: $q}' |
  curl -sS -X POST "https://api.supabase.com/v1/projects/$SUPABASE_PROJECT_REF/database/query" \
    -H "Authorization: Bearer $SUPABASE_ACCESS_TOKEN" -H 'Content-Type: application/json' --data @-
echo
