// Shared only by the two optional Chat views. Each module ships this same file
// so either can run independently; a symbol elects one host for this client.
const HOST = Symbol.for("zft.chat-tabs.v1");
const elementOf = value => value?.querySelector ? value : value?.[0]?.querySelector ? value[0] : null;
let nextId = 0;

export function chatPanel(Base) {
    return class extends Base {
        isLogVisible() {
            const v = this.chatView, e = v?.entry;
            return !!(e && !e.closed && e.view === v.provider.id && !v.panel.hidden
                && v.panel.isConnected && v.provider.canView() && (e.app.active || e.app.isPopout));
        }
        _canRender(options) {
            if (!this.isLogVisible()) { this._zftDirty = true; return false; }
            return super._canRender(options);
        }
        async _insertElement(element) {
            if (this.chatView && !this.chatView.entry.closed) {
                element.classList.add("active", "zft-chat-embedded");
                this.chatView.panel.append(element);
            }
        }
        async _onRender(context, options) {
            await super._onRender(context, options);
            const v = this.chatView;
            if (!v || v.entry.closed) return;
            this.element.classList.add("active", "zft-chat-embedded");
            if (this.element.parentElement !== v.panel) v.panel.append(this.element);
            if (this._chatBoundary !== this.element) {
                this._chatBoundary = this.element;
                for (const type of ["click", "dblclick", "contextmenu", "keydown"])
                    this.element.addEventListener(type, event => event.stopPropagation());
            }
            this._zftDirty = !this.isLogVisible();
        }
        async _onClose(options) {
            if (this.chatView?.child === this) this.chatView.child = null;
            return super._onClose(options);
        }
    };
}

