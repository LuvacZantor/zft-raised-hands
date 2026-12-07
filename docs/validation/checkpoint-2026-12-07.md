# Development checkpoint, December 7, 2026

Repository: LuvacZantor/zft-raised-hands
Branch: develop-v14
Candidate: 14.0.0-dev.3
Inspected parent: b2c05051e95be7d2af6a901a23b1c20efe17ee77
Target: Foundry 14.371; migration lab D&D5e 6.1.1.

Independent client Sidebar/Within Chat setting; shared tab row and live hand-count badges; preserved queue, socket authorization, toolbar/keybinding and Party HUD.

Source checkpoint preserves the delivered candidate's executable source, settings, protected original implementations and required assets. Repository navigation and this dated checkpoint note are additional documentation. No runtime or user data changed during checkpoint preparation. Existing unrelated remote files and historical artifacts are retained.

Validation: 31/31 source tests and 31/31 extracted-package tests passed during the delivered build. Latest complete ZIP SHA-256: dc213c9b9ac01001f3aaf9d4d3d49dba662ca33e439117ddfa13a74b750d4d6a. The ZIP was delivered separately; this commit stores source and evidence rather than publishing a release. See 14.0.0-dev.3.build-report.json.

Live acceptance remains pending for the current candidate. Combat Log dev.4/Raised Hands dev.2 had unclickable/stacked-button feedback; the latest dev.5/dev.3 pair isolates the tablist and imports styling through the established stylesheet paths. The owner's late console sample showed display:block, width about 110px and no direct chat-tabs stylesheet. That sample established that tab styling was not being applied, but did not establish the installed build at capture time. No claim of final live layout acceptance is made. Round Initiative dev.2's quiet journal creation likewise needs its new-encounter live test. The later empty-history screenshot was explicitly withdrawn by the owner.

Resume from this branch's actual GitHub HEAD, then the module handoff and acceptance instructions. Keep V13 production isolated. Preserve original source, IDs, flags, world queue/history, permissions and settings. Use Begin Round & Protect to create initiative snapshots; advancing Foundry rounds alone does not create them.

This is a development source checkpoint only. No main merge, tag, GitHub Release, deployment, production cutover or ZRI tracker update is part of this operation. Future GitHub writes still require task-specific authorization.
