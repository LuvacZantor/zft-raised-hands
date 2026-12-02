import {
  MODULE_ID,
  MODULE_VERSION,
  ALERT_ENABLED_SETTING,
  ALERT_PATH_SETTING,
  ALERT_VOLUME_SETTING,
  DEFAULT_ALERT_SOUND
} from "./constants.mjs";
import {
  setUserRaisedAuthoritative,
  clearNextAuthoritative,
  clearAllAuthoritative
} from "./queue.mjs";

let socket = null;

export function initSocket() {
  if (socket) return true;
  const registered = globalThis.socketlib?.registerModule(MODULE_ID);
  if (!registered) return false;
  socket = registered;
  socket.register("setHandState", setHandStateHandler);
  socket.register("clearNext", clearNextHandler);
  socket.register("clearAll", clearAllHandler);
  socket.register("notifyRaised", notifyRaisedHandler);

  console.log(`[ZFT] 🔌 v${MODULE_VERSION} | SocketLib handlers registered`);
  return true;
}

// Use the same deterministic authority as the preserved Party HUD bridge.
// SocketLib executeAsGM runs locally for every GM caller, which can otherwise
// split read/modify/write chains across multiple connected GM clients.
function getQueueAuthority() {
  return Array.from(game.users)
    .filter(user => user?.isGM && user.active)
    .sort((a, b) => String(a.id).localeCompare(String(b.id)))[0] ?? null;
}

function isQueueAuthority() {
  return game.user?.isGM && getQueueAuthority()?.id === game.user.id;
}

function getRequester(context) {
  const userId = context?.socketdata?.userId;
  return typeof userId === "string" ? game.users.get(userId) : null;
}

function requireSocket() {
  if (socket) return true;
  ui.notifications?.warn("ZFT Raised Hands: SocketLib is not ready.");
  console.warn(`[ZFT] ⚠️ v${MODULE_VERSION} | SocketLib is not ready`);
  return false;
}

async function setHandStateHandler(userId, raised, raisedAt = null) {
  if (!isQueueAuthority() || typeof userId !== "string" || typeof raised !== "boolean") return false;
  const requester = getRequester(this);
  if (!requester || (!requester.isGM && requester.id !== userId)) return false;

  const result = await setUserRaisedAuthoritative(userId, raised, requester.isGM ? raisedAt : null);
  if (result.changed && result.raised) {
    await socket?.executeForAllGMs("notifyRaised", userId);
  }

  return result.changed;
}

async function clearNextHandler() {
  if (!isQueueAuthority() || !getRequester(this)?.isGM) return false;
  return clearNextAuthoritative();
}

async function clearAllHandler() {
  if (!isQueueAuthority() || !getRequester(this)?.isGM) return false;
  return clearAllAuthoritative();
}

function notifyRaisedHandler(userId) {
  if (!game.user.isGM || !getRequester(this)?.isGM) return;

  const user = game.users.get(userId);
  if (!user) return;

  ui.notifications?.info(
    game.i18n.format("ZFT_RAISED_HANDS.RaisedNotification", { name: user.name })
  );

  playRaiseAlert();
}

function playRaiseAlert() {
  if (!game.settings.get(MODULE_ID, ALERT_ENABLED_SETTING)) return;

  const configuredPath = String(game.settings.get(MODULE_ID, ALERT_PATH_SETTING) ?? "").trim();
  const src = configuredPath || DEFAULT_ALERT_SOUND;
  const volumeSetting = Number(game.settings.get(MODULE_ID, ALERT_VOLUME_SETTING));
  const volume = Math.max(0, Math.min(1, (Number.isFinite(volumeSetting) ? volumeSetting : 65) / 100));

  try {
    const playing = foundry.audio.AudioHelper.play({
      src,
      volume,
      autoplay: true,
      loop: false,
      channel: "interface"
    }, false);
    Promise.resolve(playing).catch(error => {
      console.error(`[ZFT] ❌ v${MODULE_VERSION} | Failed to play raised-hand alert sound`, error);
    });
  } catch (error) {
    console.error(`[ZFT] ❌ v${MODULE_VERSION} | Failed to play raised-hand alert sound`, error);
  }
}

async function executeOnAuthority(handler, ...args) {
  if (!requireSocket()) return false;
  const authority = getQueueAuthority();
  if (!authority) {
    ui.notifications?.warn(game.i18n.localize("ZFT_RAISED_HANDS.NoGM"));
    return false;
  }
  try {
    return await socket.executeAsUser(handler, authority.id, ...args);
  } catch (error) {
    console.error(`[ZFT] ❌ v${MODULE_VERSION} | Raised Hands request ${handler} failed`, error);
    ui.notifications?.warn(game.i18n.localize("ZFT_RAISED_HANDS.RequestFailed"));
    return false;
  }
}

export async function requestSetHandState(raised) {
  return executeOnAuthority("setHandState", game.user.id, Boolean(raised), null);
}

export async function requestSetUserHandState(userId, raised, raisedAt = null) {
  if (!game.user.isGM || !userId) return false;
  return executeOnAuthority("setHandState", userId, Boolean(raised), raisedAt);
}

export async function requestClearUser(userId) {
  if (!game.user.isGM) return false;
  return executeOnAuthority("setHandState", userId, false, null);
}

export async function requestClearNext() {
  if (!game.user.isGM) return false;
  return executeOnAuthority("clearNext");
}

export async function requestClearAll() {
  if (!game.user.isGM) return false;
  return executeOnAuthority("clearAll");
}
