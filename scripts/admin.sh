#!/usr/bin/env bash
# The owner's commands on the ranking of the running game: ./scripts/admin.sh pending | approve 3 | ban npub1... (alone, it lists them)
exec docker exec dinopixel node server/admin.mjs "$@"
