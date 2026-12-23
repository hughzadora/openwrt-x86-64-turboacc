# Install and Recovery Guidance

This project targets generic x86-64 systems. The exact install method depends on the system firmware, boot mode, storage device, and existing operating system.

## Before writing an image

1. Confirm the machine is x86-64 and that the selected image matches the system's BIOS or EFI boot mode.
2. Back up data from the target storage device. Writing a combined image replaces partition and filesystem contents.
3. Keep a known-good recovery path, such as a separate boot device or removable storage with the previous system image.
4. Verify the selected artifact against `build/out-main/SHA256SUMS.txt`.
5. Identify the destination disk carefully. Never infer it from a guessed device name.

## First boot

Use the machine's firmware boot menu to select the image or installation media appropriate to its boot mode. Verify console access and network interfaces before relying on the system remotely. Configure credentials and firewall policy before exposing management services to an untrusted network.

## Update and rollback

OpenWrt x86 images and upgrade procedures depend on the installed layout and release. Follow the relevant upstream OpenWrt x86 installation and sysupgrade documentation for the actual system. Keep a backup of configuration and the previous known-good image. If the new image fails to boot, restore using the machine's firmware boot menu or the recovery media prepared before writing it.

This repository's build and release checks do not test a physical machine. Do not treat a published image as hardware-accepted without a successful boot, network check, update check, and recovery check on the intended system.
