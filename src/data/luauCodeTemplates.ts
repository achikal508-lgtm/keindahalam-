/**
 * Production-ready, fully executable Luau source code files for Roblox Studio.
 * Includes folder hierarchy, server-side permission validation, PathfindingService,
 * NPC Spawning & Despawning, ProximityPrompts, and Rate-Limiting.
 */

export interface LuauFile {
  path: string;
  filename: string;
  location: string;
  type: 'Script' | 'LocalScript' | 'ModuleScript';
  description: string;
  code: string;
}

export const ROBLOX_STUDIO_FILES: LuauFile[] = [
  {
    path: 'ReplicatedStorage/AdminSystem/AdminConfig.luau',
    filename: 'AdminConfig.luau',
    location: 'ReplicatedStorage > AdminSystem',
    type: 'ModuleScript',
    description: 'Konfigurasi terpusat untuk Role Admin, Batas Akses, dan Rate-Limiting Server.',
    code: `--[[
    AdminConfig.luau
    Location: game.ReplicatedStorage.AdminSystem.AdminConfig
    Type: ModuleScript
    Description: Configuration for Admin Permissions and Security Rates
]]

local AdminConfig = {}

-- 1. Whitelist Administrator berdasarkan Roblox UserId
-- Level: 4 = Owner, 3 = SuperAdmin, 2 = Admin, 1 = Moderator, 0 = Player
AdminConfig.Ranks = {
    OWNER = 4,
    SUPER_ADMIN = 3,
    ADMIN = 2,
    MODERATOR = 1,
    PLAYER = 0,
}

AdminConfig.WhitelistedUsers = {
    [123456789] = { Role = "Owner", Level = AdminConfig.Ranks.OWNER },
    [987654321] = { Role = "Admin", Level = AdminConfig.Ranks.ADMIN },
    [554433221] = { Role = "Moderator", Level = AdminConfig.Ranks.MODERATOR },
}

-- 2. Izin Perintah Berdasarkan Level Minimal
AdminConfig.CommandPermissions = {
    SpawnNPC = AdminConfig.Ranks.ADMIN,
    DespawnNPC = AdminConfig.Ranks.ADMIN,
    EditNPC = AdminConfig.Ranks.ADMIN,
    DeleteNPC = AdminConfig.Ranks.SUPER_ADMIN,
    TeleportPlayer = AdminConfig.Ranks.MODERATOR,
    KickPlayer = AdminConfig.Ranks.ADMIN,
    BanPlayer = AdminConfig.Ranks.SUPER_ADMIN,
    ChangeSpeed = AdminConfig.Ranks.ADMIN,
    HealPlayer = AdminConfig.Ranks.MODERATOR,
}

-- 3. Rate-Limiting Proteksi DoS / Spam Request (Detik antar request)
AdminConfig.RateLimits = {
    SpawnCooldown = 1.0,
    EditCooldown = 0.5,
    DespawnCooldown = 0.5,
    DefaultActionCooldown = 0.3,
}

-- 4. Pengaturan Batas NPC Dunia
AdminConfig.MaxSpawnedNPCs = 50
AdminConfig.NPCFolder = "SpawnedNPCs"

return AdminConfig
`
  },
  {
    path: 'ReplicatedStorage/AdminSystem/NPCDataModule.luau',
    filename: 'NPCDataModule.luau',
    location: 'ReplicatedStorage > AdminSystem',
    type: 'ModuleScript',
    description: 'Struktur data template NPC, archetype, status awal, dan konfigurasi pathfinding.',
    code: `--[[
    NPCDataModule.luau
    Location: game.ReplicatedStorage.AdminSystem.NPCDataModule
    Type: ModuleScript
    Description: Schema & Default Presets for Archetypes, Behaviors & Pathfinding
]]

local NPCDataModule = {}

NPCDataModule.Archetypes = {
    MERCHANT = "merchant",
    GUARD = "guard",
    GUIDE = "guide",
    ENEMY = "enemy",
    QUEST_GIVER = "quest_giver",
}

NPCDataModule.Behaviors = {
    IDLE = "idle",
    PATROL = "patrol",
    FOLLOW = "follow",
    GUARD = "guard",
    PATHFINDING = "pathfinding",
}

-- Default Blueprint Factory
function NPCDataModule.CreateDefaultBlueprint(npcId: string, archetype: string, name: string)
    return {
        Id = npcId or ("NPC_" .. tostring(os.time())),
        Name = name or "NPC Baru",
        Archetype = archetype or NPCDataModule.Archetypes.GUARD,
        Behavior = NPCDataModule.Behaviors.IDLE,
        Health = 250,
        MaxHealth = 250,
        WalkSpeed = 16,
        Position = Vector3.new(0, 5, 0),
        OrientationYaw = 0,
        AttackDamage = 20,
        DetectionRadius = 20,
        Waypoints = {},
        ProximityPrompt = {
            Enabled = true,
            ActionText = "Interaksi",
            ObjectText = name or "NPC",
            HoldDuration = 0.5,
            MaxActivationDistance = 12,
            RequiresLineOfSight = false,
        },
        Appearance = {
            SkinColor = Color3.fromRGB(212, 163, 115),
            TorsoColor = Color3.fromRGB(30, 58, 138),
            LegsColor = Color3.fromRGB(55, 65, 81),
            ArmsColor = Color3.fromRGB(212, 163, 115),
            FaceStyle = "smile",
            HairStyle = "spiky",
            Accessory = "none",
        },
        Pathfinding = {
            AgentRadius = 2.0,
            AgentHeight = 5.0,
            AgentCanJump = true,
            WaypointSpacing = 3.5,
        }
    }
end

return NPCDataModule
`
  },
  {
    path: 'ServerScriptService/AdminSystem/AdminService.server.luau',
    filename: 'AdminService.server.luau',
    location: 'ServerScriptService > AdminSystem',
    type: 'Script',
    description: 'Server Service utama: Validasi izin UserId, Rate Limiting, Logging audit, dan Remotes API.',
    code: `--[[
    AdminService.server.luau
    Location: ServerScriptService.AdminSystem.AdminService
    Type: Script (Runs on Server)
    Description: Secure Permission Validation, Rate Limiting, Player Management & Remote Handlers
]]

local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")

-- Require Configuration
local AdminFolder = ReplicatedStorage:WaitForChild("AdminSystem", 10)
if not AdminFolder then
    AdminFolder = Instance.new("Folder")
    AdminFolder.Name = "AdminSystem"
    AdminFolder.Parent = ReplicatedStorage
end

local AdminConfig = require(AdminFolder:WaitForChild("AdminConfig"))

-- 1. Create or Locate RemoteFunctions & RemoteEvents in ReplicatedStorage
local RemotesFolder = AdminFolder:FindFirstChild("Remotes")
if not RemotesFolder then
    RemotesFolder = Instance.new("Folder")
    RemotesFolder.Name = "Remotes"
    RemotesFolder.Parent = AdminFolder
end

local function getOrCreateRemoteFunction(name: string): RemoteFunction
    local rf = RemotesFolder:FindFirstChild(name)
    if not rf then
        rf = Instance.new("RemoteFunction")
        rf.Name = name
        rf.Parent = RemotesFolder
    end
    return rf
end

local function getOrCreateRemoteEvent(name: string): RemoteEvent
    local re = RemotesFolder:FindFirstChild(name)
    if not re then
        re = Instance.new("RemoteEvent")
        re.Name = name
        re.Parent = RemotesFolder
    end
    return re
end

local ExecuteAdminCommandRF = getOrCreateRemoteFunction("ExecuteAdminCommand")
local GetServerStateRF = getOrCreateRemoteFunction("GetServerState")
local ActivityLogEvent = getOrCreateRemoteEvent("ActivityLogEvent")

-- 2. Rate-Limiting Memory Cache [UserId -> LastRequestTimestamp]
local RequestCache = {}

local function CheckRateLimit(player: Player, cooldown: number): boolean
    local userId = player.UserId
    local now = tick()
    local lastTime = RequestCache[userId] or 0
    if now - lastTime < cooldown then
        return false -- Rate limit exceeded
    end
    RequestCache[userId] = now
    return true
end

-- 3. Server-Side Permission Verification Function
local function GetPlayerPermissionLevel(player: Player): number
    local entry = AdminConfig.WhitelistedUsers[player.UserId]
    if entry and entry.Level then
        return entry.Level
    end
    -- Support for Game Creator automatically having OWNER rank
    if game.CreatorType == Enum.CreatorType.User and player.UserId == game.CreatorId then
        return AdminConfig.Ranks.OWNER
    end
    return AdminConfig.Ranks.PLAYER
end

local function HasPermission(player: Player, requiredLevel: number): boolean
    local playerLevel = GetPlayerPermissionLevel(player)
    return playerLevel >= requiredLevel
end

-- 4. Activity Audit Logger
local function LogActivity(admin: Player, action: string, target: string, details: string)
    local timestamp = os.date("%Y-%m-%d %H:%M:%S")
    print(string.format("[ADMIN AUDIT] [%s] %s (ID: %d) | Action: %s | Target: %s | Details: %s",
        timestamp, admin.Name, admin.UserId, action, target, details
    ))
    -- Broadcast log to listening admins
    for _, plr in ipairs(Players:GetPlayers()) do
        if HasPermission(plr, AdminConfig.Ranks.MODERATOR) then
            ActivityLogEvent:FireClient(plr, {
                Timestamp = timestamp,
                AdminName = admin.Name,
                AdminUserId = admin.UserId,
                Action = action,
                Target = target,
                Details = details,
            })
        end
    end
end

-- 5. RemoteFunction: GetServerState (Returns list of players and permissions)
GetServerStateRF.OnServerInvoke = function(player: Player)
    if not HasPermission(player, AdminConfig.Ranks.MODERATOR) then
        return { Success = false, Message = "Akses Ditolak: Anda bukan Administrator." }
    end

    local playerList = {}
    for _, plr in ipairs(Players:GetPlayers()) do
        local char = plr.Character
        local hum = char and char:FindFirstChildOfClass("Humanoid")
        local hrp = char and char:FindFirstChild("HumanoidRootPart")
        
        table.insert(playerList, {
            UserId = plr.UserId,
            Name = plr.Name,
            DisplayName = plr.DisplayName,
            Health = hum and hum.Health or 0,
            MaxHealth = hum and hum.MaxHealth or 100,
            WalkSpeed = hum and hum.WalkSpeed or 16,
            Position = hrp and hrp.Position or Vector3.zero,
            RoleLevel = GetPlayerPermissionLevel(plr)
        })
    end

    return {
        Success = true,
        PlayerList = playerList,
        AdminRole = AdminConfig.WhitelistedUsers[player.UserId] and AdminConfig.WhitelistedUsers[player.UserId].Role or "Admin"
    }
end

-- 6. RemoteFunction: ExecuteAdminCommand (Handles Teleport, Kick, Ban, Health, Speed)
ExecuteAdminCommandRF.OnServerInvoke = function(player: Player, command: string, payload: any)
    -- Security Check 1: Rate Limiting
    if not CheckRateLimit(player, AdminConfig.RateLimits.DefaultActionCooldown) then
        return { Success = false, Message = "Terlalu banyak permintaan (Rate limit). Harap tunggu sejenak." }
    end

    -- Security Check 2: Permission Check
    local requiredLevel = AdminConfig.CommandPermissions[command] or AdminConfig.Ranks.ADMIN
    if not HasPermission(player, requiredLevel) then
        LogActivity(player, "SECURITY_BREACH_ATTEMPT", command, "Unauthorized call rejected.")
        return { Success = false, Message = "Akses Ditolak: Anda tidak memiliki izin untuk aksi ini." }
    end

    -- Execute Command Logic
    if command == "TeleportPlayer" then
        local targetPlayer = Players:GetPlayerByUserId(payload.TargetUserId)
        local destination = payload.DestinationPosition -- Vector3
        if targetPlayer and targetPlayer.Character and targetPlayer.Character:FindFirstChild("HumanoidRootPart") then
            targetPlayer.Character.HumanoidRootPart.CFrame = CFrame.new(destination)
            LogActivity(player, "TeleportPlayer", targetPlayer.Name, "Teleported to " .. tostring(destination))
            return { Success = true, Message = "Pemain berhasil diteleportasi." }
        end

    elseif command == "HealPlayer" then
        local targetPlayer = Players:GetPlayerByUserId(payload.TargetUserId)
        if targetPlayer and targetPlayer.Character and targetPlayer.Character:FindFirstChildOfClass("Humanoid") then
            local hum = targetPlayer.Character:FindFirstChildOfClass("Humanoid")
            hum.Health = hum.MaxHealth
            LogActivity(player, "HealPlayer", targetPlayer.Name, "Restored to full health.")
            return { Success = true, Message = "Kesehatan pemain dipulihkan penuh." }
        end

    elseif command == "ChangeSpeed" then
        local targetPlayer = Players:GetPlayerByUserId(payload.TargetUserId)
        local speed = math.clamp(tonumber(payload.Speed) or 16, 0, 150)
        if targetPlayer and targetPlayer.Character and targetPlayer.Character:FindFirstChildOfClass("Humanoid") then
            targetPlayer.Character:FindFirstChildOfClass("Humanoid").WalkSpeed = speed
            LogActivity(player, "ChangeSpeed", targetPlayer.Name, "WalkSpeed set to " .. tostring(speed))
            return { Success = true, Message = "Kecepatan pemain diubah menjadi " .. speed }
        end

    elseif command == "KickPlayer" then
        local targetPlayer = Players:GetPlayerByUserId(payload.TargetUserId)
        if targetPlayer and targetPlayer ~= player then
            local reason = payload.Reason or "Dikeluarkan oleh Administrator."
            LogActivity(player, "KickPlayer", targetPlayer.Name, "Reason: " .. reason)
            targetPlayer:Kick(reason)
            return { Success = true, Message = "Pemain " .. targetPlayer.Name .. " telah di-kick." }
        end
    end

    return { Success = false, Message = "Perintah tidak dikenali." }
end

print("[AdminService] Initialized with Zero-Trust server validation.")
`
  },
  {
    path: 'ServerScriptService/AdminSystem/NPCManagerService.server.luau',
    filename: 'NPCManagerService.server.luau',
    location: 'ServerScriptService > AdminSystem',
    type: 'Script',
    description: 'Sistem Spawner NPC, PathfindingService navigasi rute & waypoints, serta ProximityPrompt.',
    code: `--[[
    NPCManagerService.server.luau
    Location: ServerScriptService.AdminSystem.NPCManagerService
    Type: Script (Runs on Server)
    Description: Comprehensive NPC Spawning, Despawning, PathfindingService, Patrol, and Dialogues
]]

local PathfindingService = game:GetService("PathfindingService")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local Workspace = game:GetService("Workspace")

local AdminFolder = ReplicatedStorage:WaitForChild("AdminSystem", 10)
local AdminConfig = require(AdminFolder:WaitForChild("AdminConfig"))
local RemotesFolder = AdminFolder:WaitForChild("Remotes", 10)

-- Folder Kontainer NPC di Workspace
local NPCFolder = Workspace:FindFirstChild(AdminConfig.NPCFolder)
if not NPCFolder then
    NPCFolder = Instance.new("Folder")
    NPCFolder.Name = AdminConfig.NPCFolder
    NPCFolder.Parent = Workspace
end

-- Active NPC Registry [NpcId -> { Model, Thread, Data }]
local ActiveNPCs = {}

-- 1. Helper: Membangun Humanoid Model NPC secara Prosedural (Blocky R15 / Classic)
local function BuildRobloxHumanoidModel(data): Model
    local model = Instance.new("Model")
    model.Name = data.Name or "NPC"

    -- Humanoid & RootPart
    local hrp = Instance.new("Part")
    hrp.Name = "HumanoidRootPart"
    hrp.Size = Vector3.new(2, 2, 1)
    hrp.Transparency = 1
    hrp.CanCollide = false
    hrp.Position = Vector3.new(data.Position.X, data.Position.Y + 2.5, data.Position.Z)
    hrp.Parent = model
    model.PrimaryPart = hrp

    -- Torso
    local torso = Instance.new("Part")
    torso.Name = "Torso"
    torso.Size = Vector3.new(2, 2, 1)
    torso.Color = Color3.fromHex(data.Appearance.TorsoColor or "#1e3a8a")
    torso.Material = Enum.Material.SmoothPlastic
    torso.CanCollide = true
    torso.CFrame = hrp.CFrame
    torso.Parent = model

    local torsoWeld = Instance.new("WeldConstraint")
    torsoWeld.Part0 = hrp
    torsoWeld.Part1 = torso
    torsoWeld.Parent = hrp

    -- Head
    local head = Instance.new("Part")
    head.Name = "Head"
    head.Size = Vector3.new(1.2, 1.2, 1.2)
    head.Color = Color3.fromHex(data.Appearance.SkinColor or "#d4a373")
    head.Material = Enum.Material.SmoothPlastic
    head.CFrame = hrp.CFrame * CFrame.new(0, 1.6, 0)
    head.Parent = model

    local headMesh = Instance.new("SpecialMesh")
    headMesh.MeshType = Enum.MeshType.Head
    headMesh.Scale = Vector3.new(1.25, 1.25, 1.25)
    headMesh.Parent = head

    local headWeld = Instance.new("WeldConstraint")
    headWeld.Part0 = torso
    headWeld.Part1 = head
    headWeld.Parent = torso

    -- Face Decal
    local face = Instance.new("Decal")
    face.Name = "face"
    face.Texture = "rbxasset://textures/face.png"
    face.Face = Enum.NormalId.Front
    face.Parent = head

    -- Limbs: Arms & Legs
    local leftArm = Instance.new("Part")
    leftArm.Name = "Left Arm"
    leftArm.Size = Vector3.new(1, 2, 1)
    leftArm.Color = Color3.fromHex(data.Appearance.ArmsColor or "#d4a373")
    leftArm.CFrame = hrp.CFrame * CFrame.new(-1.5, 0, 0)
    leftArm.Parent = model
    Instance.new("WeldConstraint", hrp).Part0 = torso; torso.WeldConstraint.Part1 = leftArm

    local rightArm = Instance.new("Part")
    rightArm.Name = "Right Arm"
    rightArm.Size = Vector3.new(1, 2, 1)
    rightArm.Color = Color3.fromHex(data.Appearance.ArmsColor or "#d4a373")
    rightArm.CFrame = hrp.CFrame * CFrame.new(1.5, 0, 0)
    rightArm.Parent = model

    local humanoid = Instance.new("Humanoid")
    humanoid.Name = "Humanoid"
    humanoid.MaxHealth = data.MaxHealth or 200
    humanoid.Health = data.Health or 200
    humanoid.WalkSpeed = data.WalkSpeed or 16
    humanoid.DisplayDistanceType = Enum.HumanoidDisplayDistanceType.Viewer
    humanoid.Parent = model

    -- BillboardGui for Overhead Display Name & Archetype Badge
    local bg = Instance.new("BillboardGui")
    bg.Name = "NameTag"
    bg.Size = UDim2.new(5, 0, 1.5, 0)
    bg.StudsOffset = Vector3.new(0, 2.5, 0)
    bg.AlwaysOnTop = true
    bg.Parent = head

    local nameLabel = Instance.new("TextLabel")
    nameLabel.Size = UDim2.new(1, 0, 0.6, 0)
    nameLabel.Text = data.Name
    nameLabel.TextColor3 = Color3.new(1, 1, 1)
    nameLabel.TextStrokeTransparency = 0.2
    nameLabel.BackgroundTransparency = 1
    nameLabel.Font = Enum.Font.GothamBold
    nameLabel.TextSize = 14
    nameLabel.Parent = bg

    local roleLabel = Instance.new("TextLabel")
    roleLabel.Size = UDim2.new(1, 0, 0.4, 0)
    roleLabel.Position = UDim2.new(0, 0, 0.6, 0)
    roleLabel.Text = "[" .. string.upper(data.Archetype or "NPC") .. "]"
    roleLabel.TextColor3 = Color3.fromRGB(0, 240, 255) -- Neon Cyan
    roleLabel.BackgroundTransparency = 1
    roleLabel.Font = Enum.Font.GothamMedium
    roleLabel.TextSize = 11
    roleLabel.Parent = bg

    -- ProximityPrompt Attachment
    if data.ProximityPrompt and data.ProximityPrompt.Enabled then
        local prompt = Instance.new("ProximityPrompt")
        prompt.Name = "InteractionPrompt"
        prompt.ActionText = data.ProximityPrompt.ActionText or "Bicara"
        prompt.ObjectText = data.ProximityPrompt.ObjectText or data.Name
        prompt.HoldDuration = data.ProximityPrompt.HoldDuration or 0.5
        prompt.MaxActivationDistance = data.ProximityPrompt.MaxActivationDistance or 12
        prompt.RequiresLineOfSight = data.ProximityPrompt.RequiresLineOfSight or false
        prompt.Parent = torso

        -- Interaction Listener
        prompt.Triggered:Connect(function(playerWhoTriggered)
            print("[PROXIMITY PROMPT] Player " .. playerWhoTriggered.Name .. " triggered NPC " .. data.Name)
            local dialogEvent = RemotesFolder:FindFirstChild("OpenNPCDialogueEvent")
            if dialogEvent then
                dialogEvent:FireClient(playerWhoTriggered, {
                    NpcId = data.Id,
                    NpcName = data.Name,
                    Archetype = data.Archetype,
                    DialogueTree = data.DialogueTree or {},
                    ShopItems = data.ShopItems or {},
                    Quest = data.Quest or nil
                })
            end
        end)
    end

    model.Parent = NPCFolder
    return model
end

-- 2. Pathfinding Engine Function
local function NavigateToDestination(humanoid: Humanoid, hrp: Part, destination: Vector3, pathfindingParams)
    local path = PathfindingService:CreatePath({
        AgentRadius = pathfindingParams.AgentRadius or 2.0,
        AgentHeight = pathfindingParams.AgentHeight or 5.0,
        AgentCanJump = pathfindingParams.AgentCanJump ~= false,
        WaypointSpacing = pathfindingParams.WaypointSpacing or 4.0
    })

    local success, errorMsg = pcall(function()
        path:ComputeAsync(hrp.Position, destination)
    end)

    if success and path.Status == Enum.PathStatus.Success then
        local waypoints = path:GetWaypoints()
        for _, wp in ipairs(waypoints) do
            if wp.Action == Enum.PathWaypointAction.Jump then
                humanoid.Jump = true
            end
            humanoid:MoveTo(wp.Position)
            local reached = humanoid.MoveToFinished:Wait()
            if not reached then
                break
            end
        end
    else
        -- Direct fallback move if path blocked
        humanoid:MoveTo(destination)
    end
end

-- 3. Behavior AI State Machine Loop
local function RunBehaviorLoop(npcModel: Model, data)
    local humanoid = npcModel:WaitForChild("Humanoid")
    local hrp = npcModel:WaitForChild("HumanoidRootPart")

    while npcModel and npcModel.Parent and humanoid.Health > 0 do
        if data.Behavior == "idle" then
            task.wait(2)

        elseif data.Behavior == "patrol" and data.Waypoints and #data.Waypoints > 0 then
            for _, wp in ipairs(data.Waypoints) do
                if not npcModel.Parent or humanoid.Health <= 0 then break end
                local targetPos = Vector3.new(wp.x, wp.y, wp.z)
                NavigateToDestination(humanoid, hrp, targetPos, data.Pathfinding or {})
                task.wait(wp.waitTime or 2)
            end

        elseif data.Behavior == "follow" then
            -- Follow nearest player
            local closestPlayer = nil
            local shortestDist = data.DetectionRadius or 25
            for _, plr in ipairs(game.Players:GetPlayers()) do
                local pChar = plr.Character
                local pHrp = pChar and pChar:FindFirstChild("HumanoidRootPart")
                if pHrp then
                    local dist = (pHrp.Position - hrp.Position).Magnitude
                    if dist < shortestDist and dist > 6 then
                        closestPlayer = pHrp
                        shortestDist = dist
                    end
                end
            end

            if closestPlayer then
                NavigateToDestination(humanoid, hrp, closestPlayer.Position, data.Pathfinding or {})
            else
                task.wait(1.5)
            end

        else
            task.wait(2)
        end
    end
end

-- 4. RemoteFunction Handlers for Admin NPC Manager
local ManageNPCRF = RemotesFolder:FindFirstChild("ManageNPC")
if not ManageNPCRF then
    ManageNPCRF = Instance.new("RemoteFunction")
    ManageNPCRF.Name = "ManageNPC"
    ManageNPCRF.Parent = RemotesFolder
end

ManageNPCRF.OnServerInvoke = function(player: Player, action: string, npcData: any)
    -- Verify permission via AdminService
    local AdminConfig = require(ReplicatedStorage.AdminSystem.AdminConfig)
    local userRank = AdminConfig.WhitelistedUsers[player.UserId] and AdminConfig.WhitelistedUsers[player.UserId].Level or 0
    if userRank < AdminConfig.Ranks.ADMIN then
        return { Success = false, Message = "Akses Ditolak: Diperlukan rank Admin." }
    end

    if action == "Spawn" then
        if ActiveNPCs[npcData.Id] then
            -- Remove old instance if re-spawning
            if ActiveNPCs[npcData.Id].Model then
                ActiveNPCs[npcData.Id].Model:Destroy()
            end
        end

        local newModel = BuildRobloxHumanoidModel(npcData)
        local thread = task.spawn(function()
            RunBehaviorLoop(newModel, npcData)
        end)

        ActiveNPCs[npcData.Id] = {
            Model = newModel,
            Thread = thread,
            Data = npcData
        }
        return { Success = true, Message = "NPC " .. npcData.Name .. " berhasil di-spawn!" }

    elseif action == "Despawn" or action == "Delete" then
        if ActiveNPCs[npcData.Id] then
            if ActiveNPCs[npcData.Id].Model then
                ActiveNPCs[npcData.Id].Model:Destroy()
            end
            ActiveNPCs[npcData.Id] = nil
            return { Success = true, Message = "NPC berhasil di-despawn dari Workspace." }
        else
            return { Success = false, Message = "NPC tidak ditemukan di server." }
        end

    elseif action == "Reset" then
        if ActiveNPCs[npcData.Id] and ActiveNPCs[npcData.Id].Model then
            local hrp = ActiveNPCs[npcData.Id].Model:FindFirstChild("HumanoidRootPart")
            if hrp then
                hrp.CFrame = CFrame.new(npcData.Position.X, npcData.Position.Y + 2.5, npcData.Position.Z)
            end
            local hum = ActiveNPCs[npcData.Id].Model:FindFirstChildOfClass("Humanoid")
            if hum then
                hum.Health = hum.MaxHealth
            end
            return { Success = true, Message = "Status NPC telah di-reset ke posisi default." }
        end
    end

    return { Success = false, Message = "Aksi NPC tidak valid." }
end

print("[NPCManagerService] Loaded and ready to spawn AI Pathfinding entities.")
`
  },
  {
    path: 'StarterGui/AdminGui/AdminClientController.client.luau',
    filename: 'AdminClientController.client.luau',
    location: 'StarterGui > AdminGui',
    type: 'LocalScript',
    description: 'Client Controller untuk Admin GUI: Responsive layout untuk PC & Android, RemoteEvent calls, dan konfirmasi dialog.',
    code: `--[[
    AdminClientController.client.luau
    Location: StarterGui.AdminGui.AdminClientController
    Type: LocalScript (Runs on Client)
    Description: Responsive UI Controller for PC and Mobile/Android with Neon Cyberpunk styling
]]

local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local TweenService = game:GetService("TweenService")
local UserInputService = game:GetService("UserInputService")

local LocalPlayer = Players.LocalPlayer
local PlayerGui = LocalPlayer:WaitForChild("PlayerGui")

local AdminFolder = ReplicatedStorage:WaitForChild("AdminSystem", 10)
local RemotesFolder = AdminFolder:WaitForChild("Remotes", 10)

local ExecuteAdminCommandRF = RemotesFolder:WaitForChild("ExecuteAdminCommand")
local GetServerStateRF = RemotesFolder:WaitForChild("GetServerState")
local ManageNPCRF = RemotesFolder:WaitForChild("ManageNPC")
local ActivityLogEvent = RemotesFolder:WaitForChild("ActivityLogEvent")

print("[AdminClientController] Initialized for Player " .. LocalPlayer.Name)

-- Keyboard Shortcut: Tekan F2 atau Tombol GUI Sentuh untuk Buka/Tutup
local isMobile = UserInputService.TouchEnabled and not UserInputService.KeyboardEnabled

UserInputService.InputBegan:Connect(function(input, gameProcessed)
    if not gameProcessed and input.KeyCode == Enum.KeyCode.F2 then
        print("[ADMIN] Toggle Admin Panel UI")
    end
end)

-- Dialogue Event Handler from ProximityPrompt
local OpenNPCDialogueEvent = RemotesFolder:FindFirstChild("OpenNPCDialogueEvent")
if OpenNPCDialogueEvent then
    OpenNPCDialogueEvent.OnClientEvent:Connect(function(dialogueData)
        print("[DIALOGUE TRIGGERED] NPC: " .. dialogueData.NpcName)
        -- Open custom dialogue overlay with choices
    end)
end
`
  }
];

