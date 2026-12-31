# Lantern Harbor · An Avatar fan game

**[Download the game for your computer](https://github.com/lldouglass/ozai-duel/archive/refs/heads/main.zip)**

I built the Avatar game I wanted as a kid. You can play through the story or go straight to the fight from my reel. Your computer runs the game and your phone can be the controller.

| Full game | Fight Ozai |
| --- | --- |
| ![Exploring the Lower Ring of Ba Sing Se](game/city.jpg) | ![The fire attack in the Ozai duel](game/duel.png) |
| Start at the Southern Water Tribe. Learn to bend as you travel through 24 chapters and explore 60 locations. | All four elements are ready. Land ten hits to beat Ozai. A new round starts automatically. |

## Get started

1. On your **computer**, install [Node.js LTS](https://nodejs.org/) if you don’t already have Node.js 22 or newer.
2. [Download the ZIP](https://github.com/lldouglass/ozai-duel/archive/refs/heads/main.zip) and unzip it.
3. Open **Play.command** on Mac or **Play.cmd** on Windows. On any platform, you can also open a terminal in the extracted folder and run `node play.cjs`. No npm install is needed.
4. Keep the terminal open. Your browser will open the menu. Choose **Full game** or **Fight Ozai**. If the menu doesn’t appear, open [the local game in Chrome](http://127.0.0.1:4888/).

**To play like I did in the reel**, connect your computer and phone to the same trusted Wi-Fi. Once the game loads, press **Esc** on the computer, click **Connect phone**, and scan the QR code with your phone camera. Hold the phone sideways and click **Resume** on your computer. No phone app is required.

## Where to start

- **Full game** — Aim at the ice and cast Water to free Aang. Follow the objective in the upper left. The game saves locally in this browser. Return to **Full game** on the same computer and browser to continue.
- **Fight Ozai** — When the circle appears under you, get out of it. Hold a water or fire attack to take the fight into the air.
- **Switch modes** — Press **Esc** and select **Choose game mode**.

## Controls

Keyboard players can use **WASD** to move, **E** to cast, **Q** to dodge and **Space** to jump. Select fire, water, air or earth with **1**, **2**, **3** or **4** as you unlock them. In the world, **B** calls Appa, **M** opens the atlas and **K** opens the journal.

### Phone controls in the duel

![Move and Swap on the left, Block, Dodge and Attack on the right](controller.png)

- **Move** with the left stick. Push farther to sprint. Drag open space to look around or tap it to jump.
- **Attack** with a tap, or drag to aim and release when the guide turns gold. Hold the center with water or fire to rise into the air.
- **Swap** switches between your last two elements. Hold and slide up for air, right for fire, down for earth or left for water.
- **Block** can stop one incoming hit. **Dodge** gets you out of the way.

The phone layout changes while you explore the world. Use the element buttons and the on-screen prompts there.

## Troubleshooting

- **Mac won’t open the launcher?** Open Terminal, type `cd ` with a space after it, drag the unzipped folder into Terminal, then press Return. Run `node play.cjs`.
- **Windows won’t open the launcher?** Open the extracted folder, type `cmd` in the File Explorer address bar, press Enter and run `node play.cjs`.
- **Phone won’t connect?** Guest networks, VPNs and firewalls can keep devices from seeing each other. Use a trusted home network and allow local network access if prompted. Reopen pairing to get a new code.
- **Slow or blank screen?** Use Chrome with graphics acceleration enabled. The game needs WebGL 2. Press **Esc** and cycle the graphics setting to **Light** if the frame rate drops.
- **Done playing?** Press **Ctrl+C** in the terminal to shut down the server.

The desktop game uses the computer’s loopback address on port 4888. Pairing opens a local controller connection on port 4889 over plain HTTP. Keep your pairing code private and don’t forward either port to the internet.

This unofficial fan project contains the playable game and local controller. The show stills from the development reference gallery are excluded. See [third-party notices](THIRD_PARTY.txt).
