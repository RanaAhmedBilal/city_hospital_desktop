import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import fs from 'fs';
import path from 'path';
import { HwidService } from '../services/hwid.service';
import { LicenseService, LicensePayload } from '../services/license.service';

describe('Hardware-Locked Licensing & Anti-Copy System', () => {
  const currentHwid = HwidService.getMachineId();
  const differentMachineId = 'CHMS-FFFF-0000-AAAA-1111';

  it('1. Generates a valid, deterministic Hardware Machine ID', () => {
    expect(currentHwid).toBeDefined();
    expect(currentHwid).toMatch(/^CHMS-[0-9A-F]{4}-[0-9A-F]{4}-[0-9A-F]{4}-[0-9A-F]{4}$/);

    // Subsequent calls return the same cached HWID
    const secondCall = HwidService.getMachineId();
    expect(secondCall).toBe(currentHwid);
  });

  it('2. Successfully generates and verifies a valid cryptographic license key for this machine', () => {
    const payload: LicensePayload = {
      mid: currentHwid,
      client: 'City General & Maternity Hospital',
      tier: 'ENTERPRISE',
      issuedAt: '2026-11-29',
      expiresAt: 'LIFETIME',
    };

    const key = LicenseService.generateLicenseKey(payload);
    expect(key).toBeDefined();
    expect(key.startsWith('CHLIC-')).toBe(true);

    const verification = LicenseService.verifyLicenseKey(key, currentHwid);
    expect(verification.valid).toBe(true);
    expect(verification.payload?.client).toBe('City General & Maternity Hospital');
    expect(verification.payload?.mid).toBe(currentHwid);
    expect(verification.payload?.expiresAt).toBe('LIFETIME');
  });

  it('3. BLOCKS & REJECTS copied app license if machine ID is different (Anti-Copy Protection)', () => {
    // Generate license for Machine A
    const machineAPayload: LicensePayload = {
      mid: currentHwid,
      client: 'Hospital Terminal 1',
      tier: 'PRO',
      issuedAt: '2026-11-29',
      expiresAt: 'LIFETIME',
    };
    const keyForMachineA = LicenseService.generateLicenseKey(machineAPayload);

    // Client copies folder to Machine B (differentMachineId)
    const verificationOnMachineB = LicenseService.verifyLicenseKey(keyForMachineA, differentMachineId);

    expect(verificationOnMachineB.valid).toBe(false);
    expect(verificationOnMachineB.error).toContain('Hardware ID mismatch');
  });

  it('4. Rejects forged or tampered license keys (signature verification failure)', () => {
    const validKey = LicenseService.generateLicenseKey({
      mid: currentHwid,
      client: 'City Hospital',
      tier: 'STANDARD',
      issuedAt: '2026-11-29',
      expiresAt: 'LIFETIME',
    });

    // Tamper with the signature portion
    const parts = validKey.split('.');
    const tamperedKey = `${parts[0]}.00000000000000000000000000000000`;

    const result = LicenseService.verifyLicenseKey(tamperedKey, currentHwid);
    expect(result.valid).toBe(false);
    expect(result.error).toContain('signature');
  });

  it('5. Rejects expired license keys', () => {
    const expiredPayload: LicensePayload = {
      mid: currentHwid,
      client: 'Trial Clinic',
      tier: 'STANDARD',
      issuedAt: '2025-01-01',
      expiresAt: '2025-01-31', // Past date
    };

    const expiredKey = LicenseService.generateLicenseKey(expiredPayload);
    const result = LicenseService.verifyLicenseKey(expiredKey, currentHwid);

    expect(result.valid).toBe(false);
    expect(result.error).toContain('expired');
  });

  it('6. Full activation flow: Activates valid key, then deactivates', async () => {
    const validKey = LicenseService.generateLicenseKey({
      mid: currentHwid,
      client: 'City General & Maternity Hospital',
      tier: 'ENTERPRISE',
      issuedAt: '2026-11-29',
      expiresAt: 'LIFETIME',
    });

    const activateRes = await LicenseService.activateLicense(validKey);
    expect(activateRes.success).toBe(true);
    expect(activateRes.status.isLicensed).toBe(true);
    expect(activateRes.status.clientName).toBe('City General & Maternity Hospital');

    // Confirm getLicenseStatus returns licensed
    const currentStatus = await LicenseService.getLicenseStatus();
    expect(currentStatus.isLicensed).toBe(true);

    // Deactivate
    const deactivateRes = await LicenseService.deactivateLicense();
    expect(deactivateRes.success).toBe(true);

    const postDeactivateStatus = await LicenseService.getLicenseStatus();
    expect(postDeactivateStatus.isLicensed).toBe(false);
  });
});
