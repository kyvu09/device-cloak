# Device Cloak KSU

Device Cloak KSU is an Android 8+ root module for changing the device identity exposed to the system and applications. It combines KernelSU/Magisk resetprop-based spoofing with an optional Zygisk Next/ReZygisk native `android.os.Build` hook and an offline KernelSU WebUI.

Version: **v2.0.1**  
Module ID: **device_cloak_ksu**  
Author: **kyvu09**

> Use this module only on devices and software you own or are authorized to test. Spoofed identities can break banking apps, Google Play services, OEM services, backups, DRM, and device-account verification. Device identity spoofing may violate some apps' terms or local laws. Back up your device first and do not enable it where it is prohibited.

## Features

- Two-stage boot identity application:
  - `late_only`: apply properties after boot; recommended for HyperOS and Android 16
  - `early_safe`: reduced early boot properties plus late application
  - `early_full`: legacy AOSP-style early application
- Native Zygisk Next/ReZygisk hook for `android.os.Build.*`, `Build.VERSION.*`, hardware, SoC, and serial values
- Resetprop spoofing across product, build, vendor, ODM, system, bootloader, attestation, and carrier properties
- Randomizable serial, Android ID, hostname, Bluetooth/device name, and Wi-Fi MAC
- Per-app SSAID rotation with support for plain XML and Android 12+ ABX settings files
- `/proc/cpuinfo` and `/sys/devices/soc0/*` bind-mount cloaking when SELinux permits it
- Optional `/system/build.prop` bind-mount cloaking
- Live profile switching and live application through the WebUI
- Automatic anti-bootloop watchdog with progressive boot-mode downgrade and safe-mode disable
- Original identity backup and one-click restoration

## Requirements

- ARM64 (`arm64-v8a`) device
- Android 8.0/API 26 or newer
- One of:
  - KernelSU
  - APatch
  - Magisk 20.4 or newer
- Zygisk Next/ReZygisk/NeoZygisk is optional for resetprop-only operation
- Zygisk-compatible installation is required for the native per-app `Build.*` hook

KernelSU's WebUI is the recommended interface. The WebUI is self-contained and does not require network access.

## Installation

1. Make a complete device backup.
2. Install `device_cloak_ksu-v2.0.1.zip` with KernelSU, APatch, or Magisk.
3. Reboot once to initialize configuration and boot stages.
4. Open the module in your root manager and use its WebUI.

The installer creates `/data/adb/device_cloak` and backs up original identity values on first initialization. It defaults to:

```text
Profile: s24_ultra
Boot mode: late_only
Spoofing: enabled
Zygisk hook: enabled
Wi-Fi MAC spoofing: disabled
```

For a first boot, `late_only` is the safest choice, especially on HyperOS or Android 16.

## Built-in Profiles

The following profiles are included:

- Samsung Galaxy S24 Ultra
- Google Pixel 9 Pro / Pixel 9 Pro XL
- OnePlus 12
- ASUS ROG Phone 8 Pro
- Xiaomi 14 Ultra
- Xiaomi 15T
- Sony Xperia 1 VI
- Custom profile

The profile files are stored in [profiles/](./profiles). The custom profile can be edited in the WebUI and is persisted by `cloakctl`.

## WebUI

Open the module WebUI in KernelSU or APatch. The interface provides:

- Built-in and custom profile selection
- One-tap random identity generation
- Direct live application
- Boot mode and spoofing-layer controls
- Carrier, device name, serial, Android ID, hostname, and MAC controls
- Custom profile cloning and editing
- Live system inspection
- Activity log viewing
- Original identity restoration

The WebUI calls `/data/adb/modules/device_cloak_ksu/bin/cloakctl` through the root-manager bridge. Browser preview mode displays demo data only and cannot change the device.

## CLI

`cloakctl` can be called from a root shell:

```sh
su
sh /data/adb/modules/device_cloak_ksu/bin/cloakctl status
```

Common commands:

