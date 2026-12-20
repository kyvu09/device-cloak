#!/system/bin/sh
# Device Cloak KSU v1.1.0 - Clean Uninstaller (uninstall.sh)

CONFIG_DIR="/data/adb/device_cloak"
BACKUP_DIR="$CONFIG_DIR/backup"
RT_TMPFS="/dev/.cloak_rt"

# Unmount any runtime bind mounts cleanly
umount /proc/cpuinfo >/dev/null 2>&1
umount /system/build.prop >/dev/null 2>&1
for _f in machine family serial_number; do
  umount "/sys/devices/soc0/$_f" >/dev/null 2>&1
done
rm -rf "$RT_TMPFS" 2>/dev/null

# Restore backed-up Settings values
if [ -f "$BACKUP_DIR/orig_android_id" ]; then
  ORIG_AID="$(cat "$BACKUP_DIR/orig_android_id" 2>/dev/null)"
  if [ -n "$ORIG_AID" ] && [ "$ORIG_AID" != "null" ]; then
    settings put secure android_id "$ORIG_AID" >/dev/null 2>&1
  fi
fi

if [ -f "$BACKUP_DIR/orig_device_name" ]; then
  ORIG_DN="$(cat "$BACKUP_DIR/orig_device_name" 2>/dev/null)"
  if [ -n "$ORIG_DN" ] && [ "$ORIG_DN" != "null" ]; then
    settings put global device_name "$ORIG_DN" >/dev/null 2>&1
  fi
fi

if [ -f "$BACKUP_DIR/orig_bluetooth_name" ]; then
  ORIG_BT="$(cat "$BACKUP_DIR/orig_bluetooth_name" 2>/dev/null)"
  if [ -n "$ORIG_BT" ] && [ "$ORIG_BT" != "null" ]; then
    settings put secure bluetooth_name "$ORIG_BT" >/dev/null 2>&1
  fi
fi

# Restore original settings_ssaid.xml if backed up
SSAID_PATH="/data/system/users/0/settings_ssaid.xml"
if [ -f "$BACKUP_DIR/settings_ssaid.xml.orig" ] && [ -f "$SSAID_PATH" ]; then
  cp -f "$BACKUP_DIR/settings_ssaid.xml.orig" "$SSAID_PATH" 2>/dev/null
  chown system:system "$SSAID_PATH" 2>/dev/null
  chmod 0600 "$SSAID_PATH" 2>/dev/null
  chcon u:object_r:system_data_file:s0 "$SSAID_PATH" 2>/dev/null
fi

rm -rf "$CONFIG_DIR" 2>/dev/null
exit 0
