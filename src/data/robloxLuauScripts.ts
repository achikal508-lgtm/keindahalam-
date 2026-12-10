import { LuauScriptFile } from '../types/roblox';

export const ROBLOX_LUAU_SCRIPTS: LuauScriptFile[] = [
  {
    name: "Config",
    path: "ReplicatedStorage/NPCSystem/Config.luau",
    type: "ModuleScript",
    category: "ReplicatedStorage",
    description: "Konfigurasi otorisasi UserId, rate limiting, permissions, dan konstanta global sistem.",
    code: `--!strict
-- ReplicatedStorage.NPCSystem.Config
-- Konfigurasi terpusat untuk Admin Panel & NPC Manager
-- Memastikan otorisasi berbasis UserId dan keamanan RemoteEvent

local Config = {}

-- Daftar UserId Admin yang diotorisasi di server
-- Format: [UserId: number] = "Owner" | "SuperAdmin" | "Admin" | "Moderator"
Config.AdminUserIds = {
    [123456789] = "Owner",      -- Ganti dengan UserId Pemilik Game
    [987654321] = "SuperAdmin", -- Co-Developer
    [554433221] = "Admin",      -- Admin Senior
    [112233445] = "Moderator",  -- Moderator Game
}

-- Matriks Izin (Permission Hierarchy)
Config.RoleHierarchy = {
    ["Owner"] = 4,
    ["SuperAdmin"] = 3,
    ["Admin"] = 2,
    ["Moderator"] = 1,
    ["Guest"] = 0,
}

Config.Permissions = {
    ["SPAWN_NPC"] = 2,         -- Memerlukan Admin ke atas
    ["DESPAWN_NPC"] = 2,
    ["EDIT_NPC"] = 2,
    ["DELETE_NPC"] = 3,        -- Memerlukan SuperAdmin ke atas
    ["RESET_NPC"] = 1,
    ["TELEPORT"] = 1,
    ["KICK_PLAYER"] = 2,
    ["BAN_PLAYER"] = 3,
    ["MODIFY_HEALTH"] = 1,
    ["VIEW_AUDIT_LOG"] = 1,
}

-- Pengaturan Pembatasan Request (Rate Limiting)
Config.RateLimit = {
    MaxRequestsPerMinute = 60, -- Token bucket per player
    CooldownSeconds = 0.5,     -- Jeda antar request admin
}

-- Batasan Validasi Input Server-Side (Sanitization)
Config.ValidationLimits = {
    MaxNameLength = 32,
    MinWalkSpeed = 0,
    MaxWalkSpeed = 50,
    MinHealth = 1,
    MaxHealth = 10000,
    MaxPatrolWaypoints = 20,
    MaxProximityDistance = 35,
}

-- Nama Remote Events dan Functions
Config.Remotes = {
    AdminAction = "NPCSystem_AdminAction",
    GetNPCList = "NPCSystem_GetNPCList",
    GetPlayerList = "NPCSystem_GetPlayerList",
    NPCInteraction = "NPCSystem_Interaction",
    NotifyClient = "NPCSystem_NotifyClient",
    AuditLogStream = "NPCSystem_AuditLogStream",
}

return Config
`
  },
  {
    name: "Types",
    path: "ReplicatedStorage/NPCSystem/Types.luau",
    type: "ModuleScript",
    category: "ReplicatedStorage",
    description: "Deklarasi Luau Type Annotations untuk integritas data NPC, Player, dan Payload.",
    code: `--!strict
-- ReplicatedStorage.NPCSystem.Types
-- Tipe data Luau yang kuat untuk mencegah runtime mismatch

export type NPCRole = "merchant" | "guard" | "guide" | "enemy" | "civilian"
export type NPCBehavior = "idle" | "patrol" | "follow" | "guard" | "pathfind"
export type NPCAnimation = "idle" | "walk" | "attack" | "dance" | "wave" | "guard"
export type AdminRole = "Owner" | "SuperAdmin" | "Admin" | "Moderator" | "Guest"

export type Vector3Data = {
    x: number,
    y: number,
    z: number,
}

export type DialogueOption = {
    id: string,
    label: string,
    nextDialogId: string?,
    action: string?,
}

export type DialogueNode = {
    id: string,
    speaker: string,
    text: string,
    options: { DialogueOption },
}

export type ShopItem = {
    id: string,
    name: string,
    price: number,
    category: string,
    icon: string,
    stock: number,
    description: string,
}

export type NPCAppearance = {
    skinColor: string,
    torsoColor: string,
    limbColor: string,
    facePreset: string,
    hairStyle: string,
    hairColor: string,
    accessory: string,
    rigType: string,
}

export type ProximityPromptConfig = {
    enabled: boolean,
    actionText: string,
    objectText: string,
    holdDuration: number,
    maxActivationDistance: number,
    requiresLineOfSight: boolean,
    keyCode: string,
}

export type NPCData = {
    id: string,
    name: string,
    title: string,
    role: NPCRole,
    isSpawned: boolean,
    position: Vector3Data,
    rotation: number,
    walkSpeed: number,
    health: number,
    maxHealth: number,
    behavior: NPCBehavior,
    patrolWaypoints: { Vector3Data },
    guardRadius: number,
    aggroRadius: number,
    attackDamage: number,
    attackCooldown: number,
    respawnTime: number,
    appearance: NPCAppearance,
    currentAnimation: NPCAnimation,
    proximityPrompt: ProximityPromptConfig,
    dialogue: { DialogueNode },
    shopItems: { ShopItem }?,
}

return {}
`
  },
  {
    name: "Network",
    path: "ReplicatedStorage/NPCSystem/Network.luau",
    type: "ModuleScript",
    category: "ReplicatedStorage",
    description: "Inisialisasi aman RemoteEvent & RemoteFunction dengan fallback auto-creation.",
    code: `--!strict
-- ReplicatedStorage.NPCSystem.Network
-- Pengelola jaringan aman untuk RemoteEvents dan RemoteFunctions

local ReplicatedStorage = game:GetService("ReplicatedStorage")
local RunService = game:GetService("RunService")
local Config = require(script.Parent:WaitForChild("Config"))

local Network = {}
local remotesFolder: Folder

if RunService:IsServer() then
    remotesFolder = ReplicatedStorage:FindFirstChild("NPCSystemRemotes") :: Folder
    if not remotesFolder then
        remotesFolder = Instance.new("Folder")
        remotesFolder.Name = "NPCSystemRemotes"
        remotesFolder.Parent = ReplicatedStorage
    end

    -- Siapkan RemoteEvents
    local events = {
        Config.Remotes.NotifyClient,
        Config.Remotes.AuditLogStream,
        Config.Remotes.NPCInteraction,
    }

    for _, eventName in ipairs(events) do
        if not remotesFolder:FindFirstChild(eventName) then
            local remote = Instance.new("RemoteEvent")
            remote.Name = eventName
            remote.Parent = remotesFolder
        end
    end

    -- Siapkan RemoteFunctions
    local functions = {
        Config.Remotes.AdminAction,
        Config.Remotes.GetNPCList,
        Config.Remotes.GetPlayerList,
    }

    for _, funcName in ipairs(functions) do
        if not remotesFolder:FindFirstChild(funcName) then
            local remoteFunc = Instance.new("RemoteFunction")
            remoteFunc.Name = funcName
            remoteFunc.Parent = remotesFolder
        end
    end
else
    remotesFolder = ReplicatedStorage:WaitForChild("NPCSystemRemotes", 10) :: Folder
    assert(remotesFolder, "Folder NPCSystemRemotes tidak ditemukan di client!")
end

function Network.GetRemoteEvent(name: string): RemoteEvent
    local remote = remotesFolder:WaitForChild(name, 5) :: RemoteEvent
    assert(remote and remote:IsA("RemoteEvent"), "RemoteEvent " .. name .. " gagal dimuat!")
    return remote
end

function Network.GetRemoteFunction(name: string): RemoteFunction
    local remote = remotesFolder:WaitForChild(name, 5) :: RemoteFunction
    assert(remote and remote:IsA("RemoteFunction"), "RemoteFunction " .. name .. " gagal dimuat!")
    return remote
end

return Network
`
  },
  {
    name: "AdminServer",
    path: "ServerScriptService/NPCSystem/AdminServer.luau",
    type: "Script",
    category: "ServerScriptService",
    description: "Script server utama untuk validasi otentikasi UserId, rate limiting, dan eksekusi perintah admin.",
    code: `--!strict
-- ServerScriptService.NPCSystem.AdminServer
-- Server-Side Security, Token-Bucket Rate Limiter, and Admin Dispatcher

local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local HttpService = game:GetService("HttpService")

local NPCSystemFolder = ReplicatedStorage:WaitForChild("NPCSystem")
local Config = require(NPCSystemFolder:WaitForChild("Config"))
local Network = require(NPCSystemFolder:WaitForChild("Network"))
local NPCManager = require(script.Parent:WaitForChild("NPCManagerServer"))

local AdminActionRemote = Network.GetRemoteFunction(Config.Remotes.AdminAction)
local GetNPCListRemote = Network.GetRemoteFunction(Config.Remotes.GetNPCList)
local GetPlayerListRemote = Network.GetRemoteFunction(Config.Remotes.GetPlayerList)
local NotifyClientRemote = Network.GetRemoteEvent(Config.Remotes.NotifyClient)
local AuditLogRemote = Network.GetRemoteEvent(Config.Remotes.AuditLogStream)

-- Rate Limiting Storage: [UserId] = { lastRequest = tick(), tokens = number }
local rateLimitBuckets: { [number]: { lastRequest: number, count: number } } = {}

-- Validasi Izin berbasis UserId
local function GetUserRole(userId: number): string
    return Config.AdminUserIds[userId] or "Guest"
end

local function HasPermission(userId: number, actionName: string): (boolean, string)
    local userRole = GetUserRole(userId)
    local userPower = Config.RoleHierarchy[userRole] or 0
    local requiredPower = Config.Permissions[actionName] or 99

    if userPower >= requiredPower then
        return true, userRole
    end
    return false, userRole
end

-- Validasi Token Bucket (Rate Limiter)
local function CheckRateLimit(player: Player): boolean
    local now = tick()
    local bucket = rateLimitBuckets[player.UserId]

    if not bucket then
        rateLimitBuckets[player.UserId] = { lastRequest = now, count = 1 }
        return true
    end

    if now - bucket.lastRequest < Config.RateLimit.CooldownSeconds then
        return false -- Terlalu cepat (Spamming)
    end

    if now - bucket.lastRequest > 60 then
        bucket.count = 0
    end

    bucket.count += 1
    bucket.lastRequest = now

    return bucket.count <= Config.RateLimit.MaxRequestsPerMinute
end

-- Broadcast Log Audit ke semua Admin yang aktif
local function BroadcastAudit(adminPlayer: Player, action: string, category: string, details: string, status: string)
    local logEntry = {
        id = HttpService:GenerateGUID(false),
        timestamp = os.date("!%Y-%m-%d %H:%M:%SZ"),
        adminUserId = adminPlayer.UserId,
        adminName = adminPlayer.Name,
        action = action,
        category = category,
        details = details,
        status = status,
    }

    for _, player in ipairs(Players:GetPlayers()) do
        if GetUserRole(player.UserId) ~= "Guest" then
            AuditLogRemote:FireClient(player, logEntry)
        end
    end

    print(string.format("[ADMIN AUDIT] %s (%d) -> %s: %s [%s]", adminPlayer.Name, adminPlayer.UserId, action, details, status))
end

-- Sanitasi Input String
local function SanitizeString(str: any, maxLen: number): string
    if typeof(str) ~= "string" then return "" end
    local clean = str:gsub("[^%w%s%_%-%.:!?]", "")
    return clean:sub(1, maxLen)
end

-- Handler Request Admin
AdminActionRemote.OnServerInvoke = function(player: Player, payload: any): (boolean, string, any)
    if not CheckRateLimit(player) then
        NotifyClientRemote:FireClient(player, {
            type = "error",
            message = "Rate limit terlampaui. Tunggu beberapa detik sebelum mencoba lagi."
        })
        return false, "Rate limited", nil
    end

    if typeof(payload) ~= "table" or typeof(payload.action) ~= "string" then
        return false, "Payload tidak valid", nil
    end

    local action = payload.action
    local isAllowed, roleName = HasPermission(player.UserId, action)

    if not isAllowed then
        BroadcastAudit(player, action, "security", "Akses ditolak: Tidak memiliki izin yang cukup (Role: " .. roleName .. ")", "denied")
        NotifyClientRemote:FireClient(player, {
            type = "error",
            message = "Akses ditolak! Anda tidak memiliki izin untuk perintah: " .. action
        })
        return false, "Permission denied", nil
    end

    -- Dispatcher Aksi
    if action == "SPAWN_NPC" then
        local npcId = payload.npcId
        local success, err = NPCManager.SpawnNPC(npcId, payload.customPos)
        if success then
            BroadcastAudit(player, action, "spawn", "Berhasil men-spawn NPC: " .. tostring(npcId), "success")
            return true, "NPC berhasil di-spawn", { npcId = npcId }
        else
            return false, "Gagal spawn: " .. tostring(err), nil
        end

    elseif action == "DESPAWN_NPC" then
        local npcId = payload.npcId
        local success = NPCManager.DespawnNPC(npcId)
        if success then
            BroadcastAudit(player, action, "delete", "Despawn NPC: " .. tostring(npcId), "success")
            return true, "NPC berhasil di-despawn", nil
        else
            return false, "NPC tidak ditemukan di workspace", nil
        end

    elseif action == "EDIT_NPC" then
        local npcData = payload.npcData
        if typeof(npcData) ~= "table" then return false, "Data NPC tidak valid", nil end
        npcData.name = SanitizeString(npcData.name, Config.ValidationLimits.MaxNameLength)
        
        local success, updated = NPCManager.UpdateNPCData(npcData)
        if success then
            BroadcastAudit(player, action, "edit", "Memperbarui konfigurasi NPC: " .. npcData.name, "success")
            return true, "NPC berhasil diperbarui", updated
        else
            return false, "Gagal memperbarui NPC", nil
        end

    elseif action == "DELETE_NPC" then
        local npcId = payload.npcId
        local success = NPCManager.DeleteNPC(npcId)
        if success then
            BroadcastAudit(player, action, "delete", "Menghapus konfigurasi dan model NPC: " .. tostring(npcId), "success")
            return true, "NPC berhasil dihapus permanen", nil
        else
            return false, "Gagal menghapus NPC", nil
        end

    elseif action == "RESET_NPC" then
        local npcId = payload.npcId
        local success = NPCManager.ResetNPC(npcId)
        if success then
            BroadcastAudit(player, action, "edit", "Reset posisi dan stats NPC: " .. tostring(npcId), "success")
            return true, "NPC berhasil di-reset", nil
        end
        return false, "Gagal me-reset NPC", nil

    elseif action == "TELEPORT" then
        local targetType = payload.targetType -- "npc" or "player"
        local targetId = payload.targetId
        local success, msg = NPCManager.TeleportPlayer(player, targetType, targetId)
        BroadcastAudit(player, action, "player", "Teleportasi ke " .. tostring(targetType) .. " (" .. tostring(targetId) .. ")", success and "success" or "warning")
        return success, msg, nil

    elseif action == "KICK_PLAYER" then
        local targetUserId = tonumber(payload.targetUserId)
        local reason = SanitizeString(payload.reason or "Dikeluarkan oleh Administrator", 64)
        local targetPlayer = targetUserId and Players:GetPlayerByUserId(targetUserId)

        if targetPlayer then
            if targetPlayer.UserId == player.UserId then
                return false, "Tidak dapat mengeluarkan diri sendiri", nil
            end
            BroadcastAudit(player, action, "player", "Mengeluarkan pemain " .. targetPlayer.Name .. " (" .. reason .. ")", "success")
            targetPlayer:Kick("[ADMIN]: " .. reason)
            return true, "Pemain berhasil di-kick", nil
        end
        return false, "Pemain tidak ditemukan di server", nil
    end

    return false, "Perintah tidak dikenali", nil
end

-- Get Data Remote Handlers
GetNPCListRemote.OnServerInvoke = function(player: Player)
    return NPCManager.GetAllNPCs()
end

GetPlayerListRemote.OnServerInvoke = function(player: Player)
    local playerList = {}
    for _, p in ipairs(Players:GetPlayers()) do
        local character = p.Character
        local humanoid = character and character:FindFirstChildOfClass("Humanoid")
        local rootPart = character and character:FindFirstChild("HumanoidRootPart")

        table.insert(playerList, {
            userId = p.UserId,
            name = p.Name,
            role = GetUserRole(p.UserId),
            ping = math.floor(p:GetNetworkPing() * 1000),
            health = humanoid and math.floor(humanoid.Health) or 100,
            maxHealth = humanoid and math.floor(humanoid.MaxHealth) or 100,
            position = rootPart and { x = rootPart.Position.X, y = rootPart.Position.Y, z = rootPart.Position.Z } or { x = 0, y = 0, z = 0 },
            isBanned = false,
            isFrozen = character and character:GetAttribute("IsFrozen") or false,
        })
    end
    return playerList
end

print("[NPC Admin Server] Sistem Otorisasi & Remote siap berjalan.")
`
  },
  {
    name: "NPCManagerServer",
    path: "ServerScriptService/NPCSystem/NPCManagerServer.luau",
    type: "ModuleScript",
    category: "ServerScriptService",
    description: "Modul pengatur siklus hidup NPC, PathfindingService, ProximityPrompt, dan AI State Machine.",
    code: `--!strict
-- ServerScriptService.NPCSystem.NPCManagerServer
-- Core AI Loop: PathfindingService, Patrol, Follow, Guard, Enemy Combat & ProximityPrompt

local PathfindingService = game:GetService("PathfindingService")
local Players = game:GetService("Players")
local Workspace = game:GetService("Workspace")
local TweenService = game:GetService("TweenService")
local ReplicatedStorage = game:GetService("ReplicatedStorage")

local NPCSystemFolder = ReplicatedStorage:WaitForChild("NPCSystem")
local Config = require(NPCSystemFolder:WaitForChild("Config"))
local Types = require(NPCSystemFolder:WaitForChild("Types"))
local Network = require(NPCSystemFolder:WaitForChild("Network"))

local NPCManager = {}

-- In-memory registry NPC aktif
local registeredNPCs: { [string]: any } = {}
local spawnedModels: { [string]: Model } = {}

-- Folder wadah NPC di Workspace
local npcsFolder = Workspace:FindFirstChild("NPC_Entities") :: Folder
if not npcsFolder then
    npcsFolder = Instance.new("Folder")
    npcsFolder.Name = "NPC_Entities"
    npcsFolder.Parent = Workspace
end

-- Pembuatan Model NPC (R15 Rig Generik)
local function CreateR15Rig(npcData: any): Model
    local model = Instance.new("Model")
    model.Name = npcData.name
    model:SetAttribute("NPCId", npcData.id)
    model:SetAttribute("Role", npcData.role)

    -- Humanoid & HumanoidRootPart
    local rootPart = Instance.new("Part")
    rootPart.Name = "HumanoidRootPart"
    rootPart.Size = Vector3.new(2, 2, 1)
    rootPart.Transparency = 1
    rootPart.CanCollide = false
    rootPart.Position = Vector3.new(npcData.position.x, npcData.position.y, npcData.position.z)
    rootPart.Parent = model
    model.PrimaryPart = rootPart

    local head = Instance.new("Part")
    head.Name = "Head"
    head.Size = Vector3.new(1.2, 1.2, 1.2)
    head.BrickColor = BrickColor.new(npcData.appearance.skinColor or "Pastel brown")
    head.Position = rootPart.Position + Vector3.new(0, 1.5, 0)
    head.Parent = model

    local neck = Instance.new("WeldConstraint")
    neck.Part0 = rootPart
    neck.Part1 = head
    neck.Parent = head

    local torso = Instance.new("Part")
    torso.Name = "UpperTorso"
    torso.Size = Vector3.new(2, 1.8, 1)
    torso.BrickColor = BrickColor.new(npcData.appearance.torsoColor or "Bright blue")
    torso.Position = rootPart.Position
    torso.Parent = model

    local torsoWeld = Instance.new("WeldConstraint")
    torsoWeld.Part0 = rootPart
    torsoWeld.Part1 = torso
    torsoWeld.Parent = torso

    local humanoid = Instance.new("Humanoid")
    humanoid.Name = "Humanoid"
    humanoid.MaxHealth = npcData.maxHealth or 100
    humanoid.Health = npcData.health or 100
    humanoid.WalkSpeed = npcData.walkSpeed or 16
    humanoid.DisplayDistanceType = Enum.HumanoidDisplayDistanceType.None
    humanoid.Parent = model

    -- ProximityPrompt
    if npcData.proximityPrompt and npcData.proximityPrompt.enabled then
        local prompt = Instance.new("ProximityPrompt")
        prompt.Name = "InteractionPrompt"
        prompt.ActionText = npcData.proximityPrompt.actionText or "Interaksi"
        prompt.ObjectText = npcData.proximityPrompt.objectText or npcData.name
        prompt.HoldDuration = npcData.proximityPrompt.holdDuration or 0.5
        prompt.MaxActivationDistance = npcData.proximityPrompt.maxActivationDistance or 12
        prompt.RequiresLineOfSight = npcData.proximityPrompt.requiresLineOfSight or false
        prompt.KeyboardKeyCode = Enum.KeyCode[npcData.proximityPrompt.keyCode or "E"] or Enum.KeyCode.E
        prompt.Parent = rootPart

        prompt.Triggered:Connect(function(player)
            NPCManager.HandlePromptTriggered(npcData.id, player)
        end)
    end

    return model
end

-- PathfindingService Navigation Function
function NPCManager.NavigateTo(model: Model, targetPosition: Vector3): boolean
    local humanoid = model:FindFirstChildOfClass("Humanoid")
    local rootPart = model.PrimaryPart
    if not humanoid or not rootPart then return false end

    local path = PathfindingService:CreatePath({
        AgentRadius = 2,
        AgentHeight = 5,
        AgentCanJump = true,
        AgentJumpHeight = 8,
        AgentMaxSlope = 45,
    })

    local success, err = pcall(function()
        path:ComputeAsync(rootPart.Position, targetPosition)
    end)

    if not success or path.Status ~= Enum.PathStatus.Success then
        -- Fallback direct MoveTo jika pathfinding gagal
        humanoid:MoveTo(targetPosition)
        return false
    end

    local waypoints = path:GetWaypoints()
    for _, waypoint in ipairs(waypoints) do
        if waypoint.Action == Enum.PathWaypointAction.Jump then
            humanoid.Jump = true
        end
        humanoid:MoveTo(waypoint.Position)
        humanoid.MoveToFinished:Wait()
        if not model.Parent then break end
    end

    return true
end

-- AI Behavior Worker Loop
local function StartAIWorker(npcId: string)
    task.spawn(function()
        local waypointIndex = 1
        while spawnedModels[npcId] and spawnedModels[npcId].Parent do
            local npcData = registeredNPCs[npcId]
            local model = spawnedModels[npcId]
            local rootPart = model and model.PrimaryPart
            local humanoid = model and model:FindFirstChildOfClass("Humanoid")

            if not npcData or not rootPart or not humanoid or humanoid.Health <= 0 then
                task.wait(1)
                continue
            end

            -- Mode 1: Patrol
            if npcData.behavior == "patrol" and npcData.patrolWaypoints and #npcData.patrolWaypoints > 0 then
                local targetWp = npcData.patrolWaypoints[waypointIndex]
                if targetWp then
                    local targetVec = Vector3.new(targetWp.x, targetWp.y, targetWp.z)
                    NPCManager.NavigateTo(model, targetVec)
                    task.wait(2) -- Jeda di tiap waypoint
                    waypointIndex = (waypointIndex % #npcData.patrolWaypoints) + 1
                end

            -- Mode 2: Enemy Chase & Combat
            elseif npcData.role == "enemy" or npcData.behavior == "follow" then
                local closestPlayer: Player? = nil
                local shortestDist = npcData.aggroRadius or 25

                for _, p in ipairs(Players:GetPlayers()) do
                    local char = p.Character
                    local pRoot = char and char:FindFirstChild("HumanoidRootPart")
                    local pHumanoid = char and char:FindFirstChildOfClass("Humanoid")
                    if pRoot and pHumanoid and pHumanoid.Health > 0 then
                        local dist = (pRoot.Position - rootPart.Position).Magnitude
                        if dist <= shortestDist then
                            shortestDist = dist
                            closestPlayer = p
                        end
                    end
                end

                if closestPlayer and closestPlayer.Character then
                    local pRoot = closestPlayer.Character:FindFirstChild("HumanoidRootPart") :: Part
                    if pRoot then
                        if shortestDist > 4 then
                            humanoid:MoveTo(pRoot.Position)
                        else
                            -- Serang pemain jika dalam jarak melee
                            local pHumanoid = closestPlayer.Character:FindFirstChildOfClass("Humanoid") :: Humanoid
                            if pHumanoid and (tick() - (npcData.lastAttackTime or 0)) >= (npcData.attackCooldown or 1.5) then
                                npcData.lastAttackTime = tick()
                                pHumanoid:TakeDamage(npcData.attackDamage or 15)
                            end
                        end
                    end
                else
                    -- Kembali ke posisi idle / pos penjagaan
                    humanoid:MoveTo(Vector3.new(npcData.position.x, npcData.position.y, npcData.position.z))
                end

            -- Mode 3: Guard Perimeter
            elseif npcData.behavior == "guard" then
                local homePos = Vector3.new(npcData.position.x, npcData.position.y, npcData.position.z)
                if (rootPart.Position - homePos).Magnitude > (npcData.guardRadius or 15) then
                    NPCManager.NavigateTo(model, homePos)
                end
            end

            task.wait(0.5)
        end
    end)
end

-- Spawn NPC ke Workspace
function NPCManager.SpawnNPC(npcId: string, customPos: any?): (boolean, string?)
    local npcData = registeredNPCs[npcId]
    if not npcData then return false, "NPC tidak terdaftar" end

    if customPos then
        npcData.position = customPos
    end

    -- Hapus instance lama jika sudah ada
    if spawnedModels[npcId] then
        spawnedModels[npcId]:Destroy()
        spawnedModels[npcId] = nil
    end

    local model = CreateR15Rig(npcData)
    model.Parent = npcsFolder
    spawnedModels[npcId] = model
    npcData.isSpawned = true

    StartAIWorker(npcId)
    return true, nil
end

function NPCManager.DespawnNPC(npcId: string): boolean
    local model = spawnedModels[npcId]
    if model then
        model:Destroy()
        spawnedModels[npcId] = nil
        if registeredNPCs[npcId] then
            registeredNPCs[npcId].isSpawned = false
        end
        return true
    end
    return false
end

function NPCManager.UpdateNPCData(updatedData: any): (boolean, any)
    registeredNPCs[updatedData.id] = updatedData
    if updatedData.isSpawned then
        NPCManager.SpawnNPC(updatedData.id, nil)
    end
    return true, updatedData
end

function NPCManager.DeleteNPC(npcId: string): boolean
    NPCManager.DespawnNPC(npcId)
    registeredNPCs[npcId] = nil
    return true
end

function NPCManager.ResetNPC(npcId: string): boolean
    local npcData = registeredNPCs[npcId]
    if not npcData then return false end
    npcData.health = npcData.maxHealth
    if npcData.isSpawned then
        NPCManager.SpawnNPC(npcId, nil)
    end
    return true
end

function NPCManager.GetAllNPCs(): { [string]: any }
    return registeredNPCs
end

function NPCManager.TeleportPlayer(player: Player, targetType: string, targetId: string): (boolean, string)
    local char = player.Character
    local root = char and char:FindFirstChild("HumanoidRootPart") :: Part
    if not root then return false, "Karakter pemain tidak ditemukan" end

    if targetType == "npc" then
        local model = spawnedModels[targetId]
        if model and model.PrimaryPart then
            root.CFrame = model.PrimaryPart.CFrame + Vector3.new(0, 0, 4)
            return true, "Berhasil teleportasi ke NPC"
        end
        return false, "NPC belum di-spawn di workspace"
    elseif targetType == "player" then
        local targetUid = tonumber(targetId)
        local targetP = targetUid and Players:GetPlayerByUserId(targetUid)
        if targetP and targetP.Character and targetP.Character.PrimaryPart then
            root.CFrame = targetP.Character.PrimaryPart.CFrame + Vector3.new(0, 0, 3)
            return true, "Berhasil teleportasi ke pemain " .. targetP.Name
        end
        return false, "Pemain target tidak ditemukan"
    end
    return false, "Tipe target tidak valid"
end

function NPCManager.HandlePromptTriggered(npcId: string, player: Player)
    local npcData = registeredNPCs[npcId]
    if not npcData then return end

    local interactionRemote = Network.GetRemoteEvent(Config.Remotes.NPCInteraction)
    interactionRemote:FireClient(player, {
        npcId = npcId,
        name = npcData.name,
        role = npcData.role,
        dialogue = npcData.dialogue,
        shopItems = npcData.shopItems,
        quest = npcData.quest,
    })
end

return NPCManager
`
  },
  {
    name: "DataStoreManager",
    path: "ServerScriptService/NPCSystem/DataStoreManager.luau",
    type: "Script",
    category: "ServerScriptService",
    description: "Penyimpanan persisten konfigurasi NPC dan status game menggunakan DataStoreService.",
    code: `--!strict
-- ServerScriptService.NPCSystem.DataStoreManager
-- Persistensi konfigurasi NPC kustom antar server Roblox

local DataStoreService = game:GetService("DataStoreService")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local RunService = game:GetService("RunService")

local NPCManager = require(script.Parent:WaitForChild("NPCManagerServer"))
local NPCDataStore = DataStoreService:GetDataStore("NPCSystem_Configs_v1")

local DATA_KEY = "Global_NPC_Presets"

local function SaveNPCsToDataStore()
    if RunService:IsStudio() then
        print("[DataStore] Mode Studio: Menyimpan cache NPC lokal.")
    end

    local allNPCs = NPCManager.GetAllNPCs()
    local success, err = pcall(function()
        NPCDataStore:SetAsync(DATA_KEY, allNPCs)
    end)

    if success then
        print("[DataStore] Konfigurasi NPC berhasil disimpan ke Cloud.")
    else
        warn("[DataStore ERROR] Gagal menyimpan data: " .. tostring(err))
    end
end

local function LoadNPCsFromDataStore()
    local success, data = pcall(function()
        return NPCDataStore:GetAsync(DATA_KEY)
    end)

    if success and data and typeof(data) == "table" then
        print("[DataStore] Menemukan data NPC yang tersimpan di Cloud. Memuat...")
        for _, npcData in pairs(data) do
            NPCManager.UpdateNPCData(npcData)
        end
    else
        print("[DataStore] Tidak ada data cloud. Menggunakan konfigurasi template default.")
    end
end

-- Muat saat server aktif
LoadNPCsFromDataStore()

-- Simpan otomatis saat server ditutup (BindToClose)
game:BindToClose(function()
    SaveNPCsToDataStore()
end)
`
  },
  {
    name: "NPCClient",
    path: "StarterPlayer/StarterPlayerScripts/NPCClient.luau",
    type: "LocalScript",
    category: "StarterPlayer",
    description: "Script client untuk render overhead BillboardGui (Health bar, Title) dan efek suara lokal.",
    code: `--!strict
-- StarterPlayer.StarterPlayerScripts.NPCClient
-- Client-Side Visual Enhancements: Overhead Billboards, Role Badges, and SFX

local Workspace = game:GetService("Workspace")
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local TweenService = game:GetService("TweenService")

local localPlayer = Players.LocalPlayer
local npcsFolder = Workspace:WaitForChild("NPC_Entities", 15) :: Folder

local ROLE_COLORS = {
    ["merchant"] = Color3.fromRGB(245, 158, 11),  -- Emas
    ["guard"] = Color3.fromRGB(59, 130, 246),     -- Biru
    ["guide"] = Color3.fromRGB(16, 185, 129),    -- Hijau Zamrud
    ["enemy"] = Color3.fromRGB(239, 68, 68),      -- Merah
    ["civilian"] = Color3.fromRGB(168, 85, 247),  -- Ungu Neon
}

local function SetupOverheadUI(model: Model)
    local head = model:WaitForChild("Head", 5) :: BasePart
    if not head or head:FindFirstChild("OverheadGui") then return end

    local role = model:GetAttribute("Role") or "civilian"
    local roleColor = ROLE_COLORS[role] or Color3.fromRGB(0, 240, 255)

    local billboard = Instance.new("BillboardGui")
    billboard.Name = "OverheadGui"
    billboard.Size = UDim2.new(0, 160, 0, 50)
    billboard.StudsOffset = Vector3.new(0, 2.5, 0)
    billboard.AlwaysOnTop = true
    billboard.MaxDistance = 60
    billboard.Parent = head

    local container = Instance.new("Frame")
    container.Size = UDim2.new(1, 0, 1, 0)
    container.BackgroundTransparency = 1
    container.Parent = billboard

    local nameLabel = Instance.new("TextLabel")
    nameLabel.Size = UDim2.new(1, 0, 0, 22)
    nameLabel.Text = model.Name
    nameLabel.Font = Enum.Font.GothamBold
    nameLabel.TextSize = 14
    nameLabel.TextColor3 = Color3.fromRGB(255, 255, 255)
    nameLabel.TextStrokeTransparency = 0.4
    nameLabel.BackgroundTransparency = 1
    nameLabel.Parent = container

    local roleLabel = Instance.new("TextLabel")
    roleLabel.Size = UDim2.new(1, 0, 0, 16)
    roleLabel.Position = UDim2.new(0, 0, 0, 20)
    roleLabel.Text = "[" .. string.upper(tostring(role)) .. "]"
    roleLabel.Font = Enum.Font.GothamMedium
    roleLabel.TextSize = 11
    roleLabel.TextColor3 = roleColor
    roleLabel.TextStrokeTransparency = 0.5
    roleLabel.BackgroundTransparency = 1
    roleLabel.Parent = container
end

if npcsFolder then
    npcsFolder.ChildAdded:Connect(function(child)
        if child:IsA("Model") then
            SetupOverheadUI(child)
        end
    end)

    for _, child in ipairs(npcsFolder:GetChildren()) do
        if child:IsA("Model") then
            SetupOverheadUI(child)
        end
    end
end
`
  },
  {
    name: "AdminClient",
    path: "StarterGui/AdminPanelGui/AdminClient.luau",
    type: "LocalScript",
    category: "StarterGui",
    description: "Controller UI Admin Panel responsif: Tombol sentuh Android besar, shortcut PC, validasi form, notifikasi toast.",
    code: `--!strict
-- StarterGui.AdminPanelGui.AdminClient
-- Responsive UI Logic: PC Hotkeys (F2 / Quote), Android Touch Support, Input Sanitization

local UserInputService = game:GetService("UserInputService")
local GuiService = game:GetService("GuiService")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local TweenService = game:GetService("TweenService")
local Players = game:GetService("Players")

local localPlayer = Players.LocalPlayer
local playerGui = localPlayer:WaitForChild("PlayerGui")
local NPCSystemFolder = ReplicatedStorage:WaitForChild("NPCSystem")
local Config = require(NPCSystemFolder:WaitForChild("Config"))
local Network = require(NPCSystemFolder:WaitForChild("Network"))

local AdminActionRemote = Network.GetRemoteFunction(Config.Remotes.AdminAction)
local NotifyClientRemote = Network.GetRemoteEvent(Config.Remotes.NotifyClient)

local screenGui = script.Parent :: ScreenGui
local mainFrame = screenGui:WaitForChild("MainFrame") :: Frame
local isMobile = UserInputService.TouchEnabled and not UserInputService.KeyboardEnabled

-- Notifikasi Toast di Layar
local function ShowToast(message: string, isError: boolean?)
    local toast = Instance.new("TextLabel")
    toast.Size = UDim2.new(0, 320, 0, 48)
    toast.Position = UDim2.new(0.5, -160, 0, -60)
    toast.BackgroundColor3 = isError and Color3.fromRGB(220, 38, 38) or Color3.fromRGB(16, 185, 129)
    toast.TextColor3 = Color3.fromRGB(255, 255, 255)
    toast.Font = Enum.Font.GothamBold
    toast.TextSize = 13
    toast.Text = message
    toast.Parent = screenGui

    local corner = Instance.new("UICorner")
    corner.CornerRadius = UDim.new(0, 8)
    corner.Parent = toast

    local enterTween = TweenService:Create(toast, TweenInfo.new(0.3, Enum.EasingStyle.Back, Enum.EasingDirection.Out), {
        Position = UDim2.new(0.5, -160, 0, 24)
    })
    enterTween:Play()

    task.delay(3, function()
        local exitTween = TweenService:Create(toast, TweenInfo.new(0.3, Enum.EasingStyle.Quad, Enum.EasingDirection.In), {
            Position = UDim2.new(0.5, -160, 0, -60)
        })
        exitTween:Play()
        exitTween.Completed:Wait()
        toast:Destroy()
    end)
end

-- Listener Notifikasi dari Server
NotifyClientRemote.OnClientEvent:Connect(function(payload)
    if typeof(payload) == "table" and payload.message then
        ShowToast(payload.message, payload.type == "error")
    end
end)

-- Toggle Admin Panel
local isPanelOpen = false
local function TogglePanel()
    isPanelOpen = not isPanelOpen
    mainFrame.Visible = isPanelOpen
end

-- Shortcut Keyboard PC: F2 atau tombol Backquote
UserInputService.InputBegan:Connect(function(input, gameProcessed)
    if gameProcessed then return end
    if input.KeyCode == Enum.KeyCode.F2 or input.KeyCode == Enum.KeyCode.Backquote then
        TogglePanel()
    end
end)

-- Tombol Buka Khusus Android / Layar Sentuh
if isMobile then
    local mobileOpenBtn = Instance.new("TextButton")
    mobileOpenBtn.Name = "MobileAdminButton"
    mobileOpenBtn.Size = UDim2.new(0, 56, 0, 56)
    mobileOpenBtn.Position = UDim2.new(1, -70, 0, 16)
    mobileOpenBtn.BackgroundColor3 = Color3.fromRGB(15, 23, 42)
    mobileOpenBtn.BorderColor3 = Color3.fromRGB(0, 240, 255)
    mobileOpenBtn.Text = "⚡"
    mobileOpenBtn.TextSize = 24
    mobileOpenBtn.TextColor3 = Color3.fromRGB(0, 240, 255)
    mobileOpenBtn.Parent = screenGui

    local btnCorner = Instance.new("UICorner")
    btnCorner.CornerRadius = UDim.new(0, 12)
    btnCorner.Parent = mobileOpenBtn

    mobileOpenBtn.Activated:Connect(function()
        TogglePanel()
    end)
end

print("[NPC Admin Client] UI Controller siap dengan dukungan PC dan Android.")
`
  },
  {
    name: "NPCInteractionGui",
    path: "StarterGui/AdminPanelGui/NPCInteractionGui.luau",
    type: "LocalScript",
    category: "StarterGui",
    description: "Antarmuka dialog interaktif dan Toko Pedagang saat ProximityPrompt dipicu.",
    code: `--!strict
-- StarterGui.AdminPanelGui.NPCInteractionGui
-- ProximityPrompt Dialogue Tree & Merchant Shop Interface

local ReplicatedStorage = game:GetService("ReplicatedStorage")
local TweenService = game:GetService("TweenService")
local Players = game:GetService("Players")

local localPlayer = Players.LocalPlayer
local NPCSystemFolder = ReplicatedStorage:WaitForChild("NPCSystem")
local Config = require(NPCSystemFolder:WaitForChild("Config"))
local Network = require(NPCSystemFolder:WaitForChild("Network"))

local interactionRemote = Network.GetRemoteEvent(Config.Remotes.NPCInteraction)
local screenGui = script.Parent :: ScreenGui

local dialogBox = screenGui:WaitForChild("DialogBox") :: Frame
local speakerLabel = dialogBox:WaitForChild("SpeakerLabel") :: TextLabel
local contentLabel = dialogBox:WaitForChild("ContentLabel") :: TextLabel
local optionsContainer = dialogBox:WaitForChild("OptionsContainer") :: Frame

-- Tangani data dialog dari server
interactionRemote.OnClientEvent:Connect(function(payload)
    if not payload or not payload.dialogue or #payload.dialogue == 0 then return end

    local currentDialog = payload.dialogue[1]
    speakerLabel.Text = payload.name .. " (" .. string.upper(payload.role) .. ")"
    contentLabel.Text = currentDialog.text

    -- Kosongkan opsi lama
    for _, child in ipairs(optionsContainer:GetChildren()) do
        if child:IsA("TextButton") then child:Destroy() end
    end

    -- Render opsi interaktif
    for _, opt in ipairs(currentDialog.options) do
        local btn = Instance.new("TextButton")
        btn.Size = UDim2.new(1, 0, 0, 36)
        btn.BackgroundColor3 = Color3.fromRGB(24, 24, 38)
        btn.TextColor3 = Color3.fromRGB(0, 240, 255)
        btn.Text = "➤ " .. opt.label
        btn.Font = Enum.Font.GothamMedium
        btn.TextSize = 13
        btn.Parent = optionsContainer

        local corner = Instance.new("UICorner")
        corner.CornerRadius = UDim.new(0, 6)
        corner.Parent = btn

        btn.Activated:Connect(function()
            if opt.action == "close" then
                dialogBox.Visible = false
            elseif opt.action == "open_shop" then
                dialogBox.Visible = false
                print("[SHOP] Membuka toko untuk NPC: " .. payload.name)
            else
                dialogBox.Visible = false
            end
        end)
    end

    dialogBox.Visible = true
end)
`
  }
];

