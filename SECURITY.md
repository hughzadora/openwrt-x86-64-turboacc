# Security Policy

This repository builds firmware from OpenWrt and third-party inputs. Security fixes for upstream components are owned by their respective upstream projects; this repository's downstream build configuration can also introduce defects.

## Supported versions

Security reports should identify the exact repository revision and OpenWrt source revision from the build manifest. The project supports the single OpenWrt 25.12 stable channel pinned by `patches/VERIFIED_COMMIT`. Review later stable security releases and update that lock deliberately.

## Reporting vulnerabilities

For a non-public vulnerability affecting this repository, use GitHub Security Advisories for the repository. Include the affected commit, build manifest when available, relevant configuration, and reproduction steps. Do not include credentials, private keys, or private network inventories in a report.

For vulnerabilities in OpenWrt or third-party packages, also follow the affected upstream project's reporting process. Publicly known issues and fixes may be discussed in public issues or pull requests.
