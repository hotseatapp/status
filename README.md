# hotseat status page

Public page at https://status.hotseat.global (GitHub Pages from this repo), linked
from the brand portal footer. Hosted apart from hotseat (Cloudflare + Supabase) so
it keeps working when hotseat is down. Launch list 5.4; incident steps are in the
main repo's OPERATIONS.md.

- `index.html`: the page. Checks each part from the visitor's browser on load
  and every minute, shows the last 30 days from `history.json`, and incidents.
- `.github/workflows/check.yml` + `scripts/check.mjs`: the outside check, about
  every 5 minutes; commits `history.json` only when a part changes state.
- `scripts/incident.mjs`: post and update incidents (`incidents.json`).

Public repo on purpose: nothing secret here, and public repos run the check for free.
