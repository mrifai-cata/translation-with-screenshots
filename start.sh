#!/bin/bash
KEYS="${1:-docs/keys/sample-keys.json}"
node bin/run.js --repo=/home/riefive/Documents/samba-technologies/works/backoffice-v2-fe --keys="$KEYS" --shots --fe-host=https://gyg.sgp1.samba-technologies.xyz/backoffice-gro --viewport=1280x800
