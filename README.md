# Big Baldy

Open **Big Baldy.html** in a recent desktop Chrome with hardware acceleration. You can copy that single file to another computer. The game needs no account, server, downloads or network connection. A keyboard and mouse work best.

The first view looks west from near the summit. **Begin hike** places you at the archery clearing. Turn toward the targets or head east into camp. Follow the dirt road south, take the signed turn to Baldy Ridge, then continue over granite to the survey marker. The map lets you jump to the ridge, summit, camp and trail stops. The summit remains open for exploration.

**Baldy Extreme** continues south from Big Baldy across the granite ridge. Automatic travel pauses at the summit. Press F again to follow the blue section of the map to the south overlook, or walk it yourself. The full route covers roughly 2.7 miles. You can explore both sections in either direction on foot.

| Control | Action |
| --- | --- |
| WASD | Walk freely, including off trail |
| Mouse or arrow keys | Look around. Click the scene to capture the mouse, or drag if capture is unavailable. |
| Shift | Hold to sprint |
| Space | Hold for fast travel at up to 32 m/s |
| F | Toggle automatic forward travel on the trail. Press again at the summit to continue south. Look freely and steering resumes after three seconds. Movement keys return to free walking. |
| R | Return to the nearest point on the trail |
| M | Open or close the trail map |
| H | Hide or show the display |
| B | Toggle sound |
| Escape | Pause, access settings or release the mouse |

Start with High. Ultra raises resolution, shadow resolution and the distance for detailed trees. Balanced lowers graphics load. Walking motion, mouse sensitivity and footstep level are adjustable. Footsteps default to 10% and can be muted separately. Turn the sound on for wind, footsteps and birds synthesized by the browser.

## Geography and limits

The route starts near the west side of camp. The first meters across the range clearing are an estimate based on the [summer site plan](https://www.mslodge.com/_files/ugd/b1a1d0_bf0035abbc4b491284fb59db18949f75.pdf) and visual inspection of aerial imagery. The geometry then follows [Montecito Camp Road](https://www.openstreetmap.org/way/314517544), [Forest Road 14S57](https://www.openstreetmap.org/way/314517543) and [Big Baldy Ridge](https://www.openstreetmap.org/way/446536172) from the shared junction to the mapped end of the trail. This matches the camp approach described on [SummitPost](https://www.summitpost.org/big-baldy/151699). The road curves are interpolated between mapped points.

The optional extension follows [OSM path 942271774](https://www.openstreetmap.org/way/942271774) south from Big Baldy to the end of the mapped path. The final 64 meters across the exposed slab are an estimated continuation to the crest identified in the lidar terrain. [SummitPost](https://www.summitpost.org/big-baldy/151699) describes the granite ridgeline beyond the summit. “Baldy Extreme” is the in-game name for this interpretation. The exact camp itinerary is unverified.

* Route, lake and building outlines © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright). The derived route database in [route.json](public/assets/route.json) is available under [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/).
* Local ground and crown estimates use the [USGS 3DEP CA Sierra Nevada 14 B22 point cloud](https://s3-us-west-2.amazonaws.com/usgs-lidar-public/CA_SierraNevada_14_B22/ept.json). The game uses a one-meter grid in UTM zone 11N with its upper left at E 331500, N 4063000. Survey heights are rounded, filled and smoothed, particularly across the walking surface. Local peaks of height above terrain supply tree positions and heights. Canopies can merge or produce multiple peaks, buildings can be misclassified, and trees are thinned near paths and landmarks.
* Distant topography uses [Terrain Tiles on AWS](https://registry.opendata.aws/terrain-tiles/) from Mapzen and contributors, at progressively coarser detail to around 74 km in each direction.
* [Pine bark](https://polyhaven.com/a/pine_bark), [forest ground](https://polyhaven.com/a/forest_ground_04), [rocky trail](https://polyhaven.com/a/rocky_trail) and [dry boulder](https://polyhaven.com/a/rock_boulder_dry) are CC0 scans from Poly Haven. Rendering uses [Three.js](https://threejs.org/), MIT license included in the game.

The trees use generated fir and pine forms. Individual species, vegetation, rocks, buildings, signs, target positions, light and sound are artistic approximations. The model represents a summer afternoon and is unsuitable for navigation. Exploration is bounded to the surveyed area. Some objects are scenery only.

## Development

Run `npm ci`, then `npm run dev`. The processed landscape is already in `public/assets`. To rebuild the portable file, run `npm run build`. The scripts in `research` document how the geographic inputs were processed. The large USGS survey and Python environment are excluded from the portable game. With the local server active, `npm test` uses Playwright and installed Chrome to visit all six trail stops and camp. `node tools/walk.mjs` advances the movement loop in a test browser to verify completion. `python3 tools/verify.py` checks the processed route and elevations using NumPy, SciPy and Pillow.


### Rebuilding the landscape

The checked-in assets are ready to play. To regenerate them, install the Python packages in `research/requirements.txt`. From the project root, run `python3 research/cloud.py` and `python3 research/cloud.py --south` to create the two local survey grids. These jobs download substantial public lidar data. Run `python3 research/prepare.py` to rebuild the trail, elevation, tree and surface data, then `python3 tools/verify.py` and `npm run build`. The distant terrain and scanned textures have separate scripts in `research/horizon.py` and `research/materials.py`.