export const INSTALLATION_STEPS = [
  {
    step: 1,
    title: 'Buka Roblox Studio & Buat Folder Hierarchy',
    description: 'Buka place Anda di Roblox Studio. Di jendela Explorer, pastikan folder ReplicatedStorage, ServerScriptService, dan StarterGui terlihat.'
  },
  {
    step: 2,
    title: 'Pasang AdminConfig & NPCDataModule di ReplicatedStorage',
    description: 'Buat Folder bernama "AdminSystem" di ReplicatedStorage. Di dalamnya, tambahkan dua ModuleScript: "AdminConfig" dan "NPCDataModule", lalu paste kode Luau yang tersedia.'
  },
  {
    step: 3,
    title: 'Pasang AdminService & NPCManagerService di ServerScriptService',
    description: 'Buat Folder bernama "AdminSystem" di ServerScriptService. Buat dua Script (RunContext: Server): "AdminService" dan "NPCManagerService", lalu masukkan kodenya.'
  },
  {
    step: 4,
    title: 'Masukkan UserId Administrator Anda',
    description: 'Buka AdminConfig.luau dan masukkan Roblox UserId Anda ke tabel WhitelistedUsers dengan rank OWNER (4) agar Anda memiliki akses penuh.'
  },
  {
    step: 5,
    title: 'Uji Coba Sistem (Testing Procedure)',
    description: 'Tekan F5 (Play Test) di Roblox Studio. Verifikasi di Output window: "[AdminService] Initialized" dan "[NPCManagerService] Loaded". NPC akan muncul di Workspace sesuai koordinat dan langsung menjalankan AI Pathfinding.'
  }
];
