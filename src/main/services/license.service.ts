import { app } from 'electron';
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { HwidService } from './hwid.service';

export interface LicensePayload {
  mid: string; // Target Machine ID
  client: string; // Hospital / Client legal name
  tier: 'STANDARD' | 'PRO' | 'ENTERPRISE';
  issuedAt: string; // YYYY-MM-DD
  expiresAt: string; // 'LIFETIME' or YYYY-MM-DD
}

export interface LicenseStatus {
  isLicensed: boolean;
  machineId: string;
  clientName?: string;
  tier?: string;
  issuedAt?: string;
  expiresAt?: string;
  reason?: string;
}

// Proprietary signing salt for City Hospital HMS
const LICENSE_SECRET =
  process.env.LICENSE_SECRET_KEY ||
  'CHMS_SYS_SECRET_KEY_984210_CITY_HOSPITAL_NODE_LOCK_SIGNATURE_2026';

export class LicenseService {
  private static cachedStatus: LicenseStatus | null = null;

  /**
   * File path where the activated license file is stored locally in user data
   */
  public static getLicenseFilePath(): string {
    const userDataPath = app?.getPath ? app.getPath('userData') : process.cwd();
    return path.join(userDataPath, 'city_hospital_license.lic');
  }

  /**
   * Generates a cryptographically signed License Key for a given hardware ID and client
   */
  public static generateLicenseKey(payload: LicensePayload): string {
    const jsonStr = JSON.stringify(payload);
    const payloadB64 = Buffer.from(jsonStr, 'utf8').toString('base64url');

    const hmac = crypto.createHmac('sha256', LICENSE_SECRET);
    hmac.update(payloadB64);
    const signature = hmac.digest('hex').slice(0, 32);

    return `CHLIC-${payloadB64}.${signature}`;
  }

  /**
   * Verifies if a license key string is cryptographically authentic and matches the current hardware
   */
  public static verifyLicenseKey(
    keyString: string,
    currentMachineId?: string
  ): { valid: boolean; payload?: LicensePayload; error?: string } {
    if (!keyString || !keyString.startsWith('CHLIC-')) {
      return { valid: false, error: 'Malformed or invalid license key format.' };
    }

    const stripped = keyString.replace(/^CHLIC-/, '').trim();
    const parts = stripped.split('.');
    if (parts.length !== 2) {
      return { valid: false, error: 'Invalid license key structure.' };
    }

    const [payloadB64, providedSignature] = parts;

    // Verify HMAC-SHA256 signature
    const hmac = crypto.createHmac('sha256', LICENSE_SECRET);
    hmac.update(payloadB64);
    const expectedSignature = hmac.digest('hex').slice(0, 32);

    if (
      providedSignature.length !== expectedSignature.length ||
      !crypto.timingSafeEqual(Buffer.from(providedSignature), Buffer.from(expectedSignature))
    ) {
      return { valid: false, error: 'Invalid or forged license key signature. Verification failed.' };
    }

    // Decode and parse payload
    let payload: LicensePayload;
    try {
      const decodedJson = Buffer.from(payloadB64, 'base64url').toString('utf8');
      payload = JSON.parse(decodedJson);
    } catch {
      return { valid: false, error: 'Failed to decode license payload.' };
    }

    // Validate hardware match
    const machineId = currentMachineId || HwidService.getMachineId();
    if (payload.mid.toUpperCase() !== machineId.toUpperCase()) {
      return {
        valid: false,
        error: `Hardware ID mismatch! This license was generated for machine [${payload.mid}], but this system is [${machineId}]. Copying installed files to other systems is prohibited.`,
      };
    }

    // Validate expiry date if not LIFETIME
    if (payload.expiresAt && payload.expiresAt.toUpperCase() !== 'LIFETIME') {
      const expiryDate = new Date(payload.expiresAt);
      if (isNaN(expiryDate.getTime())) {
        return { valid: false, error: 'Invalid license expiration format.' };
      }
      if (Date.now() > expiryDate.getTime()) {
        return {
          valid: false,
          error: `License expired on ${payload.expiresAt}. Please contact your software provider to renew your license.`,
        };
      }
    }

    return { valid: true, payload };
  }

  /**
   * Inspects the local machine and stored license file to determine licensing status
   */
  public static async getLicenseStatus(): Promise<LicenseStatus> {
    const machineId = HwidService.getMachineId();
    const licPath = this.getLicenseFilePath();

    if (!fs.existsSync(licPath)) {
      this.cachedStatus = {
        isLicensed: false,
        machineId,
        reason: 'License not activated on this machine. Hardware activation required.',
      };
      return this.cachedStatus;
    }

    try {
      const storedKey = fs.readFileSync(licPath, 'utf8').trim();
      const verification = this.verifyLicenseKey(storedKey, machineId);

      if (!verification.valid || !verification.payload) {
        this.cachedStatus = {
          isLicensed: false,
          machineId,
          reason: verification.error || 'Invalid license file.',
        };
        return this.cachedStatus;
      }

      this.cachedStatus = {
        isLicensed: true,
        machineId,
        clientName: verification.payload.client,
        tier: verification.payload.tier,
        issuedAt: verification.payload.issuedAt,
        expiresAt: verification.payload.expiresAt,
      };
      return this.cachedStatus;
    } catch (err: any) {
      this.cachedStatus = {
        isLicensed: false,
        machineId,
        reason: `Error reading license file: ${err?.message || 'Unknown error'}`,
      };
      return this.cachedStatus;
    }
  }

  /**
   * Activates the software with a provided license key
   */
  public static async activateLicense(
    licenseKey: string
  ): Promise<{ success: boolean; message: string; status: LicenseStatus }> {
    const machineId = HwidService.getMachineId();
    const cleanKey = licenseKey.trim();

    const verification = this.verifyLicenseKey(cleanKey, machineId);
    if (!verification.valid || !verification.payload) {
      return {
        success: false,
        message: verification.error || 'License activation rejected.',
        status: {
          isLicensed: false,
          machineId,
          reason: verification.error,
        },
      };
    }

    // Save valid license key to disk
    try {
      const licPath = this.getLicenseFilePath();
      const dir = path.dirname(licPath);
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }
      fs.writeFileSync(licPath, cleanKey, 'utf8');

      const status: LicenseStatus = {
        isLicensed: true,
        machineId,
        clientName: verification.payload.client,
        tier: verification.payload.tier,
        issuedAt: verification.payload.issuedAt,
        expiresAt: verification.payload.expiresAt,
      };

      this.cachedStatus = status;

      return {
        success: true,
        message: `System successfully activated for ${verification.payload.client} (${verification.payload.tier} License).`,
        status,
      };
    } catch (err: any) {
      return {
        success: false,
        message: `Failed to persist license: ${err?.message}`,
        status: {
          isLicensed: false,
          machineId,
          reason: err?.message,
        },
      };
    }
  }

  /**
   * Deactivates / removes license file (for testing or re-licensing)
   */
  public static async deactivateLicense(): Promise<{ success: boolean; message: string }> {
    const licPath = this.getLicenseFilePath();
    if (fs.existsSync(licPath)) {
      fs.unlinkSync(licPath);
    }
    this.cachedStatus = null;
    return { success: true, message: 'License deactivated.' };
  }
}
