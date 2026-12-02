# ZFT Raised Hands V14 conversion audit

Date: 2026-12-02, America/New_York. Build: 14.0.0-dev.1. Evidence: locally validated, live acceptance pending. No GitHub or server writes.

## Verified baseline

Repository: `LuvacZantor/zft-raised-hands`. Both observed branches, `main` and `develop-v14`, point to `84e83e465de8c5b89c096bd1ae7d1c42941021cd`. That HEAD is an October 18 standards-reference documentation update. The last source-changing commit is `528040f7502bd0d242d40830b79f7a0be89ace22`, 1.4.3. The branch name does not establish V14 support: both manifests explicitly target V13 only.

The complete original tree contains 13 files, 106,781 bytes, six ES modules, one stylesheet, one Handlebars template, one translation file and one 63,548-byte WAV asset. There is no repository test suite, separate status page, handoff, build script, mutable pack or module-owned database. The README owns the small module's source overview. Release tags observed: v1.4.1, v1.4.2 and v1.4.3, without attached binary assets. Actual installed Raised Hands version, currently enabled profile and world state are not confirmed by repository inspection.

Every original file was retrieved at the immutable HEAD and its Git blob identity checked. SHA-256 values are recorded in [reference provenance](../reference/v13-provenance.json). The complete source is retained verbatim under `reference/v13-1.4.3/`, including original documentation and manifest. Those are historical references, not current instructions or active runtime files. The original repository history is unchanged.

## Runtime and persistence contracts

| Area | Owner and preservation |
| --- | --- |
| Entry and dependencies | `scripts/zft-raised-hands.mjs` imports constants, queue, sockets, UI and optional Party HUD bridge; no import cycle |
| Queue | Same hidden world setting `zft-raised-hands.queue`, same `{entries:[{userId,raisedAt}]}` schema, same ordering and serialization code; offline users retained |
| Settings | Same `alertSoundEnabled`, `alertSoundPath`, `alertSoundVolume` names, world scope and defaults; stored path remains a string |
| Controls | Same `zft-tools.collectTools` hook, `zft-raised-hand` tool ID, order 30, GM/player visibility and `toggle-hand` binding ID, default H |
| Sidebar | Same native ApplicationV2/Handlebars sidebar, `zftRaisedHands` ID, insertion after Chat, GM actions, read-only player view, avatars, elapsed timer and badge |
| Sockets | Same registered `setHandState`, `clearNext`, `clearAll`, `notifyRaised` names and serializable payload structure; requester validation added |
| Optional Party HUD | `party-monitor-dock` Actor `handRaised` flag and existing reconciliation, unique assignment and echo suppression logic preserved byte-for-byte |
| Assets and presentation | Template, yellow stylesheet and WAV preserved byte-for-byte; no restyling or runtime path changes |

The runtime graph is entry → UI/queue/socket/Party HUD/constants; UI → queue/socket/constants; Party HUD → queue/socket/constants; socket → queue/constants; queue → constants. No dynamic external fetch or compendium is present. Runtime resources are explicitly referenced in the manifest or constant/template declarations. Public ES module exports remain available. No global module API is removed. No Actor/Item data changes except existing optional Party HUD hand-flag synchronization are introduced.

## Minimal conversion and defects addressed

1. V14-only version/manifest, minimum 14.371, maximum 14, without an untested `verified` field. SocketLib minimum 1.1.4. Retain system independence and existing required ZFT Tools relationship.
2. Retain native sidebar API after comparison with V14 documentation. Make player visibility explicit; refresh an open popout as well as the docked tab.
3. Replace the legacy audio setting picker option with V14 `FilePathField(categories:["AUDIO"])`, keeping the same saved string and fallback sound. Consume H synchronously per the V14 keybinding contract.
4. The original socket handlers checked only whether the receiving client was GM. Validate SocketLib's actual requester context: players can modify only their own hand, player timestamps are ignored, and only GM requesters can clear or broadcast alerts. Missing sender context and malformed state payloads fail closed.
5. SocketLib 1.1.4 `executeAsGM` executes locally for a GM caller. That permits multiple GMs to use separate read/modify/write chains. Send requests with `executeAsUser` to the same deterministic active GM chosen by the unchanged Party HUD bridge, and reject mutation handlers on other GM clients. Requests without a GM or with transport failures return false and warn, without replaying state changes automatically.
6. Scope user-list indicators to the actual Players application so queue rows sharing `data-user-id` cannot capture them. Refresh user status on user update/connect events, catch render/audio promise failures, and make socket initialization idempotent with a ready-time retry.

