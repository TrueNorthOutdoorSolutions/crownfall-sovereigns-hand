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

## Optional Arena lighting for Varr

Use only on the authenticated private host. In the private checkout also select
`Shared/Crownfall/champions/varr/source/Game/public/royal` with
`git sparse-checkout add`. From the game checkout, run the following with the
same external runtime directory used above.

```sh
node scripts/stage-varr.mjs /path/to/Shared/Crownfall "$runtime"
```

The script checks the pinned manifest and file hashes before bundling Arena's
Varr renderer against Hand's Three.js. Keep its output on the private model
route. Serve .mjs as JavaScript and the compressed .mesh files as binary data
without automatic decompression. Add `VITE_VARR_LIGHTING=true` to the ignored
private environment and restart or rebuild. The renderer imports from the
same origin only. Omit this flag for a GLB-only build.

Check all three stars, portrait zoom, the sword trail on Attack and the
spectral guards on three-star Defend in the gallery. The miniature and entrance
use Arena's lighter board mesh with the same shader. The board omits large
spectral guards for readability. Reduced motion suppresses the moving effects.
If the private module is unavailable, the GLB loader still handles Varr.

## Kael in the private preview

Kael is staged independently while Arena work continues. Keep the existing
base mount and Varr revision. Use a separate clean checkout of the shared art
branch at `5881ab399d95902502bbf9874f48ab59d9d2424a`. Include
`Shared/Crownfall/source/Game`, `Shared/Crownfall/champions/kael`,
`Shared/Crownfall/public/assets/champions/kael` and
`Shared/Crownfall/champions/varr/source/Game/public/royal/varr`.
From the private checkout run `cd Shared/Crownfall/source/Game` and
`node build.mjs kael` to generate the six shaded mesh files. From Hand run

```sh
node scripts/stage-varr.mjs /path/to/Shared/Crownfall "$runtime" kael
```

Set the following only in the private environment and rebuild.

```dotenv
VITE_KAEL_ASSETS_URL=/crownfall-models/5881ab399d95902502bbf9874f48ab59d9d2424a/
```

The staging tool checks the source manifest, module and texture hashes. The
six locally generated meshes are build outputs outside the source manifest.
Kael's adapter fits his own hood and collar, applies the shared metalwork
and velvet textures and scales the sword trail to his armature. The shipped
GLBs remain available if the private module fails to load. Compare all three
ranks at `?practice=kael` with `?practice=varr` at full size and in Close-up.
Check the face, cloth, armour, weapon grip and idle motion, then verify both
champions together with Battlefield miniatures enabled and after a reload.

## Five entrance champions

Keep the Varr and Kael mounts above. Use the private art branch
`shared/arena-sovereigns-art` at `9e4f6cfbdfa25a82765f28d7c50a197c2b5c5471`
in a separate checkout for Bramble, Kira Volt, Grimm and Pip. Include
`Shared/Crownfall/manifest.json`, the four folders in
`Shared/Crownfall/public/assets/champions/` and each corresponding
`Shared/Crownfall/champions/{id}/portraits/` directory.

Run from Hand with the existing private mount as the second argument.

```sh
node scripts/stage-entrances.mjs "$art/Shared/Crownfall" "$runtime"
```

Add the printed VITE_ENTRANCE_ASSETS_URL line to ignored .env.local and rebuild.
No private assets belong in the Hand checkout or public deployment. Leave the
variable unset on unpaired builds. The script checks the pinned manifest and
all 36 files before use. Keep old revisions for clients with cached bundles.

Use Codex → Champions → Watch entrance, replay, then open the 3D model.
Inspect each rank. Test normal speed with full celebrations and miniatures
off, then with miniatures on. Test short, fast, missing art and reduced motion.
The transparent PNG covers loading. The walk uses the portable board GLB.
Varr retains his separate Arena lighting. No ability is triggered by the animation.
