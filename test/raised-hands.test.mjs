import test, { beforeEach } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const ID = "zft-raised-hands";
const gm = { id: "gm-a", name: "GM A", isGM: true, active: true };
const gm2 = { id: "gm-b", name: "GM B", isGM: true, active: true };
const player = { id: "player-a", name: "Player A", isGM: false, active: true };
const player2 = { id: "player-b", name: "Player B", isGM: false, active: false };
class Users extends Map {
  *[Symbol.iterator]() { yield* this.values(); }
}
let state, handlers, registrations, writes, warnings, notifications, routes, renders;
let settingConfigs, keybinding, hooks;
const noDom = { querySelector: () => null, getElementById: () => null };
class SidebarBase {
  async _prepareContext() { return {}; }
  async _onRender() {}
  _onClose() {}
}
const Sidebar = { TABS: { chat: { icon: "chat" }, actors: { icon: "actor" } } };
globalThis.foundry = {
  data: { fields: { FilePathField: class { constructor(options) { this.options = options; } } } },
  applications: { api: { HandlebarsApplicationMixin: base => class extends base {} }, sidebar: { AbstractSidebarTab: SidebarBase, Sidebar } },
  audio: { AudioHelper: { play: () => Promise.resolve() } },
  utils: { flattenObject: object => object }
};
globalThis.CONFIG = { ui: {} };
globalThis.window = globalThis;
globalThis.document = noDom;

function reset() {
  state = { entries: [] };
  handlers ??= new Map();
  registrations ??= 0;
  writes = 0; warnings = []; notifications = []; routes = []; renders = [];
  settingConfigs = new Map();
  hooks = new Map();
  for (const u of [gm, gm2, player, player2]) delete u.character;
  gm.active = gm2.active = player.active = true; player2.active = false;
  const users = new Users([gm2, player2, player, gm].map(u => [u.id, u]));
  globalThis.game = {
    ready: true, user: gm, users, modules: new Map(),
    i18n: { localize: s => s, format: (s, v) => `${s}:${v.name ?? v.count}` },
    settings: {
      get: (_id, key) => key === "queue" ? structuredClone(state) : key === "alertSoundEnabled" ? false : null,
      set: async (_id, _key, value) => { await Promise.resolve(); state = structuredClone(value); writes++; },
      register: (_id, key, config) => settingConfigs.set(key, config)
    },
    keybindings: { register: (_id, _key, config) => { keybinding = config; } }
  };
  globalThis.ui = {
    notifications: { warn: s => warnings.push(s), info: s => notifications.push(s) },
    controls: { render: options => { renders.push(options); return Promise.resolve(); } }
  };
  globalThis.document = noDom;
  globalThis.Hooks = {
    on: (name, fn) => { const list = hooks.get(name) ?? []; list.push(fn); hooks.set(name, list); },
    once: (name, fn) => { const list = hooks.get(name) ?? []; list.push(fn); hooks.set(name, list); }
  };
  globalThis.socketlib = {
    registerModule: () => {
      registrations++;
      return {
        register: (name, fn) => handlers.set(name, fn),
        executeAsUser: async (name, recipient, ...args) => { routes.push({ name, recipient, args }); return true; },
        executeForAllGMs: async () => {}
      };
    }
  };
}
reset();
const queue = await import("../scripts/queue.mjs");
const sockets = await import("../scripts/socket.mjs");
const view = await import("../scripts/ui.mjs");
const party = await import("../scripts/party-hud.mjs");
beforeEach(reset);
function invoke(name, requesterId, ...args) {
  sockets.initSocket();
  return handlers.get(name).call({ socketdata: { userId: requesterId } }, ...args);
}

