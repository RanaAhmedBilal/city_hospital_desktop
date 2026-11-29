import { execSync } from 'child_process';
import crypto from 'crypto';
import os from 'os';

export class HwidService {
  private static cachedMachineId: string | null = null;

  /**
   * Generates a deterministic, hardware-locked Machine ID for this physical Windows system.
   * Leverages Motherboard UUID, CPU Processor ID, Primary Disk Serial, and Windows Cryptography GUID.
   */
  public static getMachineId(): string {
    if (this.cachedMachineId) {
      return this.cachedMachineId;
    }

    let uuid = '';
    let cpu = '';
    let disk = '';
    let machineGuid = '';

    if (os.platform() === 'win32') {
      try {
        const psCmd = `powershell -NoProfile -NonInteractive -Command "@( (Get-CimInstance Win32_ComputerSystemProduct -ErrorAction SilentlyContinue).UUID, (Get-CimInstance Win32_Processor -ErrorAction SilentlyContinue).ProcessorId, (Get-CimInstance Win32_DiskDrive -ErrorAction SilentlyContinue | Select-Object -First 1).SerialNumber, (Get-ItemProperty 'HKLM:\\SOFTWARE\\Microsoft\\Cryptography' -ErrorAction SilentlyContinue).MachineGuid ) -join '::'"`;
        const output = execSync(psCmd, { encoding: 'utf8', timeout: 6000 }).trim();
        const parts = output.split('::');
        if (parts.length >= 4) {
          uuid = (parts[0] || '').trim();
          cpu = (parts[1] || '').trim();
          disk = (parts[2] || '').trim().replace(/\s+/g, '');
          machineGuid = (parts[3] || '').trim();
        }
      } catch (err: any) {
        console.warn('[HwidService] PowerShell query failed, trying fallback...', err?.message);
      }

      // Fallbacks via WMIC if CIM failed
      if (!uuid) {
        try {
          const wmicUuid = execSync('wmic csproduct get uuid', { timeout: 3000, encoding: 'utf8' });
          uuid = wmicUuid.replace(/UUID/i, '').trim();
        } catch (e) {}
      }

      if (!cpu) {
        try {
          const wmicCpu = execSync('wmic cpu get processorid', { timeout: 3000, encoding: 'utf8' });
          cpu = wmicCpu.replace(/ProcessorId/i, '').trim();
        } catch (e) {}
      }

      if (!disk) {
        try {
          const wmicDisk = execSync('wmic diskdrive get serialnumber', { timeout: 3000, encoding: 'utf8' });
          const diskLines = wmicDisk.replace(/SerialNumber/i, '').trim().split('\n');
          disk = (diskLines[0] || '').trim().replace(/\s+/g, '');
        } catch (e) {}
      }
    }

    // Ultimate fallback if OS query failed: use CPU architecture, hostname, and primary network MAC
    if (!uuid && !cpu && !disk) {
      const netInterfaces = os.networkInterfaces();
      let mac = '';
      for (const key of Object.keys(netInterfaces)) {
        const iface = netInterfaces[key];
        const nonInternal = iface?.find((i) => !i.internal && i.mac && i.mac !== '00:00:00:00:00:00');
        if (nonInternal) {
          mac = nonInternal.mac;
          break;
        }
      }
      uuid = os.hostname();
      cpu = os.cpus()[0]?.model || os.arch();
      disk = mac || 'FALLBACK_DISK';
    }

    const rawHardwareString = [
      uuid || 'HW-UUID-UNAVAILABLE',
      cpu || 'HW-CPU-UNAVAILABLE',
      disk || 'HW-DISK-UNAVAILABLE',
      machineGuid || 'HW-GUID-UNAVAILABLE',
    ]
      .join('::')
      .toUpperCase();

    // SHA-256 Hash
    const hash = crypto.createHash('sha256').update(rawHardwareString).digest('hex').toUpperCase();

    // Human-friendly grouping: CHMS-XXXX-XXXX-XXXX-XXXX
    this.cachedMachineId = `CHMS-${hash.slice(0, 4)}-${hash.slice(4, 8)}-${hash.slice(8, 12)}-${hash.slice(12, 16)}`;
    return this.cachedMachineId;
  }
}
