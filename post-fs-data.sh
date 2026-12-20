#!/system/bin/sh
# Device Cloak KSU v1.1.0 - Early Boot Stage (post-fs-data.sh)
# Safe, fast, zero-OverlayFS early boot with self-healing anti-bootloop watchdog.

MODDIR="$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)"
export MODDIR

CLOAKCTL="$MODDIR/bin/cloakctl"
[ -f "$CLOAKCTL" ] || exit 0

sh "$CLOAKCTL" boot-early
exit 0
