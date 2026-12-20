/* Device Cloak KSU - KernelSU Native WebUI Controller */
(() => {
  'use strict';

  const CLOAKCTL = '/data/adb/modules/device_cloak_ksu/bin/cloakctl';
  let state = null;
  let clonedExtras = {};
  let needsReboot = false;
  let isKsuEnv = typeof window.ksu !== 'undefined' && typeof window.ksu.exec === 'function';

  // ---------------- KernelSU Bridge ----------------
  function ksuExec(cmd) {
    return new Promise((resolve, reject) => {
      if (!isKsuEnv) {
        reject(new Error('Không phát hiện KernelSU WebUI API (chế độ xem trước).'));
        return;
      }
      const cbName = '__dc_cb_' + Date.now() + '_' + Math.floor(Math.random() * 1e6);
      window[cbName] = (errno, stdout, stderr) => {
        try {
          delete window[cbName];
        } catch (_) {
          window[cbName] = undefined;
        }
        resolve({
          errno: Number(errno),
          stdout: stdout || '',
          stderr: stderr || '',
        });
      };
      try {
        window.ksu.exec(cmd, '{}', cbName);
      } catch (err) {
        delete window[cbName];
        reject(err);
      }
    });
  }

  function shQuote(str) {
    return "'" + String(str == null ? '' : str).replace(/'/g, "'\\''") + "'";
  }

  function toBase64Utf8(str) {
    const bytes = new TextEncoder().encode(str);
    let bin = '';
    for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    return btoa(bin);
  }

  async function runCloak(args) {
    const cmd = 'sh ' + CLOAKCTL + ' ' + args;
    const res = await ksuExec(cmd);
    if (res.errno !== 0) {
      throw new Error((res.stderr || res.stdout || ('Exit code ' + res.errno)).trim());
    }
    return res.stdout.trim();
  }

  // ---------------- UI Helpers ----------------
  const $ = (sel) => document.querySelector(sel);
  const $$ = (sel) => Array.from(document.querySelectorAll(sel));

  let toastTimer = null;
  function showToast(msg) {
    if (isKsuEnv && typeof window.ksu.toast === 'function') {
      try { window.ksu.toast(msg); } catch (_) {}
    }
    const el = $('#toast');
    el.textContent = msg;
    el.classList.remove('hidden');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.add('hidden'), 2800);
  }

  function markNeedsReboot() {
    needsReboot = true;
    $('#rebootBanner').classList.remove('hidden');
  }

  function confirmDialog(title, body) {
    return new Promise((resolve) => {
      $('#modalTitle').textContent = title;
      $('#modalBody').textContent = body;
      $('#modalOverlay').classList.remove('hidden');

      const cleanup = (ans) => {
        $('#modalOverlay').classList.add('hidden');
        $('#modalOk').onclick = null;
        $('#modalCancel').onclick = null;
        resolve(ans);
      };
      $('#modalOk').onclick = () => cleanup(true);
      $('#modalCancel').onclick = () => cleanup(false);
    });
  }

  function escapeHtml(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  // ---------------- Demo State (Browser Preview Fallback) ----------------
  function getDemoState() {
    return {
      config: {
        CONFIG_VERSION: '3',
        SPOOF_ENABLED: '1',
        PROFILE: 's24_ultra',
        BOOT_MODE: 'late_only',
        ZYGISK_ENABLED: '1',
        ZYGISK_SPOOF_HW: '1',
        ZYGISK_SKIP_GMS: '1',
        SPOOF_PROPS: '1',
        SPOOF_BUILDPROP_CLOAK: '0',
        SPOOF_STEALTH: '1',
        SPOOF_SOC_PROPS: '1',
        SPOOF_BOARD_LATE: '1',
        SPOOF_SETTINGS_ID: '1',
        SPOOF_CPUINFO: '1',
        SPOOF_SOC0: '1',
        SPOOF_MAC: '0',
        SPOOF_CARRIER: '0',
        CARRIER_ALPHA: 'T-Mobile',
        CARRIER_NUMERIC: '310260',
        CARRIER_ISO: 'us',
        CARRIER_TIMEZONE: 'America/New_York',
        SPOOF_FIRST_API: '0',
        SPOOF_OS_VERSION: '0',
        SPOOF_OEM_CLEAN: '0',
        SPOOF_SECURE_PROPS: '0',
      },
      identity: {
        SERIAL: 'R5CX4A9K2M1',
        ANDROID_ID: '9a4f82e10c7b5d31',
        HOSTNAME: 'Galaxy-S24-Ultra-4F9A',
        WIFI_MAC: 'A2:CC:2B:41:8E:09',
        DEVICE_NAME: 'Galaxy S24 Ultra',
        BLUETOOTH_NAME: 'Galaxy S24 Ultra',
        ssaid_pending: 0,
      },
      live: {
        model: 'SM-S928B',
        brand: 'samsung',
        manufacturer: 'samsung',
        vendor_model: 'SM-S928B',
        fingerprint: 'samsung/e3qxxx/e3q:14/UP1A.231005.007/S928BXXS3AXFE:user/release-keys',
        serial: 'R5CX4A9K2M1',
        soc: 'SM8650',
        verifiedboot: 'green',
        flash_locked: '1',
        hostname: 'Galaxy-S24-Ultra-4F9A',
        security_patch: '2024-07-01',
        android_id: '9a4f82e10c7b5d31',
        device_name: 'Galaxy S24 Ultra',
        bluetooth_name: 'Galaxy S24 Ultra',
        wlan0_mac: 'A2:CC:2B:41:8E:09',
        cpu_hardware: 'Qualcomm Technologies, Inc SM8650',
        cpu_serial: 'r5cx4a9k2m1',
        buildprop_model: 'SM-S928B',
        carrier: 'T-Mobile',
        boot_fail_count: 0,
        resetprop: '/data/adb/ksu/bin/resetprop',
        abx_supported: 1,
      },
      original: {
        brand: 'OriginalBrand',
        model: 'OriginalModel',
        fingerprint: 'orig/device/device:14/ORIG/1:user/release-keys',
        serial: 'ORIGSERIAL001',
        android_id: '0123456789abcdef',
      },
      profiles: [
        {
          id: 's24_ultra',
          label: 'Samsung Galaxy S24 Ultra',
          tag: 'Flagship · Snapdragon 8 Gen 3',
          brand: 'samsung',
          manufacturer: 'samsung',
          model: 'SM-S928B',
          device: 'e3q',
          name: 'e3qxxx',
          marketname: 'Galaxy S24 Ultra',
          cert: 'SM-S928B',
          fingerprint: 'samsung/e3qxxx/e3q:14/UP1A.231005.007/S928BXXS3AXFE:user/release-keys',
          build_id: 'UP1A.231005.007',
          display_id: 'UP1A.231005.007.S928BXXS3AXFE',
          description: 'e3qxxx-user 14 UP1A.231005.007 S928BXXS3AXFE release-keys',
          incremental: 'S928BXXS3AXFE',
          release: '14',
          sdk: '34',
          security_patch: '2024-07-01',
          first_api: '34',
          soc_manufacturer: 'QTI',
          soc_model: 'SM8650',
          board: 'pineapple',
          bootloader: 'S928BXXS3AXFE',
          cpu_hardware: 'Qualcomm Technologies, Inc SM8650',
          soc0_machine: 'SM8650',
          mac_oui: 'A2:CC:2B',
          hostname_prefix: 'Galaxy-S24-Ultra',
        },
        {
          id: 'pixel_9_pro',
          label: 'Google Pixel 9 Pro',
          tag: 'Pure Android · Google Tensor G4',
          brand: 'google',
          manufacturer: 'Google',
          model: 'Pixel 9 Pro',
          device: 'caiman',
          name: 'caiman',
          marketname: 'Pixel 9 Pro',
          cert: 'Pixel 9 Pro',
          fingerprint: 'google/caiman/caiman:15/AP3A.241105.008/12485168:user/release-keys',
          build_id: 'AP3A.241105.008',
          display_id: 'AP3A.241105.008',
          description: 'caiman-user 15 AP3A.241105.008 12485168 release-keys',
          incremental: '12485168',
          release: '15',
          sdk: '35',
          security_patch: '2024-11-05',
          first_api: '35',
          soc_manufacturer: 'Google',
          soc_model: 'Tensor G4',
          board: 'caiman',
          bootloader: 'caiman-15.1-12316372',
          cpu_hardware: 'Google Tensor G4',
          soc0_machine: 'Tensor G4',
          mac_oui: 'DA:A1:19',
          hostname_prefix: 'Pixel-9-Pro',
        },
      ],
    };
  }

  // ---------------- Data Loading & Rendering ----------------
  async function loadState() {
    try {
      if (!isKsuEnv) {
        $('#envBanner').textContent = 'ℹ️ Đang mở ngoài KernelSU Manager — hiển thị dữ liệu mẫu.';
        $('#envBanner').classList.remove('hidden');
        state = getDemoState();
      } else {
        const raw = await runCloak('dump-json');
        state = JSON.parse(raw);
      }
      renderAll();
    } catch (err) {
      showToast('Lỗi đọc trạng thái: ' + err.message);
    }
  }

  function getActiveProfileObj() {
    if (!state || !state.profiles) return null;
    return state.profiles.find((p) => p.id === state.config.PROFILE) || state.profiles[0];
  }

  function renderAll() {
    if (!state) return;
    const cfg = state.config;
    const id = state.identity;
    const live = state.live;
    const orig = state.original;
    const prof = getActiveProfileObj();

    // Header & Master toggle
    const enabled = cfg.SPOOF_ENABLED === '1';
    $('#masterToggle').checked = enabled;
    $('#headerSubtitle').textContent = enabled
      ? 'Đang giả lập: ' + (prof ? prof.label : cfg.PROFILE)
      : 'Đang tạm dừng (chưa bật fake)';

    // Hero Card
    const pill = $('#statusPill');
    pill.textContent = enabled ? 'ACTIVE CLOAK' : 'PAUSED';
    pill.classList.toggle('paused', !enabled);

    $('#heroModel').textContent = prof ? prof.label : live.model || 'Unknown';
    $('#heroSub').textContent = prof
      ? `${prof.brand} · ${prof.model} · ${prof.device} · ${prof.soc_model}`
      : `${live.brand} · ${live.model}`;
    $('#heroFp').textContent = live.fingerprint || (prof ? prof.fingerprint : '—');
    $('#heroSerial').textContent = live.serial || id.SERIAL || '—';
    $('#heroOrig').textContent = orig.model ? `${orig.brand} ${orig.model}` : 'Chưa có backup';
    $('#watchdogBadge').textContent =
      live.boot_fail_count > 0
        ? `⚠️ Fail: ${live.boot_fail_count}/3`
        : live.zygisk_mgr && live.zygisk_so && cfg.ZYGISK_ENABLED === '1'
          ? '⚡ Zygisk Hybrid'
          : `🛡️ ${cfg.BOOT_MODE || 'late_only'}`;

    const zTag = $('#zygiskStatusTag');
    if (zTag) {
      if (live.zygisk_mgr && live.zygisk_so) {
        zTag.textContent = cfg.ZYGISK_ENABLED === '1' ? '✅ Đã kết nối Zygisk' : 'Đã tắt';
        zTag.style.color = cfg.ZYGISK_ENABLED === '1' ? 'var(--success)' : '';
      } else if (live.zygisk_so) {
        zTag.textContent = 'Chưa thấy Zygisk Next';
      } else {
        zTag.textContent = 'Thiếu .so';
      }
    }

    const selBoot = $('#selBootMode');
    if (selBoot) selBoot.value = cfg.BOOT_MODE || 'late_only';

    // Profile Cards
    const grid = $('#profileGrid');
    grid.innerHTML = '';
    state.profiles.forEach((p) => {
      const isSelected = p.id === cfg.PROFILE;
      const card = document.createElement('div');
      card.className = 'profile-card' + (isSelected ? ' selected' : '');
      card.innerHTML = `
        <div class="p-head">
          <span class="p-brand">${escapeHtml(p.brand || 'custom')}</span>
          ${isSelected ? '<span class="p-check">✓ Đang chọn</span>' : ''}
        </div>
        <div class="p-title">${escapeHtml(p.label)}</div>
        <div class="p-tag">${escapeHtml(p.tag || 'Device Profile')}</div>
        <div class="p-specs">
          <span class="p-spec">${escapeHtml(p.model)}</span>
          <span class="p-spec">${escapeHtml(p.soc_model)}</span>
          <span class="p-spec">Patch ${escapeHtml(p.security_patch)}</span>
        </div>
      `;
      card.addEventListener('click', () => handleSelectProfile(p.id, p.label));
      grid.appendChild(card);
    });

    // Identity Inputs
    $('#inSerial').value = id.SERIAL || '';
    $('#inAndroidId').value = id.ANDROID_ID || '';
    $('#inHostname').value = id.HOSTNAME || '';
    $('#inWifiMac').value = id.WIFI_MAC || '';
    $('#inDeviceName').value = id.DEVICE_NAME || '';
    $('#inBtName').value = id.BLUETOOTH_NAME || '';

    // SSAID status
    const ssaidTag = $('#ssaidStatusTag');
    if (id.ssaid_pending === 1) {
      ssaidTag.textContent = '⏳ Chờ đổi khi Reboot';
      ssaidTag.classList.add('pending');
    } else {
      ssaidTag.textContent = 'Đã đồng bộ';
      ssaidTag.classList.remove('pending');
    }
    $('#abxSupportHint').textContent = live.abx_supported
      ? '✅ Hệ thống hỗ trợ abx2xml / xml2abx (Android 12+ ABX sẵn sàng).'
      : 'ℹ️ Thiết bị dùng XML thường hoặc không có abx2xml.';

    // Layer Toggles
    $$('input[data-cfg]').forEach((el) => {
      const k = el.getAttribute('data-cfg');
      el.checked = cfg[k] === '1';
    });

    // Carrier fields
    $('#inCarrierAlpha').value = cfg.CARRIER_ALPHA || '';
    $('#inCarrierNum').value = cfg.CARRIER_NUMERIC || '';
    $('#inCarrierIso').value = cfg.CARRIER_ISO || '';
    $('#inCarrierTz').value = cfg.CARRIER_TIMEZONE || '';
    $('#carrierFields').style.opacity = cfg.SPOOF_CARRIER === '1' ? '1' : '0.55';

    // Custom Profile Form & Clone Selector
    const cloneSel = $('#cloneSelect');
    if (cloneSel.options.length === 0) {
      state.profiles
        .filter((p) => p.id !== 'custom')
        .forEach((p) => {
          const opt = document.createElement('option');
          opt.value = p.id;
          opt.textContent = `${p.label} (${p.model})`;
          cloneSel.appendChild(opt);
        });
    }
    const customProf = state.profiles.find((p) => p.id === 'custom') || prof;
    if (customProf) fillCustomForm(customProf);

    // Live Inspector Table
    renderInspector();
  }

  function fillCustomForm(p) {
    const map = {
      PROFILE_LABEL: p.label,
      PROFILE_MARKETNAME: p.marketname,
      PROFILE_BRAND: p.brand,
      PROFILE_MANUFACTURER: p.manufacturer,
      PROFILE_MODEL: p.model,
      PROFILE_DEVICE: p.device,
      PROFILE_NAME: p.name,
      PROFILE_CERT: p.cert,
      PROFILE_FINGERPRINT: p.fingerprint,
      PROFILE_DESCRIPTION: p.description,
      PROFILE_BUILD_ID: p.build_id,
      PROFILE_DISPLAY_ID: p.display_id,
      PROFILE_INCREMENTAL: p.incremental,
      PROFILE_SECURITY_PATCH: p.security_patch,
      PROFILE_RELEASE: p.release,
      PROFILE_FIRST_API: p.first_api,
      PROFILE_SOC_MANUFACTURER: p.soc_manufacturer,
      PROFILE_SOC_MODEL: p.soc_model,
      PROFILE_BOARD: p.board,
      PROFILE_HARDWARE: p.hardware,
      PROFILE_BOOTLOADER: p.bootloader,
      PROFILE_CPU_HARDWARE: p.cpu_hardware,
      PROFILE_SOC0_MACHINE: p.soc0_machine,
      PROFILE_MAC_OUI: p.mac_oui,
      PROFILE_HOSTNAME_PREFIX: p.hostname_prefix,
    };
    $$('[data-custom]').forEach((el) => {
      const k = el.getAttribute('data-custom');
      el.value = map[k] || '';
    });
  }

  function renderInspector() {
    const live = state.live;
    const orig = state.original;
    const rows = [
      ['Zygisk Native Hook', live.zygisk_so ? (live.zygisk_mgr ? 'arm64-v8a.so + Zygisk Next READY' : 'arm64-v8a.so (Chưa phát hiện Zygisk)') : 'Không có', Boolean(live.zygisk_so && live.zygisk_mgr)],
      ['Boot Mode (Active)', state.config.BOOT_MODE || 'late_only', true],
      ['ro.product.model', live.model, orig.model && live.model !== orig.model],
      ['ro.product.device', live.device, false],
      ['ro.product.vendor.model', live.vendor_model, orig.model && live.vendor_model !== orig.model],
      ['ro.product.model_for_attestation', live.attest_model || '(không có)', orig.model && live.attest_model && live.attest_model !== orig.model],
      ['ro.product.brand / manufacturer', `${live.brand} / ${live.manufacturer}`, orig.brand && live.brand !== orig.brand],
      ['ro.build.fingerprint', live.fingerprint, orig.fingerprint && live.fingerprint !== orig.fingerprint],
      ['ro.serialno', live.serial, orig.serial && live.serial !== orig.serial],
      ['Settings.Secure.android_id', live.android_id, orig.android_id && live.android_id !== orig.android_id],
      ['Device / Bluetooth Name', `${live.device_name} / ${live.bluetooth_name}`, false],
      ['net.hostname', live.hostname, false],
      ['ro.soc.model', live.soc, false],
      ['/proc/cpuinfo Hardware', live.cpu_hardware || '(trống)', false],
      ['/proc/cpuinfo Serial', live.cpu_serial || '(trống)', false],
      ['Verified Boot / Locked', `${live.verifiedboot || '—'} / locked=${live.flash_locked || '—'}`, live.verifiedboot === 'green'],
      ['Security Patch', live.security_patch, false],
      ['wlan0 MAC', live.wlan0_mac || '(không đọc được)', false],
      ['Carrier (gsm.operator.alpha)', live.carrier || '(mặc định SIM)', false],
      ['resetprop binary', live.resetprop, live.resetprop !== 'missing'],
    ];

    const tbl = $('#liveTable');
    tbl.innerHTML = rows
      .map(
        ([k, v, ok]) => `
        <div class="kv-row">
          <div class="kv-key">
            <span>${escapeHtml(k)}</span>
            ${ok ? '<span class="kv-badge-ok">✓ CLOAKED</span>' : ''}
          </div>
          <div class="kv-val mono">${escapeHtml(v || '—')}</div>
        </div>`
      )
      .join('');
  }

  // ---------------- Event Handlers ----------------
  async function handleSelectProfile(pid, label) {
    if (!isKsuEnv) {
      state.config.PROFILE = pid;
      renderAll();
      showToast('Đã chọn ' + label + ' (preview)');
      return;
    }
    try {
      const regen = $('#chkRegenOnSwitch').checked ? ' --regen-ids' : '';
      await runCloak('set-profile ' + shQuote(pid) + regen);
      if (state && state.live && state.live.zygisk_mgr && state.config.ZYGISK_ENABLED === '1') {
        showToast('⚡ Đã chuyển sang ' + label + '! Đóng & mở lại app để thấy ngay.');
      } else {
        markNeedsReboot();
        showToast('Đã chuyển sang ' + label);
      }
      await loadState();
    } catch (err) {
      showToast('Lỗi đổi cấu hình: ' + err.message);
    }
  }

  async function saveKvPayload(target, obj) {
    const lines = Object.entries(obj)
      .map(([k, v]) => `${k}=${String(v == null ? '' : v).replace(/[\r\n]/g, '')}`)
      .join('\n');
    const b64 = toBase64Utf8(lines);
    return runCloak(`save-kv-b64 ${target} ${shQuote(b64)}`);
  }

  function wireEvents() {
    // Tabs
    $$('.tab').forEach((btn) => {
      btn.addEventListener('click', () => {
        $$('.tab').forEach((b) => b.classList.remove('active'));
        $$('.tab-panel').forEach((p) => p.classList.remove('active'));
        btn.classList.add('active');
        $('#tab-' + btn.dataset.tab).classList.add('active');
        if (btn.dataset.tab === 'inspect' && isKsuEnv) {
          loadState();
        }
      });
    });

    // Master Toggle
    $('#masterToggle').addEventListener('change', async (e) => {
      const val = e.target.checked ? '1' : '0';
      if (!isKsuEnv) {
        state.config.SPOOF_ENABLED = val;
        renderAll();
        return;
      }
      try {
        await saveKvPayload('config', { SPOOF_ENABLED: val });
        markNeedsReboot();
        showToast(val === '1' ? 'Đã BẬT Device Cloak' : 'Đã TẠM DỪNG Device Cloak');
        await loadState();
      } catch (err) {
        showToast('Lỗi: ' + err.message);
      }
    });

    // Full Randomize
    $('#btnFullRandomize').addEventListener('click', async () => {
      const ok = await confirmDialog(
        'Random toàn bộ danh tính?',
        'Hệ thống sẽ chọn ngẫu nhiên một thiết bị khác, sinh mới Serial, Android ID, Hostname, MAC, áp dụng ngay các thuộc tính live và đặt lịch đổi Per-App SSAID cho lần reboot.'
      );
      if (!ok) return;
      if (!isKsuEnv) {
        showToast('Đã random danh tính (chế độ xem trước)');
        return;
      }
      try {
        await runCloak('randomize-all --switch-profile');
        markNeedsReboot();
        showToast('🎲 Đã tạo danh tính thiết bị hoàn toàn mới! Hãy Reboot.');
        await loadState();
      } catch (err) {
        showToast('Lỗi random: ' + err.message);
      }
    });

    // Apply Live
    $('#btnApplyLive').addEventListener('click', async () => {
      if (!isKsuEnv) {
        showToast('Áp dụng trực tiếp (preview)');
        return;
      }
      try {
        await runCloak('apply-live');
        showToast('⚡ Đã áp dụng live (resetprop, IDs, cpuinfo, soc0)');
        await loadState();
      } catch (err) {
        showToast('Lỗi áp dụng: ' + err.message);
      }
    });

    // Reboot buttons
    const doReboot = async () => {
      const ok = await confirmDialog(
        'Khởi động lại thiết bị?',
        'Khởi động lại ngay để áp dụng hoàn toàn Build.* sớm và xoay Per-App SSAID.'
      );
      if (!ok || !isKsuEnv) return;
      try {
        showToast('Đang khởi động lại...');
        await runCloak('reboot');
      } catch (err) {
        showToast('Không thể tự reboot: ' + err.message);
      }
    };
    $('#btnReboot').addEventListener('click', doReboot);
    $('#btnBannerReboot').addEventListener('click', doReboot);

    // Individual Random ID buttons
    $$('button[data-gen]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const what = btn.getAttribute('data-gen');
        if (!isKsuEnv) {
          showToast('Random ' + what + ' (preview)');
          return;
        }
        try {
          const val = await runCloak('gen-id ' + shQuote(what));
          const map = { serial: '#inSerial', android_id: '#inAndroidId', hostname: '#inHostname', mac: '#inWifiMac' };
          if (map[what]) $(map[what]).value = val;
          markNeedsReboot();
          showToast('Đã sinh mới ' + what + ': ' + val);
        } catch (err) {
          showToast('Lỗi: ' + err.message);
        }
      });
    });

    $('#btnRandomAllIds').addEventListener('click', async () => {
      if (!isKsuEnv) return;
      try {
        await runCloak('gen-id all');
        markNeedsReboot();
        showToast('🎲 Đã sinh mới tất cả ID!');
        await loadState();
      } catch (err) {
        showToast('Lỗi: ' + err.message);
      }
    });

    // Save Identity
    $('#btnSaveIdentity').addEventListener('click', async () => {
      const payload = {
        SERIAL: $('#inSerial').value.trim(),
        ANDROID_ID: $('#inAndroidId').value.trim(),
        HOSTNAME: $('#inHostname').value.trim(),
        WIFI_MAC: $('#inWifiMac').value.trim(),
        DEVICE_NAME: $('#inDeviceName').value.trim(),
        BLUETOOTH_NAME: $('#inBtName').value.trim(),
      };
      if (!isKsuEnv) {
        Object.assign(state.identity, payload);
        showToast('Đã lưu danh tính (preview)');
        return;
      }
      try {
        await saveKvPayload('identity', payload);
        await runCloak('apply-live');
        markNeedsReboot();
        showToast('💾 Đã lưu và áp dụng danh tính mới!');
        await loadState();
      } catch (err) {
        showToast('Lỗi lưu danh tính: ' + err.message);
      }
    });

    // SSAID Queue / Cancel
    $('#btnQueueSsaid').addEventListener('click', async () => {
      if (!isKsuEnv) return;
      try {
        await runCloak('queue-ssaid');
        markNeedsReboot();
        showToast('🔁 Đã đặt lịch xoay Per-App SSAID ở lần reboot tới!');
        await loadState();
      } catch (err) {
        showToast('Lỗi: ' + err.message);
      }
    });

    $('#btnCancelSsaid').addEventListener('click', async () => {
      if (!isKsuEnv) return;
      try {
        await runCloak('cancel-ssaid');
        showToast('Đã hủy lịch xoay SSAID');
        await loadState();
      } catch (err) {
        showToast('Lỗi: ' + err.message);
      }
    });

    // Boot Mode Selector
    const selBootMode = $('#selBootMode');
    if (selBootMode) {
      selBootMode.addEventListener('change', async () => {
        const val = selBootMode.value;
        if (!isKsuEnv) {
          state.config.BOOT_MODE = val;
          renderAll();
          return;
        }
        try {
          await saveKvPayload('config', { BOOT_MODE: val });
          markNeedsReboot();
          showToast('Đã đổi chế độ boot -> ' + val);
          await loadState();
        } catch (err) {
          showToast('Lỗi đổi boot mode: ' + err.message);
        }
      });
    }

    // Layer Toggle Switches
    $$('input[data-cfg]').forEach((el) => {
      el.addEventListener('change', async () => {
        const key = el.getAttribute('data-cfg');
        const val = el.checked ? '1' : '0';
        if (!isKsuEnv) {
          state.config[key] = val;
          renderAll();
          return;
        }
        try {
          await saveKvPayload('config', { [key]: val });
          markNeedsReboot();
          showToast('Đã cập nhật ' + key);
          await loadState();
        } catch (err) {
          showToast('Lỗi lưu cài đặt: ' + err.message);
        }
      });
    });

    // Carrier Presets & Save
    $$('.chip[data-carrier]').forEach((chip) => {
      chip.addEventListener('click', () => {
        const [alpha, num, iso, tz] = chip.dataset.carrier.split('|');
        $('#inCarrierAlpha').value = alpha;
        $('#inCarrierNum').value = num;
        $('#inCarrierIso').value = iso;
        $('#inCarrierTz').value = tz;
      });
    });

    $('#btnSaveCarrier').addEventListener('click', async () => {
      const payload = {
        CARRIER_ALPHA: $('#inCarrierAlpha').value.trim(),
        CARRIER_NUMERIC: $('#inCarrierNum').value.trim(),
        CARRIER_ISO: $('#inCarrierIso').value.trim(),
        CARRIER_TIMEZONE: $('#inCarrierTz').value.trim(),
      };
      if (!isKsuEnv) {
        showToast('Đã lưu nhà mạng (preview)');
        return;
      }
      try {
        await saveKvPayload('config', payload);
        await runCloak('apply-live');
        showToast('📡 Đã lưu cấu hình nhà mạng!');
        await loadState();
      } catch (err) {
        showToast('Lỗi: ' + err.message);
      }
    });

    // Clone preset into Custom form
    $('#btnClonePreset').addEventListener('click', () => {
      const pid = $('#cloneSelect').value;
      const src = state && state.profiles.find((p) => p.id === pid);
      if (src) {
        fillCustomForm(src);
        clonedExtras = {
          PROFILE_SDK: src.sdk || '34',
          PROFILE_BUILD_DATE: src.build_date || '',
          PROFILE_BUILD_DATE_UTC: src.build_date_utc || '',
          PROFILE_BUILD_USER: src.build_user || 'android-build',
          PROFILE_BUILD_HOST: src.build_host || 'build-host',
          PROFILE_BUILD_FLAVOR: src.build_flavor || '',
          PROFILE_SOC0_FAMILY: src.soc0_family || 'Snapdragon',
          PROFILE_SERIAL_STYLE: src.serial_style || 'hex8',
        };
        showToast('Đã nạp thông số từ ' + src.label);
      }
    });

    // Save Custom Profile
    const saveCustom = async (activate) => {
      const payload = Object.assign(
        { PROFILE_ID: 'custom', PROFILE_TAG: 'User Defined Profile', PROFILE_SERIAL_STYLE: 'hex8' },
        clonedExtras
      );
      $$('[data-custom]').forEach((el) => {
        payload[el.getAttribute('data-custom')] = el.value.trim();
      });
      if (!payload.PROFILE_BUILD_FLAVOR && payload.PROFILE_NAME) {
        payload.PROFILE_BUILD_FLAVOR = payload.PROFILE_NAME + '-user';
      }
      if (!payload.PROFILE_MODEL || !payload.PROFILE_FINGERPRINT) {
        showToast('Vui lòng nhập ít nhất Model và Fingerprint!');
        return;
      }
      if (!isKsuEnv) {
        showToast('Đã lưu Custom Profile (preview)');
        return;
      }
      try {
        await saveKvPayload('custom', payload);
        if (activate) {
          await runCloak('set-profile custom --regen-ids');
        }
        markNeedsReboot();
        showToast(activate ? '🚀 Đã lưu & kích hoạt Custom Profile!' : '💾 Đã lưu Custom Profile!');
        await loadState();
      } catch (err) {
        showToast('Lỗi lưu custom: ' + err.message);
      }
    };
    $('#btnSaveCustom').addEventListener('click', () => saveCustom(false));
    $('#btnSaveAndActivateCustom').addEventListener('click', () => saveCustom(true));

    // Live Refresh & Logs
    $('#btnRefreshLive').addEventListener('click', async () => {
      await loadState();
      showToast('Đã làm mới trạng thái live');
    });

    $('#btnLoadLogs').addEventListener('click', async () => {
      if (!isKsuEnv) {
        $('#logBox').textContent = '[Preview] Log chỉ khả dụng trên KernelSU.';
        return;
      }
      try {
        const out = await runCloak('get-logs');
        $('#logBox').textContent = out || '(Nhật ký trống)';
      } catch (err) {
        $('#logBox').textContent = 'Lỗi đọc log: ' + err.message;
      }
    });

    $('#btnClearLogs').addEventListener('click', async () => {
      if (!isKsuEnv) return;
      try {
        await runCloak('clear-logs');
        $('#logBox').textContent = '(Đã xóa nhật ký)';
        showToast('Đã xóa log');
      } catch (err) {
        showToast('Lỗi: ' + err.message);
      }
    });

    // Restore Original
    $('#btnRestoreOriginal').addEventListener('click', async () => {
      const ok = await confirmDialog(
        'Khôi phục thiết bị gốc?',
        'Hành động này sẽ tắt fake, xóa OverlayFS build.prop, và trả Android ID, Device Name, Bluetooth Name, settings_ssaid.xml về bản sao lưu ban đầu.'
      );
      if (!ok || !isKsuEnv) return;
      try {
        await runCloak('restore-original');
        markNeedsReboot();
        showToast('✅ Đã khôi phục thông số gốc! Hãy Reboot để hoàn tất.');
        await loadState();
      } catch (err) {
        showToast('Lỗi khôi phục: ' + err.message);
      }
    });
  }

  // ---------------- Boot ----------------
  document.addEventListener('DOMContentLoaded', () => {
    if (isKsuEnv && typeof window.ksu.fullScreen === 'function') {
      try { window.ksu.fullScreen(true); } catch (_) {}
    }
    wireEvents();
    loadState();
  });
})();
