-- Only scripts of this kind can read how far a vehicle leans, so this one reads it
-- and onyx_hud asks. It does nothing by itself. Created by BlckPhantom
exports('Tilt', function()
    local vehicle = GetVehiclePedIsIn(PlayerPedId(), false)
    if not vehicle or vehicle == 0 then
        return nil
    end
    return GetEntityPitch(vehicle), GetEntityRoll(vehicle)
end)