test("legacy queue timestamps, order and offline entries remain readable without writes", () => {
  state.entries = [{ userId: player.id, raisedAt: "20" }, { userId: player2.id, raisedAt: 10 }, { userId: "bad", raisedAt: "invalid" }];
  assert.deepEqual(queue.getQueueEntries(), [{ userId: player2.id, raisedAt: 10 }, { userId: player.id, raisedAt: 20 }]);
  assert.equal(writes, 0);
});
test("concurrent raises serialize without lost users and duplicate raises retain timestamps", async () => {
  await Promise.all([queue.setUserRaisedAuthoritative(player.id, true, 200), queue.setUserRaisedAuthoritative(player2.id, true, 100)]);
  const result = await queue.setUserRaisedAuthoritative(player.id, true, 999);
  assert.equal(result.changed, false);
  assert.deepEqual(queue.getQueueEntries(), [{ userId: player2.id, raisedAt: 100 }, { userId: player.id, raisedAt: 200 }]);
  assert.equal(writes, 2);
});
test("clear next removes oldest; clear all and empty clears are idempotent", async () => {
  await queue.setUserRaisedAuthoritative(player.id, true, 200);
  await queue.setUserRaisedAuthoritative(player2.id, true, 100);
  assert.equal(await queue.clearNextAuthoritative(), true);
  assert.deepEqual(queue.getQueueEntries().map(e => e.userId), [player.id]);
  assert.equal(await queue.clearAllAuthoritative(), true);
  const count = writes;
  assert.equal(await queue.clearAllAuthoritative(), false);
  assert.equal(await queue.clearNextAuthoritative(), false);
  assert.equal(writes, count);
});
test("direct non-GM mutations and unknown targets cannot write queue", async () => {
  game.user = player;
  await queue.setUserRaisedAuthoritative(player.id, true);
  await queue.clearNextAuthoritative(); await queue.clearAllAuthoritative();
  game.user = gm;
  await queue.setUserRaisedAuthoritative("missing", true);
  assert.equal(writes, 0);
});
test("socket initialization is idempotent with four registered handlers", () => {
  sockets.initSocket(); const count = registrations; sockets.initSocket();
  assert.equal(registrations, count);
  assert.deepEqual([...handlers.keys()].sort(), ["clearAll", "clearNext", "notifyRaised", "setHandState"]);
});
test("player may change only own hand and cannot choose timestamp", async () => {
  const start = Date.now();
  assert.equal(await invoke("setHandState", player.id, player.id, true, 1), true);
  assert.ok(queue.getQueueEntry(player.id).raisedAt >= start);
  assert.equal(await invoke("setHandState", player.id, player2.id, true), false);
  assert.equal(await invoke("setHandState", player.id, player.id, false), true);
});
test("socket rejects player clear operations at privileged handler", async () => {
  state.entries = [{ userId: player.id, raisedAt: 1 }];
  assert.equal(await invoke("clearNext", player.id), false);
  assert.equal(await invoke("clearAll", player.id), false);
  assert.equal(writes, 0);
});
test("unknown sender, missing context and malformed payloads are rejected", async () => {
  assert.equal(await invoke("setHandState", "missing", player.id, true), false);
  assert.equal(await handlers.get("setHandState")(player.id, true), false);
  assert.equal(await invoke("setHandState", player.id, player.id, "true"), false);
  assert.equal(await invoke("setHandState", gm.id, {}, true), false);
  assert.equal(writes, 0);
});
test("GM may manage another user and retain Party HUD timestamps", async () => {
  assert.equal(await invoke("setHandState", gm2.id, player2.id, true, 42), true);
  assert.equal(queue.getQueueEntry(player2.id).raisedAt, 42);
  assert.equal(await invoke("clearNext", gm2.id), true);
});
test("all clients route to the same GM; authority follows disconnect", async () => {
  sockets.initSocket();
  game.user = gm2; await sockets.requestSetHandState(true);
  game.user = player; await sockets.requestSetHandState(true);
  assert.deepEqual(routes.map(r => r.recipient), [gm.id, gm.id]);
  gm.active = false;
  await sockets.requestSetHandState(false);
  assert.equal(routes.at(-1).recipient, gm2.id);
});
test("non-authority GM handler cannot create a second mutation chain", async () => {
  game.user = gm2;
  assert.equal(await invoke("setHandState", player.id, player.id, true), false);
  assert.equal(writes, 0);
});
test("no connected GM returns false with a warning and no socket call", async () => {
  sockets.initSocket(); gm.active = gm2.active = false; game.user = player;
  assert.equal(await sockets.requestSetHandState(true), false);
  assert.equal(routes.length, 0); assert.equal(writes, 0);
  assert.equal(warnings.at(-1), "ZFT_RAISED_HANDS.NoGM");
});
test("player-facing GM management helpers reject direct calls", async () => {
  game.user = player;
  assert.equal(await sockets.requestSetUserHandState(player2.id, true), false);
  assert.equal(await sockets.requestClearUser(player2.id), false);
  assert.equal(await sockets.requestClearNext(), false);
  assert.equal(await sockets.requestClearAll(), false);
  assert.equal(routes.length, 0);
});
test("notification handler rejects player-originated alert broadcasts", async () => {
  await invoke("notifyRaised", player.id, player.id);
  assert.equal(notifications.length, 0);
  await invoke("notifyRaised", gm.id, player.id);
  assert.equal(notifications.length, 1);
});
test("V14 sidebar registration preserves neighboring tabs and player visibility", () => {
  Sidebar.TABS = { chat: { icon: "chat" }, actors: { icon: "actor" }, custom: { icon: "custom" } };
  const actors = Sidebar.TABS.actors;
  view.registerSidebarTab(); view.registerSidebarTab();
  assert.deepEqual(Object.keys(Sidebar.TABS), ["chat", view.SIDEBAR_TAB_NAME, "actors", "custom"]);
  assert.equal(Sidebar.TABS.actors, actors);
  assert.equal(Sidebar.TABS[view.SIDEBAR_TAB_NAME].gmOnly, false);
});
test("player sidebar context keeps authoritative order, avatar and offline status", async () => {
  state.entries = [{ userId: player2.id, raisedAt: 1 }, { userId: player.id, raisedAt: 2 }];
  game.user = player;
  const context = await new view.RaisedHandsSidebarTab()._prepareContext({});
  assert.equal(context.isGM, false);
  assert.deepEqual(context.entries.map(e => [e.userId, e.order, e.online]), [[player2.id, 1, false], [player.id, 2, true]]);
  assert.equal(context.entries[0].avatar, "icons/svg/mystery-man.svg");
});
test("GM action callbacks cannot clear queue when invoked as player", async () => {
  game.user = player;
  for (const action of Object.values(view.RaisedHandsSidebarTab.DEFAULT_OPTIONS.actions)) {
    await action(null, { dataset: { userId: player2.id } });
  }
  assert.equal(routes.length, 0); assert.equal(writes, 0);
});
test("UI refresh re-prepares cached controls and refreshes sidebar and popout", async () => {
  let sidebarRenders = 0;
  ui[view.SIDEBAR_TAB_NAME] = { rendered: true, render: () => { sidebarRenders++; }, popout: { rendered: true, render: () => { sidebarRenders++; } } };
  view.refreshLocalUi();
  assert.equal(sidebarRenders, 2);
  assert.deepEqual(renders, [{ force: true, reset: true }]);
});
test("Party HUD inactive is a no-op; duplicate character assignments are skipped", async () => {
  assert.equal(await party.initializePartyHudIntegration(), false);
  assert.equal(await party.syncPartyHudFromQueue(), false);
  let flags = 0;
  const actor = { id: "actor-a", getFlag: () => 100, setFlag: async () => { flags++; } };
  player.character = player2.character = actor;
  game.modules.set("party-monitor-dock", { active: true, version: "test" });
  await party.initializePartyHudIntegration();
  assert.equal(flags, 0); assert.equal(writes, 0);
});
test("H keybinding consumes event synchronously; namespace and settings persist", async () => {
  await import("../scripts/zft-raised-hands.mjs");
  for (const fn of hooks.get("init")) fn();
  assert.equal(settingConfigs.get("queue").scope, "world");
  assert.deepEqual(settingConfigs.get("queue").default, { entries: [] });
  assert.equal(settingConfigs.get("queue").restricted, true);
  assert.equal(settingConfigs.get("alertSoundVolume").default, 65);
  const placement = settingConfigs.get("displayLocation");
  assert.equal(placement.scope, "client");
  assert.equal(placement.default, "sidebar");
  assert.equal(placement.requiresReload, true);
  assert.deepEqual(Object.keys(placement.choices), ["sidebar", "chat"]);
  assert.notEqual(placement.restricted, true);
  assert.deepEqual(settingConfigs.get("alertSoundPath").type.options.categories, ["AUDIO"]);
  assert.equal(keybinding.onDown(), true);
  await new Promise(resolve => setImmediate(resolve));
  const collected = {};
  for (const fn of hooks.get("zft-tools.collectTools")) fn(collected);
  assert.equal(collected["zft-raised-hand"].gmOnly, false);
  assert.equal(collected["zft-raised-hand"].order, 30);
});
test("Party HUD, queue, template and original stylesheet body remain preserved", async () => {
  const css = await readFile(new URL("../styles/zft-raised-hands.css", import.meta.url), "utf8");
  const originalCss = await readFile(new URL("../reference/v13-1.4.3/styles/zft-raised-hands.css", import.meta.url), "utf8");
  assert.equal(css.replace('@import url("./chat-tabs.css");\n\n', ""), originalCss);
  for (const path of ["scripts/party-hud.mjs", "scripts/queue.mjs", "templates/sidebar.hbs", "assets/sounds/raised-hand.wav"]) {
    assert.deepEqual(await readFile(new URL(`../${path}`, import.meta.url)), await readFile(new URL(`../reference/v13-1.4.3/${path}`, import.meta.url)), path);
  }
});

