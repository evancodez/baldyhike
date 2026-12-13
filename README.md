# High Sierra

Open **Big Baldy.html** in desktop Chrome with hardware acceleration. Copy that single file to another computer to play offline. Choose **Hike Big Baldy**, **Tokopah Falls**, **Drive**, **Fly** or **Park map**.

**Field guide** opens with J or the book button. Pick one of sixteen viewpoints to travel there. Try Crescent Meadow for grazing deer, Rae Lakes for reflected ridges or Mount Whitney for a high summit. Press Z to zoom, T to cycle through Afternoon, Golden hour and Sunset, and P to export a JPEG without the interface. When you are within 115 m horizontally of a listed view, the latest photo also replaces its thumbnail in the guide. This collection lives in local browser storage for the current site or file. It may reset when you switch browsers, move the offline game, use private browsing or clear site data. Your JPEG downloads are separate.

**Park map** lets you search the two parks and surrounding Sierra. Choose Hike, Drive, Fly or 4×4. Drag to pan, scroll to zoom and click to select a starting point. Hike and Drive snap to mapped sections. Fly starts overhead. In 4×4, select a dirt track or click terrain to search for a clear starting patch. The map's Big Baldy button opens the original detailed camp map.

Start with **High**. High and Ultra add depth-based contact shading, glow, sun shafts and colour grading. Ultra raises resolution, the shadow map size, occlusion sample count and the distance for detailed trees. Balanced reduces rendering work. Sound, walking motion, sensitivity and footstep volume are adjustable. Footsteps default to 10%.

## Controls

| Mode | Keyboard and mouse | Standard gamepad |
| --- | --- | --- |
| Walk | WASD, mouse or arrows to look, Shift to sprint, Space to boost, F to follow or stop | Left stick moves, right stick looks, RT sprints, RB boosts, A follows or stops |
| Switch modes | G drives the nearest road, X on foot brings a 4×4 nearby, V starts flight. Repeat G or V to walk | X drives, D-pad right on foot brings a 4×4, Y flies, B walks |
| Drive | W accelerates, S brakes then reverses, A/D steer, Space brakes, Shift boosts, hold X to crawl, C changes camera | Left stick steers, RT accelerates, LT brakes then reverses, LB brakes, RB boosts, hold either stick button to crawl, A changes camera |
| Fly | A/D bank, ↑/↓ climb and dive, W/S change throttle, Space boosts, C switches between chase and unobstructed views, R recenters | Left stick banks and pitches, RT/LT adjust throttle, RB boosts, A changes camera, D-pad up recenters |
| Explore | J opens the field guide, Z zooms, P captures, T changes light | On foot, B opens the guide, left stick click zooms, right stick click captures. Change Light in the pause menu. |
| Recover | R returns to the trail or road | D-pad up |
| Map and menus | M opens the map, Escape pauses, H hides the display, B toggles sound | View opens map, Menu pauses, D-pad down hides display, left toggles sound |
| Choose a route | Click a result and select the start button | LB/RB change map tab, D-pad moves through results, A starts, Y opens camp stops, B closes |

Connect a standard-mapped controller and press a button in the active game window. PlayStation cross, circle, square and triangle correspond to A, B, X and Y. On a browser that requires a click to enable sound, click the scene once. To move a settings slider with a pad, use D-pad left and right.

**Big Baldy** begins at the archery clearing. Turn toward camp or follow the dirt road south to the signed turn for Baldy Ridge. Automatic travel pauses at the summit. Press F or A again for Baldy Extreme along the south ridge.