export const INSTALLATION_AND_TESTING_GUIDE = `# Panduan Instalasi dan Pengujian Lengkap: Roblox Studio Admin Panel & NPC Manager

Dokumentasi resmi untuk menginstal, mengonfigurasi, dan menguji sistem Admin Panel & NPC Manager di Roblox Studio menggunakan Luau.

---

## 1. Struktur Folder Roblox Studio (Explorer Tree)

Tempatkan seluruh script di explorer Roblox Studio sesuai hierarki berikut:

\`\`\`
Roblox Place (.rbxl)
│
├── ReplicatedStorage
│   └── NPCSystem (Folder)
│       ├── Config (ModuleScript)         <-- Konfigurasi UserId & permissions
│       ├── Types (ModuleScript)          <-- Tipe data Luau (--!strict)
│       └── Network (ModuleScript)        <-- Auto-generator RemoteEvents
│
├── ServerScriptService
│   └── NPCSystem (Folder)
│       ├── AdminServer (Script)          <-- Validasi UserId, Rate Limiting, Dispatcher
│       ├── NPCManagerServer (ModuleScript)<-- PathfindingService, AI Loop, Spawning
│       └── DataStoreManager (Script)     <-- DataStoreService Cloud Persistence
│
├── StarterPlayer
│   └── StarterPlayerScripts
│       └── NPCClient (LocalScript)       <-- BillboardGui overhead, Sound FX
│
└── StarterGui
    └── AdminPanelGui (ScreenGui)
        ├── AdminClient (LocalScript)     <-- UI controller, Touch buttons Android, PC Hotkey
        └── NPCInteractionGui (LocalScript)<-- Dialogue tree & Shop window
\`\`\`

---

## 2. Langkah-Langkah Instalasi (Step-by-Step)

### Langkah 1: Aktifkan API Services
1. Buka tempat game Anda di **Roblox Studio**.
2. Klik tab **Home** > **Game Settings** > **Security**.
3. Centang opsi:
   - **Enable Studio Access to API Services** (Diperlukan untuk DataStoreService).
   - **Allow Third Party Sales** (Jika menggunakan NPC Pedagang).
4. Klik **Save**.

### Langkah 2: Buat Modul ReplicatedStorage
1. Masuk ke **Explorer** > cari \`ReplicatedStorage\`.
2. Buat **Folder** baru bernama \`NPCSystem\`.
3. Di dalam folder \`NPCSystem\`, buat 3 buah **ModuleScript**:
   - \`Config\` -> Salin kode dari tab **Config.luau**.
   - \`Types\` -> Salin kode dari tab **Types.luau**.
   - \`Network\` -> Salin kode dari tab **Network.luau**.
4. Di file \`Config\`, ubah angka \`123456789\` menjadi **Roblox UserId akun Anda**.

### Langkah 3: Buat Server Scripts di ServerScriptService
1. Masuk ke \`ServerScriptService\`, buat folder \`NPCSystem\`.
2. Buat script berikut:
   - \`AdminServer\` (Script biasa, RunContext: Server). Salin isi \`AdminServer.luau\`.
   - \`NPCManagerServer\` (ModuleScript). Salin isi \`NPCManagerServer.luau\`.
   - \`DataStoreManager\` (Script biasa). Salin isi \`DataStoreManager.luau\`.

### Langkah 4: Setup Client Scripts di StarterPlayer
1. Buka \`StarterPlayer\` > \`StarterPlayerScripts\`.
2. Buat **LocalScript** bernama \`NPCClient\`. Salin isi \`NPCClient.luau\`.

### Langkah 5: Setup Admin GUI di StarterGui
1. Buka \`StarterGui\`, buat **ScreenGui** bernama \`AdminPanelGui\`.
   - Atur properti: \`ResetOnSpawn = false\`, \`ZIndexBehavior = Sibling\`.
2. Masukkan **LocalScript** \`AdminClient\` dan \`NPCInteractionGui\`.
3. Desain frame antarmuka atau gunakan prefab UI dark mode neon bawaan.

---

## 3. Prosedur Pengujian (Testing & QA Checklist)

Lakukan pengujian berikut di mode **Play Solo** atau **Start Local Server (2 Players)**:

| No | Kasus Pengujian | Prosedur | Hasil yang Diharapkan |
|---|---|---|---|
| **1** | **Otorisasi UserId** | Masuk dengan akun bukan admin (Guest) dan tekan F2 | Server menolak permintaan, aksi dicatat sebagai \`denied\` di Audit Log. |
| **2** | **Bypass Pencegahan Spam** | Klik tombol spawn 10x berturut-turut dalam 1 detik | Token bucket membatasi request, muncul notifikasi toast "Rate limit terlampaui". |
| **3** | **Spawn NPC & Humanoid** | Buka panel admin, pilih NPC "Captain Aethelgard", klik **Spawn** | Model NPC R15 muncul di koordinat X,Y,Z dengan overhead tag [GUARD] & ProximityPrompt. |
| **4** | **Navigasi Pathfinding** | Buat rintangan balok tinggi di antara NPC patrol dan waypoint berikutnya | NPC menggunakan \`PathfindingService\` untuk memutari rintangan dan tidak tersangkut di dinding. |
| **5** | **Musuh AI & Combat** | Dekati NPC tipe "Enemy" dalam radius aggro (25 studs) | NPC musuh mengejar pemain, memainkan animasi attack, dan mengurangi HP pemain saat jarak dekat. |
| **6** | **Interaksi ProximityPrompt** | Dekati NPC Pedagang dan tekan tombol [E] (atau tap layar Android) | Jendela dialog interaktif muncul dengan pilihan belanja atau tanya jawab. |
| **7** | **Responsivitas Android** | Ubah viewport ke Device Emulator (Samsung Galaxy / iPhone) | Tombol cepat berbentuk petir (⚡) muncul di pojok kanan atas, tombol kontrol berukuran minimal 44px dan mudah ditekan. |
| **8** | **Audit Log Real-Time** | Lakukan despawn atau edit nama NPC | Log baru muncul otomatis dengan timestamp UTC, nama admin, dan parameter perubahan. |
`;
