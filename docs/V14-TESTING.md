# V14 test build 14.0.0-dev.1

Status: locally validated; live Foundry acceptance NOT TESTED. Manual installation only.

## Prerequisites and installation

Target Foundry 14.371, Node 24.22.3, D&D5e 6.1.1 and SocketLib 1.1.4. This module remains system agnostic. Requires the V14-compatible ZFT Tools build being prepared in the owner's other conversation; the repository's existing 0.1.0-dev.12 manifest is V13-only and does not establish V14 compatibility. The exact V14 Tools version must be recorded before acceptance. No other automation dependency is added. Party HUD is optional; its V14 compatibility and installed version are unconfirmed.

1. Use only the independent V14 test server and a V14 test world. Keep V13 production unchanged. Confirm any import or other active work is finished before the owner installs/reloads.
2. Save a V14 world backup and retain the previously installed module folder, if present. The queue is stored in the world's existing `zft-raised-hands.queue` setting, not the module folder.
3. Extract `zft-raised-hands-v14.0.0-dev.1.zip` into V14 `Data/modules/`. Verify `Data/modules/zft-raised-hands/module.json` shows `14.0.0-dev.1`, with no duplicate nested module folder.
4. Enable SocketLib, V14 ZFT Tools, and ZFT Raised Hands. Reload the V14 world after the manifest change and hard-refresh each connected client. Do not enable a V13-only Tools package by changing its manifest.

Expected startup console lines start with `[ZFT]` and include `v14.0.0-dev.1`, `SocketLib handlers registered`, `Native V14 Raised Hands sidebar tab registered`, and `ZFT Raised Hands ready`. No `verified` compatibility claim is made in the manifest.

## Acceptance cases

Use GM A, player A and player B in separate browser sessions. Add GM B for multi-GM cases. Record exact versions, world, roles, expected/actual result and PASS/FAIL for each case. All live cases below are NOT TESTED at delivery.

| Case | Action | Expected |
| --- | --- | --- |
| RH-01 | Open sidebar as GM and both players, switch between Chat/Actors/Raised Hands, pop out the tab | Yellow hand tab immediately after Chat; native sidebar visibility; queue visible to all; only GMs have clear controls |
| RH-02 | Player A raises from ZFT Tools, player B presses H, A lowers using H | One entry per user; chronological order, timestamp, avatar, elapsed time, online status, badge and toolbar state agree on all clients |
| RH-03 | GM uses Individual Clear, Clear Next, then Clear All; retry on empty queue | Only intended entries removed; oldest first; no alert on clear; no duplicate mutation |
| RH-04 | Both players raise simultaneously; repeat same requested state; GM B clears while GM A is connected | No lost or duplicate entries; same request preserves original timestamp; all queue requests use one elected GM |
| RH-05 | Disconnect a raised player; refresh all clients; reconnect player | Queue entry and timestamp persist; offline/online status updates; elapsed time resumes; player-list indicator is attached only to player list |
| RH-06 | GM A disconnects while GM B remains; player raises again | New request uses remaining GM; queue continues. A request interrupted mid-flight may warn and require retry; no automatic replay |
| RH-07 | Disconnect every GM; player tries raise/lower | Clear warning that a connected GM is required; persistent queue unchanged; toolbar returns to authoritative state |
| RH-08 | GM changes alert enabled, audio path and volume (including 0); player raises and then lowers | Native audio picker available; settings and existing custom path preserved; only connected GMs receive a new-raise notification/sound; lower has no alert |
| RH-09 | Inspect Settings after reload and test keyboard remapping | Same queue, settings namespace, volume and custom bindings; H consumes key event once; typing into normal text fields follows native Foundry keybinding behavior |
| RH-10 | With Party HUD disabled, repeat RH-02. If a compatible V14 Party HUD exists, enable it and test native raise/lower, ZFT raise/lower/clear, refresh | No Party HUD dependency when inactive. When active, timestamps/order and indicators agree; existing flags are adopted without duplicates; shared-character assignments are skipped |
| RH-11 | Test light/dark Foundry themes, narrow sidebar, long names, zoom and keyboard navigation | Existing yellow styling, readable entries, scrollable list and reachable controls; no icons inserted into queue rows accidentally |

