-- The game half: reads the game and tells the page what changed, and keeps this
-- player's layout. It changes nothing in the game but which of its own bars show.
-- Created by BlckPhantom
local E = "onyx_hud:"
local QUICK, SLOW = 0.05, 0.25   -- seconds between looks at what moves, and at the rest
local playing = false            -- they have a character
local off = false                -- /hud off
local loaded = false             -- the page is there
local editing, lostAt = false, nil
local sent = {}                  -- what the page was told last
local fromServer, fromHere = {}, {}   -- what other scripts put on, from each side
local hidden = {}                -- the game's own parts we took off
local kind, kindOf, kindAt = nil, nil, -10
local quickAt, slowAt = -1, -1
local shown = false
local layout = nil

local function page(message)
    local ok, went = pcall(SendNUIMessage, message)
    return ok and went ~= false
end

-- A reading this build of the game doesn't have, or that fails, is just not there.
local function try(from, name, ...)
    local fn = type(from) == "table" and from[name]
    if type(fn) ~= "function" then
        return nil
    end
    local ok, a, b, c = pcall(fn, ...)
    if ok then
        return a, b, c
    end
    return nil
end

local function number(value)
    return type(value) == "number" and value == value and math.abs(value) < 1e9 and value or nil
end

local function round(value, by)
    return number(value) and math.floor(value / by + 0.5) * by or false
end

-- ------------------------------------------------------------- the layout

local function load()
    local saved = try(store, "get", "layout")
    layout = type(saved) == "table" and saved or nil
end

local function has(piece)
    if Config.without[piece] then
        return false
    end
    local mine = layout and layout[piece]
    return not (type(mine) == "table" and mine.on == false)
end

-- The game's own bars go away only while ours are really there.
local function gameParts()
    local ours = shown and loaded
    local want = {
        health = ours and Config.hide_game.health and has("status") or false,
        stamina = ours and Config.hide_game.stamina and has("status") and stamina ~= nil,
        cash = ours and Config.hide_game.cash and has("money") and Onyx.Get("money") ~= nil,
    }
    for part, on in want do
        if on ~= (hidden[part] == true) then
            hidden[part] = on or nil
            try(hud, "hide", part, on)
        end
    end
end

-- ------------------------------------------------------------- reading the game

local function tell(values)
    local new, any = {}, false
    for key, value in values do
        local had = sent[key]
        local same = had == value
        if type(value) == "table" then
            local text = json.encode(value)
            same = had == text
            if not same then
                sent[key] = text
            end
        elseif not same then
            sent[key] = value
        end
        if not same then
            new[key], any = value, true
        end
    end
    if any then
        page({ type = "set", values = new })
    end
end

local KINDS = { car = "car", motorbike = "bike", boat = "boat", helicopter = "air", plane = "air" }

-- On foot, or what they are in. Asking that is slow, so once for each vehicle, and
-- again a bit later while the game can't say.
local function mode(time)
    local id = try(car, "speed") ~= nil and (tostring(try(car, "model")) .. tostring(try(ped, "vehicle"))) or nil
    if not id then
        kind, kindOf = nil, nil
        return "foot"
    end
    if id ~= kindOf or (not kind and time - kindAt > 2) then
        kindOf, kindAt = id, time
        local seen = try(ped, "describe")
        kind = seen and seen.vehicle and KINDS[seen.vehicle.class] or nil
    end
    return kind or "car"
end

local function place()
    local who = me()
    local mine = who and player(who.id)
    return mine and mine.pos
end

local function talking()
    local key = try(input, "action_key", "talk")
    key = type(key) == "string" and string.lower(key) or ""
    return key ~= "" and try(input, "has_key", key) == true and try(input, "down", key) == true
end

local function quick(time)
    local how = mode(time)
    local out = { mode = how, radio = try(voice, "radio_held") == true }
    out.talk = out.radio or talking()
    local view = try(camera, "get")
    -- The game counts headings the other way around from a compass.
    out.heading = view and number(view.heading) and round((360 - view.heading) % 360, 0.5) or false
    if how ~= "foot" then
        local speed, runs = try(car, "speed")
        out.speed, out.engine = round(speed, 0.1), runs == true
    end
    out.pitch, out.roll = false, false
    if how == "air" or how == "bike" then
        local pitch, roll = call("onyx_hud_tilt", "Tilt")
        if number(pitch) and number(roll) then
            out.pitch, out.roll = round(pitch, 0.5), round(roll, 0.5)
        end
    end
    if how == "air" then
        local at = place()
        out.alt = at and round(at.z, 0.1) or false
    end
    tell(out)
end

local function share(now, most)
    return number(now) and number(most) and most > 0 and round(math.clamp(now / most, 0, 1) * 100, 1) or false
end