test("Within Chat omits the standalone tab and reuses the queue, GM actions and player projection", async t => {
  const get = game.settings.get;
  game.settings.get = (id, key) => key === "displayLocation" ? "chat" : get(id, key);
  CONFIG.ui = {};
  Sidebar.TABS = { chat: { icon: "chat" }, actors: {} };
  assert.equal(view.registerSidebarTab(), false);
  assert.equal(Sidebar.TABS[view.SIDEBAR_TAB_NAME], undefined);
  assert.equal(CONFIG.ui[view.SIDEBAR_TAB_NAME], undefined);
  const host = view.registerChatPlacement(), provider = host.providers.get("hands");
  t.after(() => { delete globalThis[Symbol.for("zft.chat-tabs.v1")]; });
  state.entries = [{ userId: player2.id, raisedAt: 1 }, { userId: player.id, raisedAt: 2 }];
  assert.equal(provider.count(), 2);
  const embedded = provider.create({});
  assert(embedded instanceof view.RaisedHandsSidebarTab);
  assert.equal(view.ChatRaisedHandsPanel.DEFAULT_OPTIONS.actions, undefined);
  assert.equal(view.ChatRaisedHandsPanel.PARTS, view.RaisedHandsSidebarTab.PARTS);
  const gmContext = await embedded._prepareContext({});
  assert.equal(gmContext.isGM, true); assert.equal(gmContext.count, 2);
  game.user = player;
  const playerContext = await embedded._prepareContext({});
  assert.equal(playerContext.isGM, false);
  assert.deepEqual(playerContext.entries.map(e => e.userId), [player2.id, player.id]);
  assert.equal(writes, 0);
});
