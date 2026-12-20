#!/system/bin/sh
# Device Cloak KSU v2.0.0 - Hybrid KernelSU + Zygisk Next Installer (customize.sh)

SKIPUNZIP=0

CONFIG_DIR="/data/adb/device_cloak"
BACKUP_DIR="$CONFIG_DIR/backup"
RUNTIME_DIR="$CONFIG_DIR/runtime"

ui_print "========================================"
ui_print "  Device Cloak KSU v2.0.0 (Hybrid KSU)  "
ui_print "========================================"

if [ "$KSU" = "true" ]; then
  ui_print "- Root Manager : KernelSU (ver: ${KSU_VER:-unknown}, code: ${KSU_VER_CODE:-unknown})"
elif [ "$APATCH" = "true" ]; then
  ui_print "- Root Manager : APatch (ver: ${APATCH_VER:-unknown})"
elif [ -n "$MAGISK_VER" ]; then
  ui_print "- Root Manager : Magisk ($MAGISK_VER)"
else
  ui_print "- Root Manager : Generic / Unknown"
fi

API_LEVEL="$(getprop ro.build.version.sdk)"
ROM_MIUI="$(getprop ro.miui.ui.version.name)"
ui_print "- Android SDK  : ${API_LEVEL:-unknown}"
[ -n "$ROM_MIUI" ] && ui_print "- OEM ROM      : HyperOS / MIUI ($ROM_MIUI) detected"

if [ -n "$API_LEVEL" ] && [ "$API_LEVEL" -lt 26 ] 2>/dev/null; then
  abort "! Android 8.0 (API 26) or newer is required."
fi

# Clean any legacy system/ overlay directory or stale disable flag
rm -rf "$MODPATH/system" 2>/dev/null
rm -rf "/data/adb/modules/device_cloak_ksu/system" 2>/dev/null
rm -f "/data/adb/modules/device_cloak_ksu/disable" 2>/dev/null

# Set proper permissions
ui_print "- Setting executable permissions..."
set_perm_recursive "$MODPATH" 0 0 0755 0644
set_perm "$MODPATH/post-fs-data.sh" 0 0 0755
set_perm "$MODPATH/service.sh" 0 0 0755
set_perm "$MODPATH/action.sh" 0 0 0755
set_perm "$MODPATH/uninstall.sh" 0 0 0755
set_perm "$MODPATH/bin/cloakctl" 0 0 0755
[ -f "$MODPATH/zygisk/arm64-v8a.so" ] && set_perm "$MODPATH/zygisk/arm64-v8a.so" 0 0 0755

# Detect Zygisk Next / ReZygisk
if [ -d "/data/adb/modules/zygisksu" ] || [ -d "/data/adb/modules/rezygisk" ] || [ -d "/data/adb/modules/neozygisk" ]; then
  ui_print "- Zygisk Engine: Detected! Native Build.* per-app hook active."
else
  ui_print "- Zygisk Engine: Not detected (Pure KernelSU resetprop mode)."
fi

mkdir -p "$CONFIG_DIR" "$BACKUP_DIR" "$RUNTIME_DIR"
chmod 0700 "$CONFIG_DIR"

export MODDIR="$MODPATH"

ui_print "- Backing up original device identity (one-time)..."
sh "$MODPATH/bin/cloakctl" backup-original >/dev/null 2>&1

ui_print "- Initializing / migrating configuration to v2.0.0..."
sh "$MODPATH/bin/cloakctl" init-config >/dev/null 2>&1

echo "0" > "$CONFIG_DIR/boot_fail_count"

ACTIVE_PROFILE="$(sh "$MODPATH/bin/cloakctl" get-config PROFILE 2>/dev/null)"
BOOT_MODE="$(sh "$MODPATH/bin/cloakctl" get-config BOOT_MODE 2>/dev/null)"
ui_print "- Active Profile: ${ACTIVE_PROFILE:-s24_ultra}"
ui_print "- Boot Mode     : ${BOOT_MODE:-late_only} + Zygisk Native Hook"
ui_print ""
ui_print "----------------------------------------"
ui_print " Installation Complete! (v2.0.0 Hybrid)"
ui_print " * Reboot once to load Zygisk module."
ui_print " * Afterwards, switching devices in"
ui_print "   WebUI + Apply Live works INSTANTLY"
ui_print "   for newly opened apps!"
ui_print "----------------------------------------"
