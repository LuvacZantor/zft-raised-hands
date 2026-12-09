# ZFT Raised Hands

December 9 continuation: delivered version remains `14.0.0-dev.3`; the embedded queue full-width correction is queued and unbuilt. See the [current handoff](docs/DEVELOPMENT-HANDOFF.md).

Development checkpoint: `develop-v14`, candidate `14.0.0-dev.3`. Start with [the December 7 checkpoint](docs/validation/checkpoint-2026-12-07.md) for source provenance, evidence and remaining live checks. Earlier build-time GitHub statements below describe the saved artifact before this checkpoint.

Current local candidate: 14.0.0-dev.3, Foundry 14.371. Adds independent client Display Location (Sidebar Tab or Within Chat; default Sidebar Tab, reload required). This normal client setting can be managed by the owner with BBMM. The current package is locally validated; live placement acceptance is pending.

Within Chat adds Raised Hands beside Chat and, when enabled there, Combat Log. Queue-count badges appear on the Raised Hands tab and main Chat icon while preserving native unread indication. The embedded view keeps the original queue, avatars, elapsed time, GM management and read-only player view. Existing toolbar/H controls, alerts, SocketLib permissions and Party HUD bridge are retained. Neither module requires the other; the paired updates share one optional Chat host.

Install the complete zft-raised-hands-v14.0.0-dev.3.zip and paired Combat Log dev.5 ZIP, restart only V14 and reload clients. Set Display Location independently under each module. Original world queue/settings are not migrated or reset. See [development handoff](docs/DEVELOPMENT-HANDOFF.md).

## Previous V14 acceptance: dev.1

**Initially ready for V14 testing — 14.0.0-dev.1.** The owner reported that the module is working in the V14 lab on December 2, 2026. The initial build passed all 21 local regression tests and is committed on `develop-v14`.

