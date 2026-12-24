-- Onyx for script authors. Copy this file into your resource, never edit it, and
-- list it first in server_scripts, client_scripts, or both:
--
--   server_scripts = ["onyx.luau", "server.luau"]
--
-- docs/api.md in the Onyx repo explains every function.
-- Created by BlckPhantom
Onyx = {}

-- How far apart two things are, height counted. Each is a place { x, y, z, zone } or
-- what player(), object() gave. nil when one has no place, or they are in different zones.
function Onyx.Metres(a, b)
    local from, to = a and (a.pos or a), b and (b.pos or b)
    if not from or not to or not from.x or not to.x or (a.zone or 0) ~= (b.zone or 0) then
        return nil
    end
    return math.sqrt((from.x - to.x) ^ 2 + (from.y - to.y) ^ 2 + (from.z - to.z) ^ 2)
end

if SERVER then
    local function ask(name, ...)
        return call("onyx", name, ...)
    end

    local Player = {}
    Player.__index = Player

    local function wrap(snapshot)
        return setmetatable(snapshot, Player)
    end

    -- player.source, player.id, player.name, player.rank, player.saved and
    -- player.character are as they were when you asked for the player.
    function Player:Get(key)
        return ask("GetData", self.source, key)
    end

    -- options: { sync = "server" | "owner" | "all", save = true | false }
    function Player:Set(key, value, options)
        return ask("SetData", self.source, key, value, options)
    end

    -- options: the same, and min, max. Gives the new number.
    function Player:Add(key, amount, options)
        return ask("AddData", self.source, key, amount, options)
    end

    -- Without an account: all of them, such as { cash = 500, bank = 2500 }.
    function Player:GetMoney(account)
        return ask("GetMoney", self.source, account)
    end

    -- These give what is in the account afterwards, or nil and why. Nothing is
    -- taken when there isn't enough.
    function Player:AddMoney(account, amount, reason)
        return ask("AddMoney", self.source, account, amount, reason)
    end

    function Player:RemoveMoney(account, amount, reason)
        return ask("RemoveMoney", self.source, account, amount, reason)
    end

    function Player:SetMoney(account, amount, reason)
        return ask("SetMoney", self.source, account, amount, reason)
    end

    -- Between two accounts of this player.
    function Player:MoveMoney(from, to, amount, reason)
        return ask("MoveMoney", self.source, from, to, amount, reason)
    end

    -- Several accounts at once, all or none: { cash = -5, bank = -45 }. Gives all the money.
    function Player:ChangeMoney(changes, reason)
        return ask("ChangeMoney", self.source, changes, reason)
    end

    -- To another player: a player, or their source.
    function Player:TransferMoney(other, account, amount, reason)
        local to = if type(other) == "table" then other.source else other
        return ask("TransferMoney", self.source, to, account, amount, reason)
    end

    -- To the account of a job that has one, such as "police", from their cash or bank.
    -- Gives what they have left there, and what the company has now.
    function Player:PayCompany(company, account, amount, reason)
        return ask("PayCompany", self.source, company, account, amount, reason)
    end

    -- From the company's account to this player. Gives what they have now, and the company.
    function Player:PayFromCompany(company, account, amount, reason)
        return ask("PayFromCompany", self.source, company, account, amount, reason)
    end

    function Player:GetJob()
        return ask("GetJob", self.source)
    end

    -- With a grade: that grade or higher. With onDuty true: only while on duty.
    function Player:HasJob(name, grade, onDuty)
        return ask("HasJob", self.source, name, grade, onDuty) == true
    end

    function Player:SetJob(name, grade)
        return ask("SetJob", self.source, name, grade)
    end

    function Player:SetDuty(onDuty)
        return ask("SetDuty", self.source, onDuty)
    end

    -- In no gang: the one with the name "none".
    function Player:GetGang()
        return ask("GetGang", self.source)
    end

    -- With a grade: that grade or higher.
    function Player:HasGang(name, grade)
        return ask("HasGang", self.source, name, grade) == true
    end

    -- "none" takes them out.
    function Player:SetGang(name, grade)
        return ask("SetGang", self.source, name, grade)
    end

    -- Items need Phantom Inventory on the server. Without it: nil, "no_inventory".

    -- { { slot, inBag, name, count, metadata }, ... }
    function Player:GetItems()
        return ask("GetItems", self.source)
    end

    function Player:CountItem(name)
        return ask("CountItem", self.source, name)
    end

    function Player:HasItem(name, count)
        return ask("HasItem", self.source, name, count) == true
    end

    -- Is there room for it, and can they bear the weight.
    function Player:CanCarry(name, count)
        return ask("CanCarry", self.source, name, count) == true
    end

    -- These two do all of it or nothing. metadata is about this one thing, such as
    -- { label = "Bent pick", durability = 20 }.
    function Player:AddItem(name, count, reason, metadata)
        return ask("AddItem", self.source, name, count, reason, metadata)
    end

    function Player:RemoveItem(name, count, reason, metadata)
        return ask("RemoveItem", self.source, name, count, reason, metadata)
    end

    -- Items for money in one step: both or neither. price is for all of them.
    -- These give what is in the account now.
    function Player:BuyItem(name, count, account, price, reason, metadata)
        return ask("BuyItem", self.source, name, count, account, price, reason, metadata)
    end

    function Player:SellItem(name, count, account, price, reason, metadata)
        return ask("SellItem", self.source, name, count, account, price, reason, metadata)
    end

    function Player:IsStaff(rank)
        return ask("IsStaff", self.source, rank) == true
    end

    function Player:Log(category, text, data)
        return Onyx.Log(category, text, self.source, data)
    end

    -- kind: "info", "success", "warning" or "error"; ms: how long it stays.
    function Player:Notify(text, kind, ms)
        if not call("onyx_ui", "Notify", self.source, text, kind, ms) then
            notice(self.source, text)
        end
    end

    -- The shared screens of onyx_ui. fn hears what the player chose, later, and may not
    -- wait. Without onyx_ui: nil and the reason.
    -- { title, subtitle, items = { { label, description, right, disabled, value } }, back,
    --   near = { x, y, z }, reach }: fn(row, value), fn("back") or fn(nil).
    function Player:Menu(def, fn)
        return call("onyx_ui", "Menu", self.source, def, fn)
    end

    -- { title, text, fields = { { name, label, type, required, default, min, max, options } } }:
    -- fn(values) or fn(nil).
    function Player:Form(def, fn)
        return call("onyx_ui", "Form", self.source, def, fn)
    end

    -- { title, text, yes, no }: fn(true) or fn(false).
    function Player:Confirm(def, fn)
        return call("onyx_ui", "Confirm", self.source, def, fn)
    end

    -- { label, ms, stop }: fn(true) when it is done, fn(false) when it was broken off.
    function Player:Progress(def, fn)
        return call("onyx_ui", "Progress", self.source, def, fn)
    end

    -- Closes what this script has open with them: all of it, or only the "question" or
    -- the "progress".
    function Player:Close(what)
        return call("onyx_ui", "Close", self.source, what)
    end

    function Onyx.IsReady()
        return ask("IsReady") == true
    end

    function Onyx.GetPlayer(source)
        local snapshot, why = ask("GetPlayer", source)
        if not snapshot then
            return nil, why
        end
        return wrap(snapshot)
    end

    function Onyx.GetPlayerById(id)
        local snapshot, why = ask("GetPlayerById", id)
        if not snapshot then
            return nil, why
        end
        return wrap(snapshot)
    end

    -- Whoever plays this character now.
    function Onyx.GetPlayerByCharacter(id)
        local snapshot, why = ask("GetPlayerByCharacter", id)
        if not snapshot then
            return nil, why
        end
        return wrap(snapshot)
    end

    function Onyx.GetPlayers()
        local list = ask("GetPlayers") or {}
        for _, snapshot in list do
            wrap(snapshot)
        end
        return list
    end

    -- The players within `metres` of a player or of a place { x, y, z, zone }, the
    -- nearest first, each with `metres`. Around a player, that player is left out.
    -- Staff who made themselves invisible are never in it.
    function Onyx.GetNearby(at, metres)
        local list, why = ask("GetNearby", at, metres)
        if not list then
            return {}, why
        end
        for _, snapshot in list do
            wrap(snapshot)
        end
        return list
    end

    -- Is this player within `metres` of another player or of a place?
    function Onyx.IsNear(source, at, metres)
        local near, why = ask("IsNear", source, at, metres)
        if near == nil then
            return false, why
        end
        return near
    end

    -- Every job there is, from Onyx's jobs/ folder.
    function Onyx.GetJobs()
        return ask("GetJobs") or {}
    end

    function Onyx.GetCommands()
        return ask("GetCommands") or {}
    end

    function Onyx.GetPlayersByJob(name, onDuty)
        local list = ask("GetPlayersByJob", name, onDuty) or {}
        for _, snapshot in list do
            wrap(snapshot)
        end
        return list
    end

    -- Those who are away too. An id is the character's (`player.character.id`), or the
    -- player's (`player.id`) on a server without characters. These give true when it is
    -- under way, or nil and why. fn hears the end of it a moment later.
    -- fn(list) or fn(nil, why): { { character, name, grade, gradeLabel, here }, ... },
    -- the highest grades first, 500 at most.
    function Onyx.GetJobMembers(name, fn)
        return ask("GetJobMembers", name, fn)
    end

    -- fn({ character, name, here, source, job }) or fn(nil, why).
    function Onyx.GetCharacter(id, fn)
        return ask("GetCharacter", id, fn)
    end

    -- fn(true) or fn(nil, why). fn can be left out.
    function Onyx.SetCharacterJob(id, job, grade, fn)
        return ask("SetCharacterJob", id, job, grade, fn)
    end

    -- Every gang there is, from Onyx's gangs/ folder. The first is "none".
    function Onyx.GetGangs()
        return ask("GetGangs") or {}
    end

    function Onyx.GetPlayersByGang(name)
        local list = ask("GetPlayersByGang", name) or {}
        for _, snapshot in list do
            wrap(snapshot)
        end
        return list
    end

    -- { name, label, weight, stack, rarity, ... }
    function Onyx.GetItem(name)
        return ask("GetItem", name)
    end

    -- Every item: { [name] = label }.
    function Onyx.GetItemList()
        return ask("GetItemList") or {}
    end

    -- fn(source), when what they carry changed.
    function Onyx.OnItemsChanged(fn)
        on("phantominventory:changed", fn)
    end

    -- Doors are kept by Phantom Doorlock. Without it these give nil and why.
    -- A door: { id, name, group, locked, held, x, y, z }.
    function Onyx.GetDoors()
        return call("phantomdoorlock", "GetDoors")
    end

    function Onyx.GetDoor(id)
        return call("phantomdoorlock", "GetDoor", id)
    end

    function Onyx.IsDoorLocked(id)
        return call("phantomdoorlock", "IsDoorLocked", id)
    end

    -- Could this player lock and unlock it, by their job, gang, items and the rest?
    function Onyx.CanOpenDoor(source, id)
        return call("phantomdoorlock", "CanOpenDoor", source, id)
    end

    -- These two need the right "doors". `source`, who did it, is for the log.
    function Onyx.SetDoorLocked(id, locked, source)
        return call("phantomdoorlock", "SetDoorLocked", id, locked, source)
    end

    -- Gives how many doors of the group changed.
    function Onyx.SetDoorGroupLocked(group, locked, source)
        return call("phantomdoorlock", "SetGroupLocked", group, locked, source)
    end

    -- May this script change "money", "jobs", "gangs", "items", "cars" or "doors", or pick "characters"?
    -- Ask when your script starts: if not, whoever runs the server is told how to allow it.
    function Onyx.IsAllowed(right)
        return ask("IsAllowed", right) == true
    end

    -- Several items and money at once, all of it or nothing:
    -- { take = { { name = "fish", count = 3 } }, give = {}, money = 60, account = "cash" }
    function Onyx.Exchange(source, deal, reason)
        return ask("Exchange", source, deal, reason)
    end

    -- false when XEL is on the server and keeps it, and while Onyx isn't ready.
    function Onyx.KeepsMoney()
        return ask("KeepsMoney") == true
    end

    -- fn(source, account, now, change, reason)
    function Onyx.OnMoneyChanged(fn)
        on("onyx:moneyChanged", fn)
    end

    -- Company accounts: the shared money of a job whose file says account = true.
    -- nil, "no_such_company" for any other name.
    function Onyx.GetCompanyMoney(company)
        return ask("GetCompanyMoney", company)
    end

    -- Both give what the company has now.
    function Onyx.AddCompanyMoney(company, amount, reason)
        return ask("AddCompanyMoney", company, amount, reason)
    end

    function Onyx.RemoveCompanyMoney(company, amount, reason)
        return ask("RemoveCompanyMoney", company, amount, reason)
    end

    -- fn(company, now, change, reason, source): source is the player it came from or
    -- went to, when there was one.
    function Onyx.OnCompanyMoneyChanged(fn)
        on("onyx:companyMoneyChanged", fn)
    end

    -- fn(source, job, before), also when they go on or off duty.
    function Onyx.OnJobChanged(fn)
        on("onyx:jobChanged", fn)
    end

    -- fn(source, gang, before)
    function Onyx.OnGangChanged(fn)
        on("onyx:gangChanged", fn)
    end

    -- Works for the console too, which is source 0.
    function Onyx.IsStaff(source, rank)
        return ask("IsStaff", source, rank) == true
    end

    -- Every rank, the lowest first: { { name, label }, ... }
    function Onyx.GetRanks()
        return ask("GetRanks") or {}
    end

    -- fn(lines) a moment later, the newest line first, or fn(nil, why).
    function Onyx.GetLogs(count, fn)
        return ask("GetLogs", count, fn)
    end

    -- Places on the map, such as a counter or a desk. Say what kind there is, and an admin
    -- puts them down with /place:
    -- { label, prompt, description, radius, ped, blip, quiet, hidden, jobs, aim, need, next, fields }
    -- fn(source, place, how) when somebody uses one: how is "use", or "aim" for a gun
    -- pointed at its person. nil and why: bad_value, taken.
    local kinds, listening = {}, false
    function Onyx.RegisterPlace(name, def, fn)
        local ok, why = call("onyx_ui", "RegisterPlace", name, def, fn)
        if why == "bad_value" or why == "taken" then
            return nil, why
        end
        kinds[name] = { def, fn }
        -- onyx_ui started later, or again: it has to hear it once more.
        if not listening then
            listening = true
            on("onyx_ui:ready", function()
                for kind, what in kinds do
                    local again, wrong = call("onyx_ui", "RegisterPlace", kind, what[1], what[2])
                    if not again then
                        print(`The places called "{kind}" don't work: {wrong}`)
                    end
                end
            end)
        end
        return ok, why
    end

    -- { type, name, x, y, z, heading, sign, data }. The place with its id, or nil and why:
    -- bad_value, name_taken, loading. It is saved.
    function Onyx.AddPlace(def)
        return call("onyx_ui", "AddPlace", def)
    end

    -- Every place, or those of one kind, the oldest first.
    function Onyx.GetPlaces(kind)
        return call("onyx_ui", "GetPlaces", kind) or {}
    end

    function Onyx.RemovePlace(id)
        return call("onyx_ui", "RemovePlace", id)
    end

    -- A line on the job menu, the one key that shows what a job can do:
    -- { label, description, icon, jobs or sections or everyone = true, grade, target, reach, order }
    -- target = "player": done to somebody within `reach` metres (3). fn(source, target, name)
    -- when somebody picks it: Onyx looked at the job, the grade, the duty and the distance.
    -- nil and why: bad_value, too_many.
    local lines, hearing = {}, false
    function Onyx.RegisterAction(name, def, fn)
        local ok, why = call("onyx_ui", "RegisterAction", name, def, fn)
        if why == "bad_value" or why == "too_many" then
            return nil, why
        end
        lines[name] = { def, fn }
        -- onyx_ui started later, or again: it has to hear it once more.
        if not hearing then
            hearing = true
            on("onyx_ui:ready", function()
                for line, what in lines do
                    local again, wrong = call("onyx_ui", "RegisterAction", line, what[1], what[2])
                    if not again then
                        print(`The action called "{line}" doesn't work: {wrong}`)
                    end
                end
            end)
        end
        return ok, why
    end

    function Onyx.RemoveAction(name)
        lines[name] = nil
        return call("onyx_ui", "RemoveAction", name)
    end

    -- How its person stands: "hands_up", "cower" or "stand".
    function Onyx.PosePlace(id, pose)
        return call("onyx_ui", "PosePlace", id, pose)
    end

    -- For a script that shows the choice of a character, such as onyx_characters.
    -- fn(source) for everybody who has to pick one, maybe more than once. Any
    -- script can send such an event, so look at Onyx.GetChoosing before you act.
    function Onyx.OnChoosing(fn)
        on("onyx:choosing", fn)
        on("resource_started", function()
            for _, source in Onyx.GetChoosing() do
                fn(source)
            end
        end)
    end

    function Onyx.GetChoosing()
        return ask("GetChoosing") or {}
    end

    function Onyx.GetCharacters(source)
        return ask("GetCharacters", source)
    end

    function Onyx.GetCharacterRules()
        return ask("GetCharacterRules")
    end

    -- These give true when it is under way, or nil and why. fn hears the end of it.
    -- info: { first, last, birth = "1990-01-31", slot }. fn(character) or fn(nil, why).
    function Onyx.CreateCharacter(source, info, fn)
        return ask("CreateCharacter", source, info, fn)
    end

    -- fn(true) or fn(nil, why). Then OnPlayerLoaded comes, as for everybody.
    function Onyx.PickCharacter(source, id, fn)
        return ask("PickCharacter", source, id, fn)
    end

    function Onyx.DeleteCharacter(source, id, fn)
        return ask("DeleteCharacter", source, id, fn)
    end

    -- Back to the choice. OnPlayerLeft comes, with the reason "character".
    function Onyx.LeaveCharacter(source)
        return ask("LeaveCharacter", source)
    end

    function Onyx.GetGlobal(key)
        return ask("GetGlobal", key)
    end

    function Onyx.SetGlobal(key, value, options)
        return ask("SetGlobal", key, value, options)
    end

    function Onyx.Log(category, text, source, data)
        return ask("Log", category, text, { source = source, data = data })
    end

    -- fn(player, isJoin), once for each visit of each player. Players who are
    -- already here when your script starts come too, with isJoin false.
    local loadedHandlers, seen = {}, {}

    local function loaded(snapshot, isJoin)
        if seen[snapshot.source] then
            return
        end
        seen[snapshot.source] = true
        for _, fn in loadedHandlers do
            fn(wrap(table.clone(snapshot)), isJoin)
        end
    end

    function Onyx.OnPlayerLoaded(fn)
        table.insert(loadedHandlers, fn)
    end

    on("onyx:playerLoaded", function(_, snapshot, isJoin)
        loaded(snapshot, isJoin)
    end)
    on("onyx:playerLeft", function(source)
        seen[source] = nil
    end)
    -- Onyx itself was restarted.
    on("onyx:ready", function()
        seen = {}
    end)
    on("resource_started", function()
        for _, snapshot in ask("GetPlayers") or {} do
            loaded(snapshot, false)
        end
    end)

    -- fn(player, reason). Their data can't be changed any more.
    function Onyx.OnPlayerLeft(fn)
        on("onyx:playerLeft", function(_, snapshot, reason)
            fn(snapshot, reason)
        end)
    end

    -- fn(player), when someone's connection dropped and they are back. It is the
    -- same visit: OnPlayerLoaded and OnPlayerLeft aren't called for it.
    function Onyx.OnPlayerReturned(fn)
        on("onyx:playerReturned", function(_, snapshot)
            fn(wrap(snapshot))
        end)
    end

    -- fn(source, key, value, before)
    function Onyx.OnDataChanged(fn)
        on("onyx:dataChanged", fn)
    end

    -- fn(key, value, before)
    function Onyx.OnGlobalChanged(fn)
        on("onyx:globalChanged", fn)
    end
end

if CLIENT then
    local PREFIX = "onyx:"

    -- A value of this player, or of another one (only what is synced to "all").
    function Onyx.Get(key, source)
        local id = source
        if not id then
            local mine = me()
            id = mine and mine.id
        end
        return id and player_data.get(id, PREFIX .. key)
    end

    function Onyx.GetGlobal(key)
        return player_data.get(0, PREFIX .. key)
    end

    local function listen(wanted, fn)
        on("player_data", function(id, name, value)
            if string.sub(name, 1, #PREFIX) == PREFIX then
                wanted(fn, id, string.sub(name, #PREFIX + 1), value)
            end
        end)
    end

    -- fn(key, value), for this player's own values.
    function Onyx.OnChange(fn)
        listen(function(f, id, key, value)
            local mine = me()
            if mine and id == mine.id then
                f(key, value)
            end
        end, fn)
    end

    -- fn(key, value)
    function Onyx.OnGlobalChange(fn)
        listen(function(f, id, key, value)
            if id == 0 then
                f(key, value)
            end
        end, fn)
    end
end