local function slow()
    local how = sent.mode
    local out = { health = share(try(ped, "health"), try(ped, "max_health")) }
    local armor, most = try(armour, "get")
    out.armor = number(armor) and (armor <= 0 and 0 or share(armor, most or 100)) or false
    out.stamina = share(try(stamina, "get"))
    local at = place()
    if how ~= "foot" then
        out.fuel = round(try(car, "fuel"), 0.01)
        local state = try(car, "health")
        out.body = state and round(state.body, 0.01) or false
        local object = try(ped, "vehicle")
        out.locked = try(car, "key_locked") == true
            or (type(object) == "number" and try(entity_data, "get", object, "locked") == true)
    end
    -- The ground under them, which is the sea bed for a boat.
    local under = at and (how == "boat" or how == "air") and number(try(world, "ground", at.x, at.y, at.z))
    out.depth = how == "boat" and under and round(math.max(0, at.z - under), 0.1) or false
    out.over = how == "air" and under and round(math.max(0, at.z - under), 0.1) or false
    local there = try(map, "location")
    out.street = there and type(there.street) == "string" and there.street or false
    out.cross = there and type(there.cross) == "string" and there.cross or false
    local x, y = try({ at = waypoint }, "at")
    out.way = false
    if at and number(x) and number(y) then
        local dx, dy = x - at.x, y - at.y
        out.way = { bearing = round(math.deg(math.atan2(dx, dy)) % 360, 1), metres = round(math.sqrt(dx * dx + dy * dy), 5) }
    end
    out.money = Onyx.Get("money") or false
    out.job = Onyx.Get("job") or false
    tell(out)
end

-- ------------------------------------------------------------- the page

local function values()
    local all = table.clone(fromServer)
    for name, value in fromHere do
        all[name] = value
    end
    return all
end

local function show()
    local on = playing and not off and try({ t = IsTitleOverlayOpen }, "t") ~= true
    if on ~= shown then
        shown = on
        page({ type = "show", on = on })
    end
    gameParts()
end

-- Everything again, for a page that knows nothing.
local function whole()
    sent = {}
    page({ type = "setup", units = Config.units, look = Config.look, logo = Config.logo, without = Config.without, layout = layout })
    page({ type = "values", values = values() })
    quickAt, slowAt = -1, -1
    page({ type = "show", on = shown })
end

local function close(told)
    if editing then
        editing, lostAt = false, nil
        SetNuiFocus(false, false)
        if not told then
            page({ type = "edit", on = false })
        end
    end
end

local function edit()
    if editing then
        return
    elseif not playing then
        return ui.notify("Pick your character first.")
    end
    SetNuiFocusKeepInput(false)
    -- It only shows once it has the mouse, or the player would be stuck.
    if not loaded or SetNuiFocus(true, true) ~= true then
        return ui.notify("Your HUD can't be changed right now. Close other windows first.")
    end
    editing, lostAt = true, nil
    if not page({ type = "edit", on = true }) then
        close(true)
        ui.notify("Your HUD can't be changed right now.")
    end
end

RegisterNUICallback("act", function(data, cb)
    cb({})
    if type(data) ~= "table" then
        return
    elseif data.name == "close" then
        close(true)
    elseif data.name == "save" and type(data.data) == "table" and type(data.data.layout) == "table" then
        layout = data.data.layout
        try(store, "set", "layout", layout)
        gameParts()
    end
end)

if Config.command ~= "" then
    register_command(Config.command, function(_, args)
        local word = string.lower(args and args[1] or "")
        if word == "on" or word == "off" then
            off = word == "off"
            try(store, "set", "off", off or nil)
            if off then
                close()
            end
            show()
        else
            edit()
        end
    end, {
        help = "Move your HUD and change how it looks", usage = `/{Config.command} [on | off]`,
        details = { "no values: opens the editor", "on, off: shows or hides the HUD" }, complete = { { "on", "off" } },
    })
end

-- ------------------------------------------------------------- other scripts

provide("Set", function(name, value)
    local ok, changed = Value.put(fromHere, name, value)
    if not ok then
        return nil, changed
    end
    if changed then
        page({ type = "value", name = name, value = fromHere[name] or fromServer[name] })
    end
    return true
end)

net.on(E .. "value", function(name, value)
    if Value.put(fromServer, name, value) and not fromHere[name] then
        page({ type = "value", name = name, value = fromServer[name] })
    end
end)

net.on(E .. "show", function(on, list)
    playing = on == true
    fromServer = {}
    for name, value in type(list) == "table" and list or {} do
        Value.put(fromServer, name, value)
    end
    if not playing then
        close()
    end
    page({ type = "values", values = values() })
    show()
end)

-- ------------------------------------------------------------- the clock

on("tick", function()
    local time = now()
    if editing then
        -- Something else took the mouse, such as the chat.
        if IsNuiFocused() then
            lostAt = nil
        else
            lostAt = lostAt or time
            if time - lostAt > 0.5 then
                close()
            end
        end
    elseif Config.key ~= "" and not IsNuiFocused() and not input.overlay_busy() and input.pressed(string.lower(Config.key)) then
        edit()
    end
    local rest = time - slowAt >= SLOW
    if rest then
        slowAt = time
        show()
    end
    if shown and loaded then
        if time - quickAt >= QUICK then
            quickAt = time
            quick(time)
        end
        if rest then
            slow()
        end
    end
end)

on("nui_ready", function()
    loaded = true
    if editing then
        close(true)
    end
    whole()
    gameParts()
end)
on("nui_unloaded", function()
    loaded = false
    close(true)
    gameParts()
end)

on("resource_started", function()
    if Config.key ~= "" and not input.has_key(string.lower(Config.key)) then
        print(`onyx_hud/config.luau: there is no key "{Config.key}"`)
        Config.key = ""
    end
    load()
    off = try(store, "get", "off") == true
    try({ t = SetNuiPersistent }, "t", true)
    net.emit(E .. "hello")
end)

on("resource_stopping", function()
    close(true)
    shown = false
    gameParts()
end)
