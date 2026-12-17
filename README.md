# School Simulator 3D

An original, offline-first 3D school-life sandbox built with Three.js, TypeScript, Vite, and Capacitor. Explore Willow Creek High, take on campus activities, collect keepsakes, and build your reputation through lighthearted, non-injurious mischief.

## Play

```sh
npm ci
npm run dev
```

Use Node.js 24 or newer. Open the Vite URL in a browser. The game has no runtime network or remote-asset requirement. Campus geometry, characters, labels, UI, and sound effects are generated locally. A WebGL-capable browser is required.

**Controls:** WASD/arrow keys move, mouse drag rotates the camera, `E` interacts, `Space` jumps, `Shift` sprints, and `Escape` pauses. Touch devices use the on-screen joystick, right-side camera swipe, and action buttons. The minimap, mission board, bag, emote, pause, character, and settings interfaces are interactive.

## Playing the 1.1 update

Follow the gold arrow to the student by the entrance and press **Greet**. Head to the blue lockers next. Tap the mission card to change your goal, or the minimap for a campus overview. Swipe the open space to turn the camera. The sprint and crouch buttons toggle on and off. On a keyboard, use `C` to crouch and `M` for the map.

- For deliveries, pick up the item before visiting the destination. Crouch inside the ring for stealth missions.
- To shoot, tap **Aim**, then **Shoot** while the pointer is in the green zone. After clearing a shooting mission, return to the same spot to practice.
- For races, cross each checkpoint in order. In tag, stay clear of the red cap for ten seconds.
- Find 12 gold campus coins and spend your earnings in **Bag** on permanent upgrades. Purchases use only in-game currency.
- **Medium** uses cached scenery shadows. Choose **Low** for reduced resolution without shadows or **High** for moving shadows.
- The game remembers your position, pinned mission, completed activities, upgrades and collectibles. A full app restart resets temporary timers and in-progress mission steps. Pause and resume keep those steps intact.

## Gameplay included

- A procedural, stylized 3D campus with classrooms, library, computer/science rooms, cafeteria, office, garden, courts, football field, and exploration landmarks.
- Third-person movement, jump/gravity, sprint stamina, crouch, camera obstacle checks, mobile multi-touch controls, custom wall collision, and animated student characters.
- Nine autonomous students/prefects with waypoint movement and trouble-level pursuit behavior.
- Fifty authored story, side, daily, rival, prank, competition, chase, and secret activities that unlock by rank; five trouble levels, collectible rewards, coins, XP, 100 reachable levels, rank names, achievements, and persistent local saves.
- Character name/outfit customization, graphics settings, camera sensitivity, effect/music volume controls, a campus directory, and generated Web Audio effects.
- No remote gameplay services or downloaded 3D models. Lilita One and Nunito Sans are bundled through Fontsource. See public/font-licenses.txt.

## Android

The app ID is `com.shaury.schoolsimulator3d` and the Android activity is configured for landscape immersive play. Android 8.0+ is the intended baseline.

```sh
npm run android:sync
cd android
./gradlew assembleDebug
```

Install the debug APK at `android/app/build/outputs/apk/debug/app-debug.apk`. Local Android builds require Android SDK Platform 36, build tools, and JDK 21. `npx cap add android` creates the native project if it is not present.

### Signed releases

The GitHub Actions workflow builds and uploads a debug APK for branch/PR builds and tagged releases. To publish a signed release APK, add these repository Actions secrets:

- `ANDROID_KEYSTORE_BASE64` — base64-encoded upload/release keystore
- `ANDROID_KEYSTORE_PASSWORD`
- `ANDROID_KEY_ALIAS`
- `ANDROID_KEY_PASSWORD`

Create a version tag such as `v1.0.0` to build and publish `School-Simulator-3D-v1.0.0.apk` plus its SHA-256 checksum. If signing secrets are absent, the tagged workflow still publishes a debug APK. Keep the keystore and passwords private and back them up securely.

## Development checks

```sh
npm test
npm run build
```

The build is fully local and can be installed as a static Capacitor web bundle. Player progression, selected outfit, graphics/audio settings, inventory, trouble level, and location are saved in browser local storage.