For a non-destructive permission check, choose an existing raised entry. In the player console run `await socketlib.modules.get("zft-raised-hands").executeAsGM("clearAll")`. Expected: `false`, no queue change. Do this only in the isolated V14 test world. Also check that a player cannot target another user's ID through `setHandState`; local regression tests cover the privileged checks.

Failure indicators: missing/duplicated tab or tool, player clear controls, any unauthorized queue change, timestamp reset on repeat, missing entry after reconnect, console errors, sound on lower/clear, or Party HUD feedback loops. Report the exact action, role, console error and dependency versions.

## Local validation and rollback

Run `node --test test/raised-hands.test.mjs` from the source directory. Run `python3 tools/build.py --output /absolute/output/directory` with Python 3.10+ and Node 24+. Output must be outside the module tree. The recipe includes every source, test, documentation and protected-reference file; it uses deterministic ZIP metadata and verifies hashes/tests again from a clean extraction. Native Foundry template rendering and installed-module behavior remain live checks.

The unchanged queue schema is `{ "entries": [{ "userId": "...", "raisedAt": 123 }] }`. No settings/flag migration, reseeding, compendium edit or world conversion is included. To abandon this V14 test, disable Raised Hands in the V14 test world or restore that server's previously compatible build. Do not install historical V13 1.4.3 into V14 as a rollback. The original V13 source under `reference/v13-1.4.3/` is a preserved reference, not an active second module. V13 production remains at its accepted version. Restore a V14 world backup only if the owner intentionally wants to undo test queue changes.

## Dev.2 independent Chat placement (NOT TESTED live)

Use the independent Core 14.371 / D&D5e 6.1.1 lab and separate GM/player clients with SocketLib and ZFT Tools enabled. Install Raised Hands dev.2 and Combat Log dev.4, restart only V14, and reload clients.

1. Default Sidebar Tab: old icon and queue/count behavior remain. Change Raised Hands Display Location to Within Chat and reload. Expected: its standalone icon disappears and Raised Hands appears beside Chat. Combat Log retains its own placement choice.
2. Test both modules in each of the four placement combinations and each module enabled alone. Both embedded gives exactly one Chat / Combat Log / Raised Hands row. Switching must preserve messages/input and queue/history.
3. Raise/lower a player's hand using H and ZFT Tools. Verify queue order, avatars, elapsed/offline status, alert sound and both hand-count badges. Select another sidebar: main Chat icon still shows waiting count. Generate a normal Chat unread indicator: neither badge replaces the other. Clear Next/User/All as GM and confirm counts disappear at zero.
4. Player sees the same queue read-only and cannot execute GM clears. Revoking Combat Log Player View must leave Raised Hands available. Check persisted queue after reload and active-GM handoff. Existing Party HUD bidirectional integration remains an acceptance case when installed.
5. Check narrow sidebar, keyboard arrows/Home/End, native chat clearing/pruning with Midi, Chat redraw, popout and native detached window, close during rendering and repeated switches. No duplicate rows, orphan children, hidden view render loop or normal Chat action triggered from queue controls.
6. Return to Sidebar Tab and reload: original icon/count returns, embedded tab disappears, queue remains. Owner can enforce each normal client setting through BBMM; BBMM locking is not claimed verified by the build.

Expected startup version 14.0.0-dev.2. On unclickable tabs inspect computed pointer-events on .zft-chat-nav and .zft-chat-panel: expected auto. Report exact versions, role, action and console error. Temporary CSS success on Combat Log dev.3 does not certify these packaged builds. Retain dev.1 as rollback.

## Current horizontal-row regression: 14.0.0-dev.3

Previous candidate: FAIL, owner screenshot shows three buttons stacked at the far right. Install this candidate and paired Combat Log 14.0.0-dev.5 and refresh browser clients. Expect a single row spanning the Chat panel: Chat | Combat Log | Raised Hands. Buttons use equal-width cells, with no right-side stack, clipping or message overlap. Use the existing Display Location choices. Verify all three clicks, keyboard navigation, badges and return to native Chat input; check a narrow sidebar and popout. All layout cases remain NOT TESTED in the actual Foundry browser until the owner confirms them.

The local DOM fixture checks an explicit tablist that does not match native nav tag selectors; it does not calculate CSS layout. Shared CSS is parsed, and its import through each existing module stylesheet is validated.
