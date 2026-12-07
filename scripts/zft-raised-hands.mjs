import {
  MODULE_ID,
  MODULE_VERSION,
  QUEUE_SETTING,
  ALERT_ENABLED_SETTING,
  ALERT_PATH_SETTING,
  ALERT_VOLUME_SETTING,
  DEFAULT_ALERT_SOUND
} from "./constants.mjs";
import { isUserRaised } from "./queue.mjs";
import { initSocket, requestSetHandState } from "./socket.mjs";
import {
  registerDisplayLocation,
  registerChatPlacement,
  registerSidebarTab,
  registerTokenControls,
  refreshLocalUi,
  syncPlayerListIndicators,
  initializeSidebarUi,
  updateSidebarBadge
} from "./ui.mjs";
import {
  initializePartyHudIntegration,
  syncPartyHudFromQueue
} from "./party-hud.mjs";

console.log(`[ZFT] 🚀 v${MODULE_VERSION} | Initializing ZFT Raised Hands`);

Hooks.once("init", () => {
  game.settings.register(MODULE_ID, QUEUE_SETTING, {
    scope: "world",
    config: false,
    type: Object,
    default: { entries: [] },
    restricted: true,
    onChange: () => {
      refreshLocalUi();
      void syncPartyHudFromQueue();
    }
  });

  game.settings.register(MODULE_ID, ALERT_ENABLED_SETTING, {
    name: "ZFT_RAISED_HANDS.Settings.AlertEnabled.Name",
    hint: "ZFT_RAISED_HANDS.Settings.AlertEnabled.Hint",
    scope: "world",
    config: true,
    type: Boolean,
    default: true,
    restricted: true
  });

  game.settings.register(MODULE_ID, ALERT_PATH_SETTING, {
    name: "ZFT_RAISED_HANDS.Settings.AlertPath.Name",
    hint: "ZFT_RAISED_HANDS.Settings.AlertPath.Hint",
    scope: "world",
    config: true,
    type: new foundry.data.fields.FilePathField({ categories: ["AUDIO"], blank: true, nullable: false }),
    default: DEFAULT_ALERT_SOUND,
    restricted: true
  });

  game.settings.register(MODULE_ID, ALERT_VOLUME_SETTING, {
    name: "ZFT_RAISED_HANDS.Settings.AlertVolume.Name",
    hint: "ZFT_RAISED_HANDS.Settings.AlertVolume.Hint",
    scope: "world",
    config: true,
    type: Number,
    default: 65,
    range: {
      min: 0,
      max: 100,
      step: 5
    },
    restricted: true
  });

  game.keybindings.register(MODULE_ID, "toggle-hand", {
    name: "ZFT_RAISED_HANDS.Keybinding",
    hint: "ZFT_RAISED_HANDS.KeybindingHint",
    editable: [{ key: "KeyH", modifiers: [] }],
    onDown: () => {
      void requestSetHandState(!isUserRaised(game.user.id)).finally(refreshLocalUi);
      return true;
    },
    reservedModifiers: []
  });

  registerDisplayLocation();
  registerSidebarTab();
  registerChatPlacement();
  console.log(`[ZFT] ⚙️ v${MODULE_VERSION} | Settings, keybinding, and sidebar tab registered`);
});

Hooks.once("setup", registerSidebarTab);
Hooks.once("socketlib.ready", initSocket);

Hooks.once("ready", async () => {
  initSocket();
  initializeSidebarUi();
  await initializePartyHudIntegration();
  refreshLocalUi();
  console.log(`[ZFT] ✅ v${MODULE_VERSION} | ZFT Raised Hands ready`);
});

// Retain the shared tool ID, permissions, order, and original toggle adapter.
Hooks.on("zft-tools.collectTools", tools => {
  if (!game.user) return;
  const proxy = { tokens: { tools: {} } };
  registerTokenControls(proxy);
  const raisedHand = proxy.tokens.tools["zft-raised-hand"];
  if (!raisedHand) return;
  tools[raisedHand.name] = {
    ...raisedHand,
    gmOnly: false,
    icon: "fas fa-hand-paper",
    order: 30
  };
});
Hooks.on("renderPlayers", syncPlayerListIndicators);
Hooks.on("renderSidebar", updateSidebarBadge);
Hooks.on("userConnected", refreshLocalUi);
Hooks.on("updateUser", refreshLocalUi);
