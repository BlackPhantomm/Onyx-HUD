# Onyx HUD

**One HUD for everything, and every player makes it their own.**
Created by BlckPhantom

![Onyx HUD: every gauge, shape and color](docs/showcase.jpg)

*Every gauge here is the script's own, put together in one picture. In the game each one shows when you need it.*

Cars, bikes, boats and aircraft each get their own gauge. Health, armor, stamina, money, job, compass and voice are
there too. Type `/hud`, drag any piece where you want it, and change its shape, color, size, glow and thickness.

Free (MIT). Needs the Onyx framework.

**Status: 0.1, not yet tried in the game.** See [What is tested](#what-is-tested).

![Driving at night with the HUD on](docs/car.jpg)

*The street, the car and the map in the corner are stand-ins for these pictures, not the game.*

## Make it yours

![The speedometer changing shape and color](docs/moving.gif)

![The editor](docs/editor.jpg)

- Drag any piece anywhere, hide what you don't want, and undo what you didn't mean
- Pick from ready colors or any color you like, for one piece or for everything at once
- It works on foot too: the gauges show sample numbers while you edit
- Your layout is saved on your own PC, for that server

### Every shape

![Every shape for the gauges and the health bars](docs/shapes.jpg)

### Four looks to start from

| Onyx | Neon |
|---|---|
| ![Onyx look](docs/car.jpg) | ![Neon look](docs/neon.jpg) |
| **Minimal** | **Heavy** |
| ![Minimal look](docs/minimal.jpg) | ![Heavy look](docs/heavy.jpg) |

## A gauge for everything you drive

**Helicopters and planes:** horizon, knots, height, height over the ground and fuel.

![The flight dial](docs/air.jpg)

**Boats:** knots, fuel, damage, and how much water is under you.

![The boat gauge and depth](docs/boat.jpg)

**Bikes:** speed, fuel, damage, and a mark that shows how far you lean.

![The bike gauge](docs/bike.jpg)

**On foot:** the gauges go away and the rest stays.

![The HUD on foot](docs/foot.jpg)

## Install

1. Copy `onyx_hud` and `onyx_hud_tilt` into your server's `resources/`.
2. In the server console: `refresh`, `start onyx_hud_tilt`, then `start onyx_hud`. Onyx has to be running first.
3. In the game: `/hud`.

`onyx_hud_tilt` is a small helper that reads how far a vehicle leans. Without it the bike gauge has no lean mark, and
the flight dial shows the height over the ground instead of a horizon.

| Command | What it does |
|---|---|
| `/hud` | Opens the editor |
| `/hud off` | Hides the HUD |
| `/hud on` | Shows it again |

## Settings

In `onyx_hud/config.luau`: the command, a key for the editor, mph or km/h, the look players start with, your own logo,
pieces nobody gets, and which of the game's own bars go away.

## For other scripts

One line puts a bar, a light or a line of words on a player's HUD:

```lua
call("onyx_hud", "Set", source, "food", 62)         -- a number from 0 to 100 is a bar
call("onyx_hud", "Set", source, "seatbelt", true)   -- true or false is a light in the gauge
call("onyx_hud", "Set", source, "credit", "712")    -- words are a line under the money
call("onyx_hud", "Set", source, "food", nil)        -- nil takes it away
```

In a player's game it is the same without `source`. It knows `food`, `thirst`, `stress`, `seatbelt`, `credit`, and
`voice_range` from 1 to 3. For anything else, say how it looks:

```lua
call("onyx_hud", "Set", source, "oxygen", { value = 80, label = "Oxygen", icon = "lungs", color = "#88ccff" })
```

Icons: `heart`, `shield`, `food`, `cup`, `stress`, `bolt`, `drop`, `lungs`, `star`, `clock`, `flame`, `ghost`, `lock`,
`engine`, `belt`, `key`, `fuel`, `car`.

It gives true, or `nil` and why. Values go when a player leaves or changes character, so set them again after that.

## Good to know

- Food, thirst, seatbelt and credit in the pictures are samples. They stay hidden until one of your scripts sets them.
- There is no rev counter and no gear: scripts can't read those, and this HUD doesn't make numbers up.
- The voice piece lights up while you hold your talk key. It doesn't hear you, so it stays dark on an open mic.
- The game's own minimap stays where it is.
- With XEL on the server, cash and bank aren't shown yet.

## What is tested

- On a real server with test players: showing and hiding it, and the values from other scripts.
- In a real browser: every shape and look for every vehicle, at 1280x720, 2560x1080 and 3840x2160, and the editor.
- **Not yet in the game itself.** If something looks off there, open an issue and say what you saw.

## License

MIT, see [LICENSE](LICENSE). The Barlow font has its own license, in `onyx_hud/ui/barlow-license.txt`.

The car in the pictures, which isn't part of the script, is based on
[Car Concept](https://github.com/KhronosGroup/glTF-Sample-Assets/tree/main/Models/CarConcept)
by Eric Chadwick, © 2024 Darmstadt Graphics Group GmbH ([CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)), recolored and without its logos.
