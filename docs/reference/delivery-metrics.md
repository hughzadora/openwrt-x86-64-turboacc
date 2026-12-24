# Delivery metrics and evidence

Record actual metrics with each substantive delivery in its owning Issue or PR. The machine-validated shape is `DeliveryMetricsSchema` in `@rill/standard`; this guide explains what each field means.

| Field                                          | Record                                                              |
| ---------------------------------------------- | ------------------------------------------------------------------- |
| `startedAt`, `completedAt`, `elapsedMinutes`   | UTC start and completion timestamps and elapsed minutes             |
| `ownerInterventions`                           | Owner decisions or exceptional authorizations used                  |
| `retryCount`, `reworkCount`                    | Material retries and corrections, with cause in the delivery record |
| `qualityChecks.required/passed/failed/skipped` | Exact required gate counts; skipped checks never count as passed    |
| `acceptedFeatures`                             | Accepted user-visible outcomes                                      |
| `maintenanceBurden`                            | `low`, `medium`, `high` or `unknown`, with rationale in the record  |

For firmware, also record exact repository and OpenWrt SHAs, hosted CI run, artifact checksums and limitations. A green build does not prove boot, networking, upgrade or recovery on hardware; record those separately when performed.
