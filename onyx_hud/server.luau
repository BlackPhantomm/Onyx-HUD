-- The server half: when a player's HUD may show, and what other scripts put on it.
-- Created by BlckPhantom
local E = "onyx_hud:"
local values = {}        -- player -> name -> value, for a game that loads later
local playing = {}       -- player -> true once they have a character

net.limit(E .. "hello", 5, 10000)

-- A number from 0 to 100 is a bar, true or false a light in the gauge, and words
-- are a line under the money. nil takes it off. docs/api.md has the list.
provide("Set", function(source, name, value)
    if type(source) ~= "number" or not player(source) then
        return nil, "no_such_player"
    end
    local mine = values[source] or {}
    local ok, changed = Value.put(mine, name, value)
    if not ok then
        return nil, changed
    end
    if changed then
        values[source] = mine
        net.emit(source, E .. "value", name, mine[name])
    end
    return true
end)

local function tell(source)
    net.emit(source, E .. "show", playing[source] == true, values[source] or {})
end

Onyx.OnPlayerLoaded(function(p)
    playing[p.source] = true
    tell(p.source)
end)
-- Hunger and the like belong to the character, so the next one starts without.
Onyx.OnPlayerLeft(function(p)
    playing[p.source], values[p.source] = nil, nil
    if player(p.source) then
        tell(p.source)
    end
end)
on("player_left", function(p)
    if type(p) == "table" and p.id then
        playing[p.id], values[p.id] = nil, nil
    end
end)

net.on(E .. "hello", function(source)
    tell(source)
end)