- V14 source checkpoint: [e412b9a](https://github.com/LuvacZantor/zft-raised-hands/commit/e412b9ac535159b827cdbd2654b1574def91ae2a).
- Evidence: [owner smoke-test checkpoint](docs/validation/2026-12-02-owner-smoke-test.md). This is initial owner-reported readiness; comprehensive GM/player, multi-GM and optional Party HUD acceptance has not been recorded.
- Development continues on `develop-v14`. `main` retains the V13 implementation; no stable V14 release or release tag has been published.


## Development standards

Zantor's Realms maintains its authoritative Foundry module development, validation, compatibility, and release policies in a centrally managed, private ZFT standards repository. New feature development is **Foundry V14-first**; the existing version numbers, supported environments, and release history documented here remain unchanged. This documentation notice does not imply V14 compatibility for a previously V13-only build.


ZFT Raised Hands is a system-agnostic Foundry VTT module that maintains an authoritative, persistent queue of users who have raised their hands.

## Version

14.0.0-dev.3 (local tab-row layout correction; dev.1 owner smoke-test history retained below)

## Foundry compatibility

- Target: Foundry VTT 14.371; V14 only. Initial owner-reported smoke test passed; detailed acceptance cases remain to be recorded.
- System agnostic; migration lab uses D&D5e 6.1.1 and Node 24.22.3.
- Requires SocketLib 1.1.4 or newer and a V14-compatible ZFT Tools build. Exact installed dependency versions were not enumerated in the owner smoke-test report.
- Optional Party HUD integration is preserved; an installed V14-compatible Party HUD version has not been confirmed.
- The original V13 1.4.3 implementation is preserved verbatim under `reference/v13-1.4.3/` and remains on GitHub. This package does not target V13.

See [V14 testing and installation](docs/V14-TESTING.md) and [conversion audit](docs/V14-AUDIT.md).

## Features

- Raise/Lower Hand action in ZFT Tools for GMs and players (under the shared player-interaction controls)
- Configurable Foundry keybinding (default: H)
- Persistent world-level ordered queue
- Native Raised Hands sidebar tab with live queue count badge for GMs and players
- Foundry user avatars displayed in the queue at compact chat-portrait size
- Full GM queue management directly inside the Foundry sidebar
- Player sidebar view is read-only; only GMs see Individual Clear, Clear Next, and Clear All controls
- Player-list raised-hand indicators
- Offline users remain in the queue until cleared
- Transient GM notification when a hand is raised
- Configurable GM alert sound with enable/disable, audio file picker, and volume
- Bundled default raised-hand chime
- Optional bidirectional Party HUD integration when `party-monitor-dock` is active
- No chat-card dependency
- No game-system dependency

## Queue behavior

The queue is the authoritative state. UI elements are rendered from the queue; they are not used to infer whether a user's hand is raised.

Each queue entry stores only:

```json
{
  "userId": "FoundryUserId",
  "raisedAt": 1790560212345
}
```

User names and online status are resolved live from Foundry's user collection.

## Party HUD integration

When Party HUD (`party-monitor-dock`) is active, ZFT Raised Hands automatically bridges Party HUD's built-in raised-hand Actor flag with the ZFT queue.

- Raising or lowering a hand from Party HUD updates the ZFT queue.
- Raising, lowering, or clearing a hand from ZFT updates Party HUD's built-in hand display.
- The ZFT queue timestamp is mirrored to Party HUD so Party HUD's displayed raise order remains aligned with the queue.
- Party HUD remains responsible for its own portrait animation and presentation.
- No Party HUD files are modified.
- The integration is optional and does nothing when Party HUD is inactive.
- Non-GM Party HUD updates are accepted only for that user's assigned character; GM updates may manage any mapped player.

ZFT Raised Hands remains the authoritative queue after initialization. On world load, an existing Party HUD raised-hand flag is adopted into an otherwise-unraised ZFT user entry so a visible hand is not lost; existing ZFT queue entries otherwise drive Party HUD state.

## Alert sound settings

Configure under **Game Settings → Configure Settings → Module Settings → ZFT Raised Hands**:

- Raised Hand Alert Sound
- Raised Hand Alert Sound File
- Raised Hand Alert Volume

The sound plays only on connected GM clients when a hand is newly raised. Lowering or clearing a hand does not play the alert.

## Installation

Copy the `zft-raised-hands` directory into your Foundry `Data/modules/` directory, with ZFT Tools and SocketLib enabled. Hard-refresh the browser after replacing files; reload the world if changed dependencies are not recognized.

## License

Copyright © 2026 Zantor's Realms, LLC. All rights reserved.

## v14.0.0-dev.1

- V14-only compatibility range with no untested `verified` claim.
- Retains native ApplicationV2 sidebar, shared toolbar ID/order, H keybinding, persistent queue/schema, yellow UI, avatars, alerts and settings.
- Uses V14 FilePathField for the audio picker and a synchronous keybinding callback.
- Validates SocketLib requesters at privileged handlers. Players may change only their own hand; queue-management operations require a GM sender.
- Routes all normal requests to the same elected GM used by the unchanged Party HUD bridge. Handles no-GM and failed requests without losing persistent queue state.
- Refreshes sidebar popouts and user status; scopes player indicators to the native player list.
- Preserves queue.mjs, party-hud.mjs, stylesheet, template, bundled sound and original V13 source bytes. No data migration.
- Includes regression tests and a deterministic complete manual-install ZIP recipe. The initial source checkpoint and owner smoke-test evidence are committed on `develop-v14`; no stable release or production deployment is implied.

## v1.4.3

- Built from the complete original v1.4.2 module, preserving the bidirectional Party HUD integration and its source file unchanged.
- Moved Raise/Lower Hand from Token Controls to shared ZFT Tools, visible to GMs and players.
- Placed Raised Hands after Chat Bubbles, before Cinematics transition actions in the shared toolbar ordering.
- Added ZFT Tools as a required module; SocketLib remains required and Party HUD remains optional.
- Existing queue, socket, sidebar, player list, keyboard shortcut, and Party HUD handling remain unchanged.

## v1.4.2

- Added optional bidirectional integration with Party HUD 3.2.2 (`party-monitor-dock`).
- Party HUD's built-in Raise Hand action now feeds the ZFT Raised Hands queue.
- ZFT raise/lower/clear actions now mirror to Party HUD's built-in `handRaised` Actor flag so Party HUD keeps its native hand animation.
- Queue timestamps are mirrored to Party HUD so hand-order numbering stays aligned.
- Existing Party HUD raised hands are reconciled into the queue on initialization instead of being discarded.
- Added defensive handling for ambiguous cases where multiple non-GM users share the same assigned Actor.
- Enforced the existing permission model when Party HUD changes originate from a non-GM user.
- Kept Party HUD as an optional integration with no hard dependency and no modification of Party HUD files.

## v1.4.1

- Added each Foundry user's current avatar to Raised Hands queue entries.
- Uses a compact 36px portrait treatment intended to match the visual scale of Foundry chat portraits.
- Avatar is resolved live from the User document and is not stored in the queue.
- Applies to both GM and read-only player sidebar views.

## v1.4.0

- Made the native Raised Hands sidebar tab visible to non-GM users.
- Player view is read-only and shows the same live queue, order, elapsed time, online status, and badge count.
- Hidden all queue-management controls from non-GM users.
- Preserved GM-only socket authorization for all clear operations.
- Players still raise or lower only their own hand from Token Controls.

## v1.3.0

- Removed raised-hand chat cards because the native sidebar tab and queue-count badge provide persistent visibility and direct management.
- Added a configurable GM alert sound for newly raised hands.
- Added a bundled default chime.
- Added settings for sound enable/disable, audio-file selection, and volume.

## v1.2.2

- Replaced the simulated sidebar overlay with a native Foundry V13 sidebar tab.
- Raised Hands now swaps normally with Chat, Actors, Scenes, and other sidebar tabs.
- Yellow hand tab is positioned immediately after Chat and shows a badge only when hands are raised.

## v14.0.0-dev.2

- Independent client Display Location, default Sidebar Tab, optional Within Chat and reload required.
- Shared Chat row, lazy embedded queue, count badges on the inner Raised Hands tab and main Chat icon. Native unread indicator is preserved.
- Same queue, permission checks, alerts, keybinding and integrations. Original reference files and unchanged persistence/socket/Party HUD source preserved.
- No GitHub writes, release, deployment or world mutation by the build. Live acceptance for the new placement remains pending.

## Current tab-row layout correction

The switcher is an owned div with role tablist, avoiding native Chat nav selectors. An explicit full-width grid places Chat, Combat Log and Raised Hands in one horizontal row with equal-width cells. Native message rows and input stay below. Shared styles are imported through the established module stylesheet path, so a newly added manifest stylesheet entry is not needed to load them. Each original stylesheet body is preserved.

Install this complete package together with Combat Log 14.0.0-dev.5, then reload browser clients. Keep existing Display Location choices. Candidate layout remains pending live acceptance; local fixtures do not compute browser layout.