**Tokopah Falls** follows the Marble Fork from Lodgepole to the falls. Press F or A at the end to retrace the hike. This also works on other atlas trail sections. The [park trail guide](https://www.nps.gov/thingstodo/discover-tokopah-valley-and-falls.htm) describes 3.4 miles round trip. The atlas line used here measures about 1.88 miles one way on the map and 1.89 miles over the modelled terrain.

## World data and limitations

The 98 × 111 km regional elevation grid is sampled every 24 m. The game draws from the NPS public park atlases for [roads](https://services1.arcgis.com/fBc8EJBxQRMcHlei/ArcGIS/rest/services/SEKI_ParkAtlas1_4_VisitingtheParks_MASTER/FeatureServer/7), [trails](https://services1.arcgis.com/fBc8EJBxQRMcHlei/ArcGIS/rest/services/SEKI_ParkAtlas2_4_HikingandBackpacking_MASTER/FeatureServer/13) and [natural resources](https://services1.arcgis.com/fBc8EJBxQRMcHlei/ArcGIS/rest/services/SEKI_ParkAtlas4_4_NaturalResources_MASTER/FeatureServer). The totals count line lengths, including adjacent forest lands, spurs and overlapping sections. Some names recur because each line is selectable independently. The atlas is historical and partial. It cannot establish access, conditions or permitted uses. Off-roading and low flight are fictional game mechanics. This model is unsuitable for navigation.

Tokopah uses [USGS 3DEP 1 m bare-earth elevations](https://prd-tnm.s3.amazonaws.com/StagedProducts/Elevation/1m/Projects/CA_SierraNevada_B22/TIFF/USGS_1M_11_x34y406_CA_SierraNevada_B22.tif) over a 3.9 × 2.1 km area. The stream follows an estimated low channel near the NPS river line. Flow, cascades, bridge details, rocks and signs are artistic reconstructions. Outside the Big Baldy survey area, trees are generated from land cover, slope, elevation, mapped groves, meadows and named tree locations. The model does not reproduce each individual tree. Vehicles use simplified contact and suspension. The plane maintains clearance and switches to walking directly.

The colour of the regional landscape uses [USDA NAIP 2022 aerial imagery](https://gis.wildlife.ca.gov/images/rest/services/Base_Remote_Sensing/NAIP_2022/ImageServer) from [California Department of Fish and Wildlife](https://wildlife.ca.gov/Data/GIS/Map-Services). The 6,144 × 6,912 mosaic is reprojected to UTM zone 11N at 16 m per pixel. Its acquisition dates, vegetation and shadows can differ from those of the elevation and land-cover surveys. Close-up stone outcrops, grass, trees and wildlife are simulated. Deer appear in a selection of clearings. Birds glide over the landscape. Animal positions do not represent sightings.

The game estimates the surface elevations of 964 connected areas of relatively level water from the median elevation of each interior. The water shader looks for the first ridgeline along the reflection direction. Shorelines are approximate, particularly at small ponds. The light presets are artistic. Regional terrain shadows use three precomputed sun angles with estimated sky exposure. Nearby cast shadows follow the chosen light.

Regional masks use resampled [ESA WorldCover 2021 v200](https://esa-worldcover.org/en/data-access) under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). © ESA WorldCover project 2021 / Contains modified Copernicus Sentinel data (2021) processed by ESA WorldCover consortium.

### Flight and visitor areas

A 295 km square backdrop sampled at 256 m from [Terrain Tiles](https://registry.opendata.aws/terrain-tiles/) surrounds the playable area. The flight boundary is unchanged. The outer tree layer extends to 3.9 km on Balanced, 6.1 km on High and 7.8 km on Ultra. Close trees, terrain silhouettes and shaded canopy texture overlap at different distances. The distant trees and projected shadows are approximations.

The game uses 363 building and canopy outlines plus 53 parking polygons in ten extracts from © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright). The derived [site database](public/assets/sites.gz) is available under [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). The models are exterior only. Heights, roofs, entrance walks, porches, signs and materials are interpretations. Press J to visit Giant Forest Museum, Lodgepole Visitor Center, Wuksachi Lodge or Grant Grove Visitor Center. Zoom the park map to see footprints.

Run `python3 research/sites.py` and `python3 research/skyline.py` with the research dependencies to rebuild the extracts and wider horizon. Run `python3 research/light.py` after rebuilding the regional elevation grid. With the dev server running, `node tools/skyline.mjs` checks four locations, vehicle collision and the aerial view.

### Montecito landmarks

In Park map → Drive, search for **Montecito Camp Road · Lake & Lodge**. The approach starts on Generals Highway and follows the paved [east-shore branch](https://www.openstreetmap.org/way/1293527145) past parking to the lodge. The west-side track remains unpaved. The simulation does not establish real-world access rights.

The SUV climbs fallen logs and rocks up to 1.32 m of exposed height. Standing trees, large boulders and buildings still block the car. Hold X for low-speed crawling on steeper ground.

The two tennis courts, lakeside parking, pool and theatre use [OpenStreetMap](https://www.openstreetmap.org/copyright) geometry (ways 1419151017–18, 314517512–14 and 314521010, ODbL). The lodge combines two intersecting wings. Approximate ridge heights use local 3DEP survey returns, which can include trees. The 2022 aerial image informed dock alignment and roof tones. Cabin features reference [summer lodging descriptions](https://www.mslodge.com/summerlodgingrates). Boats, parked cars, seating, trim, siding and deck furnishings are illustrative.

## Big Baldy geography

The route starts near the west side of camp. The first meters across the range clearing are an estimate based on the [summer site plan](https://www.mslodge.com/_files/ugd/b1a1d0_bf0035abbc4b491284fb59db18949f75.pdf) and visual inspection of aerial imagery. The geometry then follows [Montecito Camp Road](https://www.openstreetmap.org/way/314517544), [Forest Road 14S57](https://www.openstreetmap.org/way/314517543) and [Big Baldy Ridge](https://www.openstreetmap.org/way/446536172) from the shared junction to the mapped end of the trail. This matches the camp approach described on [SummitPost](https://www.summitpost.org/big-baldy/151699). The road curves are interpolated between mapped points.

The optional extension follows [OSM path 942271774](https://www.openstreetmap.org/way/942271774) south from Big Baldy to the end of the mapped path. The final 64 meters across the exposed slab are an estimated continuation to the crest identified in the lidar terrain. [SummitPost](https://www.summitpost.org/big-baldy/151699) describes the granite ridgeline beyond the summit. “Baldy Extreme” is the in-game name for this interpretation. The exact camp itinerary is unverified.

* Route, lake and building outlines © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright). The derived route database in [route.json](public/assets/route.json) and the OSM-derived camp roads in [atlas.gz](public/assets/atlas.gz) is available under [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/).
* Local ground and crown estimates use the [USGS 3DEP CA Sierra Nevada 14 B22 point cloud](https://s3-us-west-2.amazonaws.com/usgs-lidar-public/CA_SierraNevada_14_B22/ept.json). The game uses a one-meter grid in UTM zone 11N with its upper left at E 331500, N 4063000. Survey heights are rounded, filled and smoothed, particularly across the walking surface. Local peaks of height above terrain supply tree positions and heights. Canopies can merge or produce multiple peaks, buildings can be misclassified, and trees are thinned near paths and landmarks.
* Distant topography uses [Terrain Tiles on AWS](https://registry.opendata.aws/terrain-tiles/) from Mapzen and contributors, at progressively coarser detail to around 74 km in each direction.
* [Pine bark](https://polyhaven.com/a/pine_bark), [forest ground](https://polyhaven.com/a/forest_ground_04), [rocky trail](https://polyhaven.com/a/rocky_trail) and [dry boulder](https://polyhaven.com/a/rock_boulder_dry) are CC0 scans from Poly Haven. Rendering uses [Three.js](https://threejs.org/), MIT license included in the game.

The trees use generated fir and pine forms. Individual species, vegetation, rocks, buildings, signs, target positions, light and sound are artistic approximations. The model represents a summer afternoon and is unsuitable for navigation. Some objects are scenery only.

## Development

For Vercel, use the repository root. The checked-in `vercel.json` runs `npm run build:web` and publishes `dist/`. Preview that build locally with `npx vite preview` after building.

Run `npm ci`, then `npm run dev`. The processed landscape is already in `public/assets`. To rebuild the portable file, run `npm run build`. The scripts in `research` document how the geographic inputs were processed. The large USGS survey and Python environment are excluded from the portable game. With the local server active, `npm test` uses Playwright and installed Chrome to visit all six trail stops and camp. `node tools/walk.mjs` advances the movement loop in a test browser to verify completion. `python3 tools/verify.py` checks the processed route and elevations using NumPy, SciPy and Pillow.


### Rebuilding the landscape

The checked-in assets are ready to play. To regenerate them, install the Python packages in `research/requirements.txt`. From the project root, run `python3 research/cloud.py` and `python3 research/cloud.py --south` to create the two local survey grids. These jobs download substantial public lidar data. Run `python3 research/prepare.py` to rebuild the trail, elevation, tree and surface data, then `python3 tools/verify.py` and `npm run build`. The distant terrain and scanned textures have separate scripts in `research/horizon.py` and `research/materials.py`.


For the regional inputs, run the Python scripts in this order from the project root. The scripts require the original local map inputs, curl and the packages in `research/requirements.txt`. The offline game already includes all processed inputs.

1. `research/parks.py` builds the regional elevation grid.
2. `research/atlas.py` and `research/network.py` download and prepare atlas layers.
3. `research/cover.py` builds the WorldCover, water, terrain shadow and distant road masks.
4. `research/tokopah.py` and `research/marble.py` process the canyon and estimate the river channel.
5. `research/basins.py` identifies level water areas and `research/aerial.py` assembles the aerial mosaic.
6. With `npm run dev` running, `node tools/views.mjs` renders sixteen in-engine guide thumbnails.
7. `npm run build` regenerates the portable game, storing the camp height grid with lossless delta encoding and gzip. `node tools/guide.mjs` tests the standalone field guide, zoom, light changes, JPEG export and local photo persistence in Chrome.

With the dev server running, `node tools/region.mjs` checks the Tokopah round trip, collisions, rock clearance, vehicle modes and map search. `node tools/controller.mjs` simulates a standard browser gamepad, including disconnection. Physical controller compatibility depends on the browser and operating system.
