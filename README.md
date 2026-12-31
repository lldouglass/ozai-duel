# Can you beat Ozai?

This is the boss fight from my Avatar reel. The fight runs on your computer. Your phone is the controller.

**[Download the game](https://github.com/lldouglass/ozai-duel/archive/refs/heads/main.zip)** · One player · Keyboard also works

## Play

1. Install [Node.js LTS](https://nodejs.org/) on your computer if you don’t have it yet. Use version 22 or newer.
2. Unzip the download. On a Mac, open **Play.command**. On Windows, open **Play.cmd**. You can also open a terminal in the extracted folder and run `node play.cjs`. There’s nothing else to install.
3. Keep the terminal open. The game opens in your browser. If needed, open [the fight in Chrome](http://127.0.0.1:4888/) on the same computer.
4. Press **Enter** on the computer to pause. Click **Connect phone**, scan the QR code with your phone camera, and turn your phone sideways. Both devices need to be on the same trusted Wi-Fi. Click **Resume** on the computer.

Land ten hits. When the circle appears under you, get out of it. Win or lose, the next round starts automatically.

## Use your phone

![The phone controller with Move and Swap on the left, Block, Dodge and Attack on the right](controller.png)

- **Move** with the left stick. Push farther to sprint. Drag the open middle to look around or tap it to jump.
- **Attack** with a tap, or drag to aim and release when the guide turns gold. Hold the center with water or fire to rise into the air.
- **Swap** switches between your last two elements. Hold it and slide up for air, right for fire, down for earth or left for water.
- **Block** stops one incoming hit if you time it right. **Dodge** gets you out of the way.

## Use your keyboard

Move with **WASD**, attack with **E**, dodge with **Q**, and jump with **Space**. Pick fire, water, air or earth with **1**, **2**, **3** or **4**. **R** restarts the duel. **Enter** pauses it.

## Having trouble?

- **Can’t open the launcher?** Use the terminal command in step 2. On a Mac, type `cd ` with a space after it, drag the unzipped folder into Terminal, press Return, then run `node play.cjs`.
- **Phone won’t connect?** Use the QR code on the computer. Guest networks, VPNs and firewalls can keep devices from seeing each other. Use a trusted home network and allow local network access if prompted. Reopen pairing with **U** to get a new code.
- **Slow or blank screen?** Try Chrome with graphics acceleration enabled. The game needs WebGL 2. Press **Enter** and cycle the graphics setting to **Light** if the frame rate drops.
- **Done playing?** Press **Ctrl+C** in the terminal to shut down the server.

The game is served on the computer’s loopback address on port 4888. Pairing opens a local controller connection on port 4889. It uses plain HTTP over your network. Keep the pairing code private and don’t forward either port to the internet.

This is an unofficial fan project. The download contains the playable duel and controller. The full campaign, filming materials and development workspace are excluded. See [third-party notices](THIRD_PARTY.txt).
