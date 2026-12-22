# boing

A spring-powered jumping robot you can drive, take apart and test in a browser.

![boing in the MuJoCo simulation](media/boing.jpg)

[Watch the 10-second demo](media/boing.mp4) · [Download the STEP assembly](cad/boing.step) · [Project portfolio](https://omerhub.com/projects/)

## Try it locally

Download and extract the repository. From its root, run the following command with Python 3.

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

Open [the simulator](http://127.0.0.1:8000/simulation/) in a browser with WebGL 2 and WebAssembly. All runtime dependencies are included. Stop the server with Ctrl+C.

## How it jumps

Motor 1 drives the right wheel. A ratchet limits rotation of the passive left wheel in one direction. Motor 2 tilts the spring and piston assembly. Motor 3 winds the spring through a rack and partial pinion. When the teeth disengage, the spring drives the piston into the ground.

| Control | Action |
| --- | --- |
| A / D / X | Drive the right wheel in either direction or brake |
| W / S | Change the joint angle in one-degree steps |
| E / Q / F | Load, hold or release the spring |
| Space | Load to the selected stroke and jump |
| R | Attempt recovery with the motors |
| P / C | Pause or resume the simulation / cycle cameras |

Click a part to see its CAD identifier, function and estimated mass. Use **Explode** to separate the assembly. **Jump history** stores up to 500 trials in the browser and exports CSV.

## A repeatable experiment

Start a new session with Motor 2 at +20°, friction at 0.75 and full stroke. Leave **Stabilize body** off. Wait for the body to settle, then press Space. Repeat with less stroke and compare jump height, flight time and first contact. Joint tilt is relative to the chassis, so it differs from the launch angle in world coordinates.

For spring stiffness k = 1,743 N/m, preload x₀ = 2.5 mm and stroke 32.648 mm, the available spring energy is approximately 1.07 J. With an estimated mass of 1.148 kg, this corresponds to about 95 mm of ideal vertical rise.

```text
F = kx
ΔE = ½k(x² − x₀²)
h_ideal = ΔE / (mg)
```

Here x includes preload. Measured simulation height is the peak rise of the center of mass between release and first landing. The ideal estimate assumes lossless energy conversion. The demo uses a separate −14° tilt trial in slow motion and ends just after first contact.

## Model scope

MuJoCo integrates the rigid-body dynamics, spring forces and ground contact. The tires are rigid cylinders. The chassis and moving groups use convex contact geometry. Internal tooth contact, tire flex, battery sag and sensor noise are omitted. Motor recovery uses ideal orientation feedback and can fail. **Stabilize body** applies artificial torque during preparation and after landing. Keep it off for unassisted comparisons.

This is a simulation study. The mechanism and electrical design have not been validated on physical hardware.

## Files

- [Assembly](cad/boing.step) and [96 individual STEP parts](cad/parts/) use millimeters.
- [Parts list](cad/parts.csv) maps CAD names to functions and estimated masses.
- [Electronics](electronics/) includes the [schematic PDF](electronics/boing-schematic.pdf) and a PNG preview.
- [Simulation](simulation/) contains the English interface, physics model, geometry and browser runtime.
- [Third-party notices](licenses/NOTICE.txt) cover MuJoCo, Three.js and MotionScript.

Created by [omerhub](https://omerhub.com/).
