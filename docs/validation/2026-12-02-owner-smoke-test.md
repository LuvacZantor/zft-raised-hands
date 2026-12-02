# Raised Hands V14 owner smoke-test checkpoint

Date: 2026-12-02 (America/New_York).

- Module: zft-raised-hands 14.0.0-dev.1.
- Source baseline: main/develop-v14 at 84e83e465de8c5b89c096bd1ae7d1c42941021cd; original V13 1.4.3 preserved verbatim.
- Delivered test artifact: zft-raised-hands-v14.0.0-dev.1.zip, SHA-256 c287e6ad7585bb648a7a866af6b963617d3069e8e4e54f00e2066266d7a18a31.
- Local checks: 21/21 regression tests passed from a clean archive extraction; 13 JavaScript syntax checks, 5 JSON checks, 33 relative import checks, 13 protected original-file hashes, ZIP CRC/structure and source-to-archive equality passed. See the companion build report, captured when the artifact was built.
- Owner feedback: “for now, raise hands. Looks like it's working fine.” The owner requested committing this tested build to the correct repository branch.
- Evidence scope: owner-reported successful smoke test. Individual RH-01 through RH-11 results, exact installed ZFT Tools version, world and client roles were not enumerated. Do not infer comprehensive GM/player, multi-GM or Party HUD acceptance.
- Intended lab target: Foundry 14.371, D&D5e 6.1.1, SocketLib 1.1.4, separate V14 ZFT Tools build. This records the intended environment, not an independently observed live inventory.
- Checkpoint operation: commit the delivered source, preservation reference, tests, build recipe, audit/testing documents and this owner feedback to the existing develop-v14 branch. Keep 14.0.0-dev.1 and its tested runtime bytes unchanged. No merge, tag or release, and no server deployment.
- The earlier audit/testing documents and machine report remain the historical build-time evidence. Their “live acceptance pending” and “no GitHub writes” statements describe the state at artifact creation, before this checkpoint.
- Next: preserve the accepted smoke-test build. Revisit only scoped failures or untested acceptance cases. Owner selected Combat Log as the next candidate; Feature Automation is deferred until suitable characters exist, and CPR Compat is skipped pending a V14 need decision. No change to other repositories is authorized by this checkpoint.
