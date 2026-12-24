-- What other scripts may put on the HUD, checked the same way on both sides.
-- Created by BlckPhantom
Value = { MOST = 24 }    -- names for one player

local function text(value, most)
    return type(value) == "string" and #value > 0 and #value <= most and not string.find(value, "%c")
end

local function plain(value)
    return type(value) == "boolean" or text(value, 48)
        or (type(value) == "number" and value == value and math.abs(value) <= 1e9)
end

-- A clean copy, or nil and why.
local function clean(value)
    if plain(value) then
        return { value = value }
    elseif type(value) ~= "table" or not plain(value.value) then
        return nil, "bad_value"
    end
    if value.label ~= nil and not text(value.label, 24) then
        return nil, "bad_label"
    elseif value.icon ~= nil and not (text(value.icon, 16) and string.match(value.icon, "^%l+$")) then
        return nil, "bad_icon"
    elseif value.color ~= nil and not (type(value.color) == "string" and string.match(value.color, "^#%x%x%x%x%x%x$")) then
        return nil, "bad_color"
    end
    return { value = value.value, label = value.label, icon = value.icon, color = value.color }
end

-- Changes `list`. Gives true and whether anything is different now, or nil and why.
function Value.put(list, name, value)
    if type(name) ~= "string" or #name > 32 or not string.match(name, "^[%w_%.%-]+$") then
        return nil, "bad_name"
    end
    local had = list[name]
    if value == nil then
        list[name] = nil
        return true, had ~= nil
    end
    local new, why = clean(value)
    if not new then
        return nil, why
    end
    if not had then
        local count = 0
        for _ in list do
            count += 1
        end
        if count >= Value.MOST then
            return nil, "too_many"
        end
    elseif had.value == new.value and had.label == new.label and had.icon == new.icon and had.color == new.color then
        return true, false
    end
    list[name] = new
    return true, true
end
