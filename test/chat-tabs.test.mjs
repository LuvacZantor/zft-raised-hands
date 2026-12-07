import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { ChatTabs, chatPanel, getChatTabs } from "../scripts/chat-tabs.mjs";
import { makeDocument } from "./placement-dom.mjs";
const settle = () => new Promise(resolve => setImmediate(resolve));
class PanelBase {
    constructor() { this.rendered = false; }
    _canRender() {}
    async _onRender() {}
    async _onClose() {}
}
const Panel = chatPanel(PanelBase);
function setup(t) {
    const doc = makeDocument(), frames = [], callbacks = new Map();
    let count = 0, permitted = true;
    globalThis.document = doc;
    globalThis.game = { i18n: { localize: key => key } };
    globalThis.ui = { notifications: { error() {} } };
    globalThis.Hooks = { on(name, fn) { const list = callbacks.get(name) ?? []; list.push(fn); callbacks.set(name, list); } };
    globalThis.requestAnimationFrame = fn => frames.push(fn);
    const hands = { id: "hands", label: "Raised Hands", order: 20, canView: () => true,
        count: () => count, countLabel: n => `${n} waiting`, create: () => new Panel() };
    const combat = { id: "combat", label: "Combat Log", order: 10, canView: () => permitted, create: () => new Panel() };
    const tabs = new ChatTabs();
    t.after(async () => { for (const app of [...tabs.entries.keys()]) await tabs.remove(app); delete globalThis[Symbol.for("zft.chat-tabs.v1")]; });
    function chat({ popout = false, foreign = doc } = {}) {
        const root = foreign.createElement("section"), messages = foreign.createElement("ol"), input = foreign.createElement("textarea");
        messages.className = "chat-log"; root.append(messages, input); foreign.body.append(root);
        const app = new EventTarget(); Object.assign(app, { element: root, active: !popout, isPopout: popout, children: new Set(), renders: 0 });
        app.renderChild = async child => {
            app.children.add(child);
            child.render = async () => {
                if (child._canRender({}) === false) return child;
                app.renders++; child.element ??= foreign.createElement("section");
                await child._insertElement(child.element); child.rendered = true; await child._onRender({}, {}); return child;
            };
            child.close = async () => { child.rendered = false; child.element?.remove(); app.children.delete(child); await child._onClose({}); };
            return child.render();
        };
        tabs.mount(app, root);
        return { app, root, messages, input, e: tabs.entries.get(app) };
    }
    return { tabs, hands, combat, chat, doc, frames, callbacks,
        setCount(n) { count = n; }, revoke() { permitted = false; },
        flush() { for (const fn of frames.splice(0)) fn(); } };
}

test("either view runs alone; registering both in reverse order yields one ordered navigation", t => {
    const w = setup(t); w.tabs.register(w.hands); const c = w.chat();
    assert.deepEqual([...c.e.buttons.keys()], ["chat", "hands"]);
    w.tabs.register(w.combat); w.tabs.mount(c.app, c.root);
    assert.deepEqual(c.e.nav.children.map(b => b.dataset.zftChatView), ["chat", "combat", "hands"]);
    assert.equal(c.root.querySelectorAll(".zft-chat-nav").length, 1);
    assert.equal(c.e.nav.getAttribute("role"), "tablist");
    assert.equal(c.e.nav.matches("nav"), false); // Native Chat nav selectors must not capture the switcher.
    assert.equal(c.e.views.get("hands").child, null); assert.equal(c.e.views.get("combat").child, null);
    assert.equal(c.input.parentElement, c.root);
});

test("three tabs keep separate lazy child views and retain ordinary chat nodes", async t => {
    const w = setup(t); w.tabs.register(w.combat).register(w.hands); const c = w.chat();
    for (const id of ["hands", "combat", "chat", "hands"]) {
        c.e.buttons.get(id).dispatchEvent(new Event("click", { bubbles: true, cancelable: true })); await settle();
        assert.equal(c.e.view, id);
    }
    assert.equal(c.app.children.size, 2); assert.equal(c.app.renders, 2);
    assert.notEqual(c.e.views.get("hands").child, c.e.views.get("combat").child);
    assert.equal(c.e.views.get("combat").panel.hidden, true);
    assert.equal(c.messages.parentElement, c.root); assert.equal(c.input.parentElement, c.root);
});

test("hand count updates the inner tab and Chat icon without changing its native unread pip", t => {
    const w = setup(t), icon = w.doc.createElement("button"), pip = w.doc.createElement("span");
    icon.dataset.tab = "chat"; pip.className = "notification-pip"; pip.textContent = "native unread";
    icon.append(pip); w.doc.body.append(icon); w.tabs.register(w.hands); const c = w.chat();
    for (const n of [1, 3, 3, 1]) {
        w.setCount(n); w.tabs.updateBadges();
        for (const target of [icon, c.e.buttons.get("hands")]) {
            assert.equal(target.querySelectorAll(".zft-chat-hands-badge").length, 1);
            assert.equal(target.querySelector(".zft-chat-hands-badge").textContent, String(n));
        }
        assert.equal(icon.querySelector(".notification-pip"), pip); assert.equal(pip.textContent, "native unread");
    }
    w.setCount(0); w.tabs.updateBadges();
    assert.equal(icon.querySelector(".zft-chat-hands-badge"), null);
    assert.equal(c.e.buttons.get("hands").querySelector(".zft-chat-hands-badge"), null);
    assert.equal(icon.children[0], pip);
});

