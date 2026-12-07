// Narrow DOM/lifecycle fixture. This does not render CSS or native Foundry.
export class Element extends EventTarget {
    constructor(tag, ownerDocument) {
        super(); this.tagName = tag.toUpperCase(); this.ownerDocument = ownerDocument;
        this.children = []; this.attributes = {}; this.dataset = {}; this.hidden = false;
        this.className = ""; this.textContent = "";
        this.classList = {
            contains: value => this.className.split(/\s+/).includes(value),
            add: (...values) => { this.className = [...new Set([...this.className.split(/\s+/).filter(Boolean), ...values])].join(" "); },
            remove: (...values) => { this.className = this.className.split(/\s+/).filter(v => !values.includes(v)).join(" "); },
            toggle: (value, force) => { const on = force ?? !this.classList.contains(value); this.classList[on ? "add" : "remove"](value); return on; }
        };
    }
    get firstElementChild() { return this.children[0] ?? null; }
    get isConnected() { return this.connectedRoot || this.parentElement?.isConnected || false; }
    append(...nodes) { for (const node of nodes) { node.remove(); node.parentElement = this; this.children.push(node); } }
    prepend(node) { node.remove(); node.parentElement = this; this.children.unshift(node); }
    remove() { if (this.parentElement) this.parentElement.children = this.parentElement.children.filter(n => n !== this); this.parentElement = null; }
    setAttribute(key, value) { this.attributes[key] = String(value); }
    getAttribute(key) { return this.attributes[key]; }
    matches(selector) {
        if (selector === "*") return true;
        if (selector.startsWith(".")) return this.classList.contains(selector.slice(1));
        if (selector.startsWith("#")) return this.id === selector.slice(1);
        if (selector.startsWith("[")) {
            const match = selector.match(/^\[([^=\]]+)(?:="([^"]*)")?\]$/);
            if (!match) return false;
            const [, key, expected] = match;
            const value = key.startsWith("data-") ? this.dataset[key.slice(5).replace(/-([a-z])/g, (_, c) => c.toUpperCase())] : this.attributes[key];
            return expected === undefined ? value !== undefined : value === expected;
        }
        return this.tagName.toLowerCase() === selector.toLowerCase();
    }
    querySelectorAll(selector) {
        const selectors = selector.split(",").map(s => s.trim());
        const nodes = this.children.flatMap(c => [c, ...c.querySelectorAll("*")]);
        return nodes.filter(n => selectors.some(s => n.matches(s)));
    }
    querySelector(selector) { return this.querySelectorAll(selector)[0] ?? null; }
    contains(node) { return this === node || this.children.some(c => c.contains(node)); }
    focus() { this.ownerDocument.activeElement = this; }
    dispatchEvent(event) {
        const result = super.dispatchEvent(event);
        if (event.bubbles && !event.cancelBubble) this.parentElement?.dispatchEvent(event);
        return result;
    }
}

export function makeDocument() {
    const doc = { createElement: tag => new Element(tag, doc), activeElement: null };
    doc.body = doc.createElement("body"); doc.body.connectedRoot = true;
    doc.querySelectorAll = selector => doc.body.querySelectorAll(selector);
    doc.querySelector = selector => doc.body.querySelector(selector);
    doc.querySelectorAll = selector => doc.body.querySelectorAll(selector);
    doc.querySelector = selector => doc.body.querySelector(selector);
    return doc;
}