Changed existing files: `module.json`, `scripts/constants.mjs`, `scripts/socket.mjs`, `scripts/ui.mjs`, `scripts/zft-raised-hands.mjs`, `lang/en.json`, `README.md`. Added: this audit, V14 test instructions, regression suite, deterministic build recipe and protected original-source copy/provenance. No original runtime file was moved or removed. No cleanup or packaging optimization is included.

## Validation and remaining gates

The 21-case Node suite covers unchanged queue parsing/order/idempotence, concurrent raises, GM/client and privileged handler permissions, sender identity and timestamp checks, shared authority and disconnect election, no-GM behavior, notification sender permission, sidebar registration/neighbor preservation/player context, popout refresh, inactive/ambiguous Party HUD, synchronous keybinding/settings and exact preserved bytes. Build recipe verifies JSON, JavaScript syntax, relative import resources, manifest assets, translations, WAV structure, protected hashes, ZIP CRC, wrapper structure, extracted file hashes and runs the same regression suite against the extracted archive.

The machine-readable build report is delivered beside the ZIP with exact file classifications, hashes, sizes and test output. All source/test/reference files are included. There is no source-only exclusion requiring a new inclusion-policy decision. Largest original file is the sound; no large presentation bundle or third-party runtime is added. Existing CSS has 7 `!important` declarations, all targeting module-specific color treatment; its four custom properties remain historically scoped to `:root`. No CSS consolidation or global redesign is attempted.

Pending live gates: the exact V14 ZFT Tools artifact and its integration; Foundry 14.371 registration/rendering, native settings picker, player and GM clients, concurrent sockets, reconnect/GM handoff, sound, light/dark themes, zoom, and a compatible Party HUD version if that integration is enabled. The public V14 API documentation identifies 14.370, so it supports API review but does not substitute for 14.371 runtime acceptance. No installed server source or live world was available for direct testing in this task. A local browser CSS parse could not run because the installed Chromium launcher has no browser binary, and no standalone CSS/Handlebars parser is installed. The stylesheet and template were hash-verified unchanged; native rendering remains a live acceptance case.

No schema migration is included; rollback behavior and tests are in [V14 testing](V14-TESTING.md). Historical V13 1.4.3 remains the V13 source fallback, not a compatible V14 rollback package. The remote module branches and ZRI migration tracker remain unchanged; their current status must not be read as acceptance of this local build. Next action: install the V14 Tools test build and this ZIP in the isolated V14 lab, run RH-01 through RH-11, then collect scoped corrections or request a separately authorized source checkpoint. No remote checkpoint, merge, tag or release is authorized by this conversion request.

## Primary references

- [Pinned original source](https://github.com/LuvacZantor/zft-raised-hands/tree/84e83e465de8c5b89c096bd1ae7d1c42941021cd)
- [ZFT Tools integration baseline](https://github.com/LuvacZantor/zft-tools/blob/117fe21f8bde558287d57e9d6663e53eaf0ff8a7/scripts/main.js)
- [SocketLib 1.1.4 requester context and local-GM execution](https://github.com/farling42/foundryvtt-socketlib/blob/v1.1.4/src/socketlib.js)
- [V14 sidebar](https://foundryvtt.com/api/v14/classes/foundry.applications.sidebar.Sidebar.html) and [sidebar descriptor](https://foundryvtt.com/api/v14/interfaces/foundry.SidebarTabDescriptor.html)
- [V14 keybinding contract](https://foundryvtt.com/api/v14/interfaces/foundry.types.KeybindingActionConfig.html)
- [V14 SceneControls render options](https://foundryvtt.com/api/v14/interfaces/foundry._SceneControlsRenderOptions.html)
- [V14 settings types](https://foundryvtt.com/api/v14/interfaces/foundry.types.SettingConfig.html) and [FilePathField](https://foundryvtt.com/api/v14/classes/foundry.data.fields.FilePathField.html)
