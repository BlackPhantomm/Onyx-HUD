-- Onyx HUD settings. Edit, then `restart onyx_hud` in the server console.
-- Players can read this file, so keep nothing secret in it.
-- Created by BlckPhantom
Config = {
    -- /hud opens the editor. /hud off and /hud on hide and show everything.
    command = "hud",
    -- A key that opens the editor too, such as "f7". "" is no key.
    key = "",

    -- "mph" or "kmh". Boats show knots, and heights are in feet with "mph", in metres with "kmh".
    units = "mph",

    -- The look players start with: "Onyx", "Neon", "Minimal" or "Heavy". What a
    -- player changes is theirs, and stays.
    look = "Onyx",

    -- Your logo, a square picture in ui/ that is also in resource.toml, such as
    -- "logo.png". "" is the Onyx ghost.
    logo = "",

    -- Pieces nobody gets, such as { logo = true, money = true }. There are
    -- speed, bike, boat, depth, flight, status, compass, money, voice and logo.
    without = {},

    -- The game's own version goes away while a player has ours on.
    hide_game = { health = true, stamina = true, cash = true },
}
