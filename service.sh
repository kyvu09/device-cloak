#!/system/bin/sh
# Device Cloak KSU v1.1.0 - Late Boot Stage (service.sh)
# Waits for sys.boot_completed=1, resets watchdog, then applies full multi-partition cloak.

MODDIR="$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)"
export MODDIR

CLOAKCTL="$MODDIR/bin/cloakctl"
[ -f "$CLOAKCTL" ] || exit 0

sh "$CLOAKCTL" boot-late
exit 0