export class ChatTabs {
    constructor(providers = []) {
        this.entries = new Map(); this.providers = new Map();
        for (const provider of providers) this.register(provider);
    }
    register(provider) {
        this.providers.set(provider.id, provider);
        for (const e of this.entries.values()) this.sync(e);
        return this;
    }
    start() {
        if (this.started) return this;
        this.started = true;
        Hooks.on("renderChatLog", (app, element) => this.mount(app, element));
        Hooks.on("closeChatLog", app => { void this.remove(app).catch(error => console.error("[ZFT] ❌ | Chat tab cleanup failed", error)); });
        Hooks.on("renderSidebar", () => this.updateBadges());
        return this;
    }
    mount(app, element) {
        const root = elementOf(element) ?? elementOf(app.element);
        if (!root) return;
        const host = root.querySelector(".window-content") ?? root;
        let e = this.entries.get(app);
        if (!e) {
            const doc = host.ownerDocument ?? document;
            // Use the explicit tablist role without matching native Chat nav rules.
            const nav = doc.createElement("div"); nav.className = "zft-chat-nav";
            nav.setAttribute("role", "tablist"); nav.setAttribute("aria-label", "Chat views");
            e = { app, host, nav, serial: ++nextId, buttons: new Map(), views: new Map(), view: "chat", closed: false };
            this.entries.set(app, e);
            nav.addEventListener("keydown", event => {
                if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
                const ids = [...e.buttons].filter(([, b]) => !b.hidden).map(([id]) => id);
                if (ids.length < 2) return;
                event.preventDefault(); event.stopPropagation();
                const index = ids.indexOf(e.view), step = event.key === "ArrowLeft" ? -1 : 1;
                const id = event.key === "Home" ? ids[0] : event.key === "End" ? ids.at(-1) : ids[(index + step + ids.length) % ids.length];
                this.select(e, id); e.buttons.get(id).focus();
            });
            e.activated = () => { if (e.view !== "chat") void this.show(e).catch(error => this.fail(e, error)); };
            app.addEventListener?.("activate", e.activated);
        }
        if (e.host !== host) {
            e.host.classList.remove("zft-chat-host", "zft-chat-show-panel"); e.host = host;
        }
        host.classList.add("zft-chat-host");
        if (e.nav.parentElement !== host || host.firstElementChild !== e.nav) host.prepend(e.nav);
        this.sync(e);
        if (e.view !== "chat") requestAnimationFrame(() => {
            if (!e.closed) void this.show(e).catch(error => this.fail(e, error));
        });
    }
    sync(e) {
        const providers = [...this.providers.values()].sort((a, b) => a.order - b.order);
        const definitions = [{ id: "chat", label: "Chat", canView: () => true }, ...providers];
        for (const p of definitions) {
            let button = e.buttons.get(p.id);
            if (!button) {
                const doc = e.host.ownerDocument ?? document;
                button = doc.createElement("button"); button.type = "button";
                button.id = `zft-chat-tab-${p.id}-${e.serial}`; button.dataset.zftChatView = p.id;
                button.setAttribute("role", "tab"); button.textContent = game.i18n.localize(p.label);
                button.addEventListener("click", event => {
                    event.preventDefault(); event.stopPropagation(); this.select(e, p.id);
                });
                e.buttons.set(p.id, button);
                if (p.id !== "chat") {
                    const panel = doc.createElement("section"); panel.className = "zft-chat-panel";
                    panel.id = `zft-chat-panel-${p.id}-${e.serial}`; panel.hidden = true;
                    panel.setAttribute("role", "tabpanel"); panel.setAttribute("aria-labelledby", button.id);
                    button.setAttribute("aria-controls", panel.id);
                    e.views.set(p.id, { entry: e, provider: p, panel, child: null, pending: null });
                }
            }
            button.hidden = !p.canView();
            e.nav.append(button);
        }
        if (e.view !== "chat" && !this.providers.get(e.view)?.canView()) e.view = "chat";
        e.nav.hidden = !providers.some(p => p.canView());
        e.host.classList.toggle("zft-chat-show-panel", e.view !== "chat");
        for (const [id, button] of e.buttons) {
            button.setAttribute("aria-selected", String(id === e.view));
            button.setAttribute("tabindex", id === e.view ? "0" : "-1");
        }
        for (const [id, v] of e.views) {
            v.panel.hidden = id !== e.view;
            if (v.panel.parentElement !== e.host) e.host.append(v.panel);
        }
        this.updateBadges();
    }
    select(e, id) {
        if (e.closed || this.entries.get(e.app) !== e || (id !== "chat" && !this.providers.get(id)?.canView())) return;
        e.view = id; this.sync(e);
        if (id !== "chat") void this.show(e).catch(error => this.fail(e, error));
    }
    async show(e) {
        const v = e.views.get(e.view);
        if (e.closed || !v || !v.provider.canView() || !v.panel.isConnected || !(e.app.active || e.app.isPopout)) return;
        if (v.pending) return v.pending;
        v.child ??= v.provider.create({ id: `zft-chat-app-${v.provider.id}-${e.serial}`, window: { frame: false } });
        const child = v.child; child.chatView = v;
        if (child.rendered && !child._zftDirty) {
            child.element?.classList.add("active");
            if (child.element && child.element.parentElement !== v.panel) v.panel.append(child.element);
            return child;
        }
        const pending = Promise.resolve().then(() => e.app.renderChild(child, { force: true }));
        v.pending = pending;
        try {
            const result = await pending;
            if (child.rendered && child.isLogVisible()) child._zftDirty = false;
            return result;
        } catch (error) {
            this.fail(e, error, v.provider.id);
        } finally { if (v.pending === pending) v.pending = null; }
    }
    fail(e, error, id = e.view) {
        if (e.closed) return;
        const provider = this.providers.get(id);
        if (e.view === id) this.select(e, "chat");
        if (provider?.onError) provider.onError(error);
        else { console.error("[ZFT] ❌ | Chat panel could not render", error); ui.notifications.error("Chat panel could not open. Check the console."); }
    }
    syncAccess() { for (const e of this.entries.values()) this.sync(e); }
    refresh(id) {
        for (const e of this.entries.values()) {
            const v = e.views.get(id);
            if (v?.child) v.child._zftDirty = true;
        }
        this.syncAccess();
        if (this.scheduled) return;
        this.scheduled = true;
        requestAnimationFrame(() => {
            this.scheduled = false;
            for (const e of this.entries.values()) {
                if (e.views.get(e.view)?.child?._zftDirty) void this.show(e).catch(error => this.fail(e, error));
            }
        });
    }
    updateBadges() {
        const p = this.providers.get("hands");
        if (!p) return;
        const count = Math.max(0, Number(p.count()) || 0), text = p.countLabel(count);
        const docs = new Set([document, ...[...this.entries.values()].map(e => e.host.ownerDocument)]);
        const targets = [...this.entries.values()].map(e => e.buttons.get("hands")).filter(Boolean);
        for (const doc of docs) targets.push(...(doc?.querySelectorAll?.('[data-tab="chat"]') ?? []));
        for (const button of new Set(targets)) {
            let badge = button.querySelector(".zft-chat-hands-badge");
            if (!count) { badge?.remove(); button.classList.remove("zft-chat-has-hands"); continue; }
            if (!badge) {
                badge = (button.ownerDocument ?? document).createElement("span");
                badge.className = "zft-chat-hands-badge"; badge.setAttribute("role", "status");
                badge.setAttribute("aria-live", "polite"); button.append(badge);
            }
            if (badge.textContent !== String(count)) badge.textContent = String(count);
            badge.setAttribute("aria-label", text); badge.title = text;
            button.classList.add("zft-chat-has-hands");
        }
    }
    async open(id) {
        ui.sidebar?.expand?.();
        await ui.chat.render({ force: true });
        ui.sidebar?.changeTab?.("chat", "primary", { force: true });
        this.mount(ui.chat, ui.chat.element);
        const e = this.entries.get(ui.chat); if (e) this.select(e, id);
    }
    async remove(app) {
        const e = this.entries.get(app); if (!e) return;
        e.closed = true; this.entries.delete(app);
        app.removeEventListener?.("activate", e.activated);
        e.host.classList.remove("zft-chat-host", "zft-chat-show-panel"); e.nav.remove();
        for (const v of e.views.values()) {
            v.panel.remove(); const child = v.child;
            if (child) { await v.pending?.catch(() => {}); await child.close(); }
        }
    }
}

export function getChatTabs() { return globalThis[HOST] ??= new ChatTabs(); }
