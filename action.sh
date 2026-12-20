#!/system/bin/sh
# Device Cloak KSU v1.1.0 - KernelSU Manager Action Button (action.sh)
# 1-Tap Full Device Identity Randomizer

MODDIR="$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)"
export MODDIR

CLOAKCTL="$MODDIR/bin/cloakctl"

echo "========================================"
echo "  Device Cloak KSU - Quick Randomizer   "
echo "========================================"
echo ""

if [ ! -f "$CLOAKCTL" ]; then
  echo "[!] Error: cloakctl not found at $CLOAKCTL"
  exit 1
fi

sh "$CLOAKCTL" randomize-all --switch-profile

echo ""
echo "----------------------------------------"
echo " New device identity applied & staged!"
echo " - Live props & IDs updated immediately"
echo " - Per-app SSAID rotation queued"
echo " - Reboot for full Zygote Build.* sync"
echo "----------------------------------------"
exit 0
