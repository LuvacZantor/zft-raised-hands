# Raised Hands current development handoff

Checkpoint: 2026-12-09 (America/New_York). Delivered and committed runtime remains `14.0.0-dev.3`, last source-changing commit `782ddfac94c34ec16eec228f5809f7e171d61c55` on `develop-v14`. This continuation changes documentation only. Keep the original December 2 smoke acceptance and December 7 source/extracted local passes; broader live acceptance remains incomplete.

## Queued owner finding: embedded queue width

The owner screenshot and report show the empty Raised Hands pane narrow and aligned to the right, with width increasing when player names appear. It should fill the available content pane. Inspection found no explicit fixed pixel width in the queue's own stylesheet; the outer embedded app and inner body lack explicit width/min-width constraints, so content sizing is a working explanation, not a proved third-party CSS cause.

Next build scope: stretch the embedded app and `.zft-rh-body` to the available pane width using scoped sizing/alignment. Header, summary, queue and GM footer should fill it whether empty or populated. Keep long names bounded and preserve the existing name truncation, queue order, timers, permissions, alerts, hand badges, actions, state and native Chat width. Validate empty, short, long and multiple names, narrow/wide resizing, Sidebar/Within Chat and popouts. The four-view Chat row must remain horizontal and its hand count visible.

Status: QUEUED, NOT CODED, NOT BUILT. No source, stylesheet, template, manifest, version, dependency or queue data changes are part of this checkpoint. Resume with the next dev build only when requested. This documentation checkpoint does not authorize further remote writes or deployment.

## Historical build-time handoff retained below

The following describes the delivery before its December 7 source checkpoint. Its local-only remote-state statements and old next-version suggestions are historical; the current continuation above supersedes them.

# Raised Hands dev.2 development handoff

Current local candidate: 14.0.0-dev.3. GitHub develop-v14 base b2c05051e95be7d2af6a901a23b1c20efe17ee77, previous installed candidate 14.0.0-dev.1 initially owner-tested on December 2. This build has no GitHub write, release, deployment, world copy or data migration. Target Core 14.371; system agnostic, migration lab D&D5e 6.1.1. Retains SocketLib minimum 1.1.4 and ZFT Tools requirements; Party HUD optional.

Owner approved a matching placement option to Combat Log and independent client control, with BBMM available to enforce preferences. New displayLocation is client scoped/configurable String, default sidebar, choices sidebar/chat, requiresReload true. No additional BBMM dependency, world override or forced per-user preference is added. In chat mode registerSidebarTab omits only the module's standalone tab. openGmQueue selects the embedded queue instead of opening a fallback window.

ui.mjs adds ChatRaisedHandsPanel inheriting the existing queue template/context/actions via chatPanel. scripts/chat-tabs.mjs and styles/chat-tabs.css are byte-identical in the paired Combat Log dev.4 package. A client-global symbol elects one Chat host, independent of module load order. Either module embeds by itself. The host preserves normal Chat nodes, uses native V14 renderChild, retains independent dock/popout state, isolates input/actions, and performs bounded/coalesced updates. Queue changes update badges immediately while hidden views defer rendering. The main Chat badge is a separate owned element; it does not overwrite notification-pip or call native notify. Count zero removes only owned badges. Exact browser layout, native detach and multi-client behavior remain live acceptance cases.

Preserve queue.mjs, socket.mjs, party-hud.mjs, templates/sidebar.hbs, styles/zft-raised-hands.css and bundled chime verbatim from dev.1. Original V13 reference remains verbatim with its original provenance. World queue schema, order, IDs, timestamps, offline entries, settings, toolbar ID/order, H shortcut, alerts, GM authority checks and player read-only controls remain unchanged. No copied queue state is stored in Combat Log.

Build: Python 3.10+ and Node 24, python tools/build.py --output ../dist. Complete manual ZIP with one zft-raised-hands/ wrapper. Recipe validates all source paths/versions/imports, references, preserved runtime files, both CSS files, sound and source/extracted tests. Vendored CSS parser is build-only. Browser/Foundry runtime and native Handlebars compilation unavailable. Node mocks do not implement CSS hit-testing. The preceding Combat Log pointer-input defect was confirmed and temporarily corrected by the owner; permanent equivalent declarations are included in the shared stylesheet.

Install both complete packages in the V14 lab, restart only that instance and reload clients. Test the four independent placement combinations, each module enabled alone, queue raise/lower/GM clears, badge updates while another sidebar is open, native unread indicators, player permission controls, keyboard, filters/log paging, dock/popout/detach, ChatLog Prune/Midi and existing Party HUD where present. Keep dev.1 for binary rollback; new placement does not alter stored queue data. BBMM lock behavior is an owner test and is not claimed verified.

The unrelated initiative screenshot was explicitly withdrawn and produced no code change. All dev.2 live acceptance remains pending. Next changed runtime version: 14.0.0-dev.3.

Paired adapter validation recipe: run the Combat Log package's tools/check-chat-pair.mjs with the complete Combat Log and Raised Hands package roots as arguments. It checks actual provider classes in all four placement combinations, one hook/row, separate native unread badge, authoritative queue updates, GM/player context and close cleanup using Node DOM/native-API fixtures. Run it again against both extracted ZIPs. This is local integration evidence, not live Foundry/browser verification.

## Current layout correction: 14.0.0-dev.3

The owner supplied image(20261207-182135).png showing the three tabs stacked at the far right of Chat. This is a confirmed layout failure of the preceding candidate. The switcher used a generic nav tag and its stylesheet did not explicitly reset native navigation direction/width. Computed-style details of the owner's page were requested; no reply had arrived when this correction was prepared. Do not claim a particular third-party selector or missing asset as the confirmed cause.

Focused changes: create the owned tablist as div instead of nav; define full-width grid-auto-flow column with equal minmax(0,1fr) cells; set width, position, inset, float and box sizing explicitly; keep pointer-events auto and existing hidden-panel rules. The shared stylesheet is now imported at the top of the existing canonical module stylesheet, and the standalone manifest styles entry is removed. This preserves load discovery through the established path, even where server package metadata still lists only the older stylesheet path. Original stylesheet rule bodies remain verbatim; original reference files remain exact.

Queue/history, authority, permissions, independent client setting, badge behavior, actions and child lifecycle are unchanged from the preceding delivered pair. Shared helper/style copies remain byte-identical across both modules. This is paired with Combat Log 14.0.0-dev.5. Keep preceding artifacts for rollback. No GitHub write, release, deployment, world mutation or initiative change.

Checks: run complete source/extracted suites and the paired adapter check, verify CSS parsing/import path, versions, provenance, ZIP integrity and protected bytes. A cloud browser was available but refused the local data-URL layout fixture by protocol policy; no bypass was attempted. Browser layout and native Foundry acceptance are therefore not verified by that attempt.

Live acceptance: reload clients, select Within Chat as already configured, and verify the visible row spans the Chat width with all three labels side by side. Switch each view, check the hand badge, and verify native messages/input, popout/detach and narrow widths. No console style override should be needed.
