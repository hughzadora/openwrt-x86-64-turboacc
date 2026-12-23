# Delivery Metrics and Evidence

For each substantive delivery, record the actual evidence in its pull request or other owning delivery record. Do not create a separate tracker for routine work.

| Field | Record |
| --- | --- |
| Candidate | Exact repository commit SHA and, for builds, OpenWrt upstream SHA |
| Accepted features | User-visible behavior included in the candidate |
| Elapsed time | Start-to-delivery duration, if tracked by the owning work item |
| Retries and rework | Attempts, cause, and material corrections |
| Owner interventions | Decisions or authorization supplied by the Owner |
| Required checks | Checks required by the project contract |
| Passed checks | Exact commands and observed results |
| Limitations | Unavailable or skipped checks and what they leave unverified |
| Maintenance burden | New ongoing steps, external inputs, or support obligations |

Do not infer physical acceptance from a green build. Record target-system boot, networking, upgrade, and recovery evidence separately when those checks are performed.
