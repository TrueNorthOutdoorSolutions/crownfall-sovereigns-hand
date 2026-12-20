# Private champion models

The game repository contains the loader. Keep the art checkout, model server and
runtime directory outside this repository and all public build outputs. A browser
that can view these models can also download them. Require authentication on the
preview and the model route. Never put credentials in Vite variables.

## Private development setup

Use the shared art branch in a separate checkout. The approved revision for this
integration is `0a25d1b261bc98106a2e1d050d66b776e25a5e50`. From the root of
that private checkout, prepare a fresh runtime under an external private directory.

```sh
set -e
revision=0a25d1b261bc98106a2e1d050d66b776e25a5e50
test "$(git rev-parse HEAD)" = "$revision"
git sparse-checkout set Shared/Crownfall/public Shared/Crownfall/champions/varr/portraits
cd Shared/Crownfall
python3 verify.py --board
runtime=$(mktemp -d)
mkdir "$runtime/$revision"
cp -R public/assets "$runtime/$revision/"
cp -R champions/varr/portraits "$runtime/$revision/assets/champions/varr/"
python3 -m http.server 3241 --bind 127.0.0.1 --directory "$runtime"
```

Set this in the game's ignored `.env.local` and restart Vite.

```dotenv
VITE_ARENA_ASSETS_URL=/crownfall-models/0a25d1b261bc98106a2e1d050d66b776e25a5e50/
```

The development proxy maps `/crownfall-models/` to that loopback server.
For a paired private build, mount only the staged runtime at the same route.
Change the revision in both places for a new art drop. Keep `VITE_ARENA_URL`
independent. Omit the asset variable from public builds.

## Check the integration

Open `?practice=varr` and switch through all three stars. Check the board model,
the higher-detail Close-up, Attack and Defend, then select Rowan. Each request
should return a binary GLB. The portrait is optional and falls back to the board
model. The static Varr miniature uses idle at 0.36 seconds. Attack has a 0.12
second lead-in and contact 0.384 seconds into the clip. Hand uses its own lights
and effects. The Arena runtime and saves stay independent.