```sh
# Show state and live properties
cloakctl status

# Export state as JSON
cloakctl dump-json

# Select a profile
cloakctl set-profile s24_ultra

# Select a profile and regenerate its serial, hostname, MAC, and names
cloakctl set-profile pixel_9_pro --regen-ids

# Generate one random identity value
cloakctl gen-id serial
cloakctl gen-id android_id
cloakctl gen-id hostname
cloakctl gen-id mac
cloakctl gen-id all

# Randomize identity and switch to another built-in profile
cloakctl randomize-all --switch-profile

# Apply the current configuration immediately
cloakctl apply-live

# Queue per-app SSAID rotation for the next reboot
cloakctl queue-ssaid

# View or clear the module log
cloakctl get-logs
cloakctl clear-logs

# Disable spoofing and restore backed-up identity values
cloakctl restore-original

# Reboot through the module
cloakctl reboot
```

Run `cloakctl` without arguments to print its full usage line.

## Configuration

Runtime state is stored under `/data/adb/device_cloak`:

```text
/data/adb/device_cloak/config.conf     Main module configuration
/data/adb/device_cloak/identity.conf  Generated serial and identity values
/data/adb/device_cloak/custom.conf    Saved custom profile
/data/adb/device_cloak/backup/        Original value backups
/data/adb/device_cloak/runtime/       Temporary runtime state
/data/adb/device_cloak/cloak.log      Module activity log
```

Boot failure state is tracked by the watchdog. After repeated incomplete boots, the module first downgrades the boot mode and then disables itself as a safety measure.

## Updating

1. Install the new module package over the existing module.
2. Reboot.
3. Review the profile and boot mode in the WebUI after migration.

Configuration and original identity backups are preserved by the installer when it creates or updates `/data/adb/device_cloak`.

## Uninstalling

Uninstall the module from KernelSU, APatch, or Magisk. The uninstall script attempts to:

- Restore the backed-up Android ID
- Restore the backed-up device and Bluetooth names
- Restore the backed-up `settings_ssaid.xml`
- Remove runtime bind-mount state
- Remove `/data/adb/device_cloak`

A reboot is recommended after uninstalling.

## Troubleshooting

### The module is disabled after repeated boot failures

Remove `/data/adb/modules/device_cloak_ksu/disable` only after verifying the device and configuration are otherwise healthy. Set `BOOT_MODE=late_only` before rebooting, and verify that spoofing layers are not conflicting with OEM services.

### Zygisk status is missing

Install Zygisk Next, ReZygisk, or NeoZygisk and enable the module in the Zygisk module/app list. Resetprop mode remains available without Zygisk.

### Wi-Fi MAC did not change

Some kernels or Wi-Fi drivers reject MAC changes. The module will log a warning and keep the interface online.

### Apps still see the original values

- Reopen the app after applying a live profile change.
- Set `ZYGISK_ENABLED=1` for native app-level `Build.*` spoofing.
- Reboot after SSAID rotation or boot-mode changes.
- Confirm that Play Integrity or OEM enforcement services are not caching an earlier value.

### Restore original values

Use **Khôi phục toàn bộ thông số gốc** in the WebUI or run:

```sh
su
sh /data/adb/modules/device_cloak_ksu/bin/cloakctl restore-original
```

Then reboot to complete cleanup.

## File Layout

```text
bin/cloakctl         Main configuration, boot, identity, and CLI implementation
profiles/*.conf      Built-in and custom device profile definitions
webroot/             Offline KernelSU WebUI
zygisk/              ARM64 Zygisk native library
customize.sh         Installer setup
post-fs-data.sh      Early boot entry point
service.sh           Late boot entry point
action.sh            Root-manager quick randomizer action
uninstall.sh         Restoration and cleanup entry point
```

## Disclaimer

This project is provided as-is, without warranty. Identity spoofing can cause lockouts or data loss and may interfere with system and security features. Test only on non-production devices where permitted, and use the restore/uninstall controls before sending the device for warranty or critical service.