test("hand badges update while hidden, without creating panels or rerendering a hidden queue", async t => {
    const w = setup(t); w.tabs.register(w.hands); const c = w.chat();
    w.setCount(1); w.tabs.refresh("hands"); w.flush(); await settle();
    assert.equal(c.app.renders, 0); assert.equal(c.e.views.get("hands").child, null);
    w.tabs.select(c.e, "hands"); await settle(); w.tabs.select(c.e, "chat");
    for (let i = 0; i < 10; i++) w.tabs.refresh("hands");
    assert.equal(w.frames.length, 1); w.flush(); await settle(); assert.equal(c.app.renders, 1);
    w.tabs.select(c.e, "hands"); await settle(); assert.equal(c.app.renders, 2);
});

test("visible queue refreshes coalesce, and leaving chat defers its pending work", async t => {
    const w = setup(t); w.tabs.register(w.hands); const c = w.chat();
    w.tabs.select(c.e, "hands"); await settle();
    for (let i = 0; i < 10; i++) w.tabs.refresh("hands");
    assert.equal(w.frames.length, 1); w.flush(); await settle(); assert.equal(c.app.renders, 2);
    c.app.active = false; w.tabs.refresh("hands"); w.flush(); await settle(); assert.equal(c.app.renders, 2);
    c.app.active = true; c.app.dispatchEvent(new Event("activate")); await settle(); assert.equal(c.app.renders, 3);
});

test("keyboard navigation includes all visible views and permission revocation preserves Raised Hands", async t => {
    const w = setup(t); w.tabs.register(w.combat).register(w.hands); const c = w.chat();
    const key = key => c.e.nav.dispatchEvent(Object.assign(new Event("keydown", { bubbles: true, cancelable: true }), { key }));
    key("ArrowRight"); await settle(); assert.equal(c.e.view, "combat");
    key("ArrowRight"); await settle(); assert.equal(c.e.view, "hands");
    w.revoke(); w.tabs.syncAccess(); assert.equal(c.e.view, "hands"); assert.equal(c.e.nav.hidden, false);
    assert.equal(c.e.buttons.get("combat").hidden, true);
    key("ArrowLeft"); assert.equal(c.e.view, "chat"); key("End"); await settle(); assert.equal(c.e.view, "hands");
});

test("dock, popout and foreign-document Chat keep independent views and current badges", async t => {
    const w = setup(t); w.tabs.register(w.combat).register(w.hands); const a = w.chat(), foreign = makeDocument(), b = w.chat({ popout: true, foreign });
    w.tabs.select(a.e, "combat"); w.tabs.select(b.e, "hands"); await settle();
    assert.equal(a.e.view, "combat"); assert.equal(b.e.view, "hands");
    assert.equal(b.e.views.get("hands").child.element.ownerDocument, foreign);
    w.setCount(2); w.tabs.refresh("hands");
    for (const c of [a, b]) assert.equal(c.e.buttons.get("hands").querySelector(".zft-chat-hands-badge").textContent, "2");
    await w.tabs.remove(b.app); assert.equal(b.app.children.size, 0); assert.equal(w.tabs.entries.size, 1);
});

test("independent helper copies elect one client host and register chat lifecycle hooks once", async t => {
    const w = setup(t); delete globalThis[Symbol.for("zft.chat-tabs.v1")];
    const code = await readFile(new URL("../scripts/chat-tabs.mjs", import.meta.url), "utf8");
    const other = await import(`data:text/javascript;base64,${Buffer.from(code).toString("base64")}`);
    const first = getChatTabs(); first.register(w.hands).start();
    const second = other.getChatTabs(); second.register(w.combat).start();
    assert.equal(first, second); assert.equal(first.providers.size, 2);
    for (const hook of ["renderChatLog", "closeChatLog", "renderSidebar"]) assert.equal(w.callbacks.get(hook).length, 1);
});

test("a delayed failure in one view does not close a different selected view", async t => {
    const w = setup(t), errors = [];
    w.combat.onError = error => errors.push(error.message);
    w.tabs.register(w.combat).register(w.hands); const c = w.chat();
    let reject;
    const gate = new Promise((_, fail) => { reject = fail; });
    const render = c.app.renderChild;
    c.app.renderChild = async child => {
        const result = await render(child);
        if (child.chatView.provider.id === "combat") await gate;
        return result;
    };
    w.tabs.select(c.e, "combat"); await settle();
    w.tabs.select(c.e, "hands"); await settle();
    reject(new Error("Late combat failure")); await settle();
    assert.equal(c.e.view, "hands"); assert.equal(c.e.views.get("hands").panel.hidden, false);
    assert.deepEqual(errors, ["Late combat failure"]);
});
