#!/usr/bin/env node
/**
 * Developer License Key Generator CLI Tool
 * Used by software author to issue cryptographically signed, hardware-locked license keys.
 *
 * Usage:
 *   Interactive mode:
 *     node scripts/generate-license.js
 *
 *   CLI Flag mode:
 *     node scripts/generate-license.js --machineId CHMS-XXXX-XXXX-XXXX-XXXX --client "City General & Maternity Hospital"
 *     node scripts/generate-license.js -m CHMS-XXXX-XXXX-XXXX-XXXX -c "City General & Maternity Hospital" -e "2027-12-31"
 */

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const readline = require('readline');

// Automatically read .env if present
try {
  const envPath = path.join(__dirname, '..', '.env');
  if (fs.existsSync(envPath)) {
    const lines = fs.readFileSync(envPath, 'utf8').split('\n');
    for (const line of lines) {
      const match = line.match(/^\s*LICENSE_SECRET_KEY\s*=\s*["']?([^"'\r\n]+)["']?/);
      if (match) {
        process.env.LICENSE_SECRET_KEY = match[1];
        break;
      }
    }
  }
} catch (e) {}

// Proprietary signing salt (Must match LicenseService.ts)
const LICENSE_SECRET =
  process.env.LICENSE_SECRET_KEY ||
  'CHMS_SYS_SECRET_KEY_984210_CITY_HOSPITAL_NODE_LOCK_SIGNATURE_2026';

function generateKey(payload) {
  const jsonStr = JSON.stringify(payload);
  const payloadB64 = Buffer.from(jsonStr, 'utf8').toString('base64url');

  const hmac = crypto.createHmac('sha256', LICENSE_SECRET);
  hmac.update(payloadB64);
  const signature = hmac.digest('hex').slice(0, 32);

  return `CHLIC-${payloadB64}.${signature}`;
}

function parseArgs() {
  const args = process.argv.slice(2);
  const parsed = {};
  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (arg === '--machineId' || arg === '-m') {
      parsed.machineId = args[++i];
    } else if (arg === '--client' || arg === '-c') {
      parsed.client = args[++i];
    } else if (arg === '--tier' || arg === '-t') {
      parsed.tier = args[++i];
    } else if (arg === '--expiry' || arg === '-e') {
      parsed.expiry = args[++i];
    }
  }
  return parsed;
}

async function run() {
  const args = parseArgs();

  console.log('================================================================');
  console.log('  🏥 CITY HOSPITAL HMS - HARDWARE LICENSE KEY GENERATOR');
  console.log('================================================================\n');

  let machineId = args.machineId;
  let client = args.client;
  let tier = args.tier || 'ENTERPRISE';
  let expiry = args.expiry || 'LIFETIME';

  if (!machineId || !client) {
    const rl = readline.createInterface({
      input: process.stdin,
      output: process.stdout,
    });

    const ask = (query) => new Promise((resolve) => rl.question(query, resolve));

    if (!machineId) {
      machineId = await ask('1. Enter Client Machine Code (e.g. CHMS-XXXX-XXXX-XXXX-XXXX): ');
    }
    if (!client) {
      client = await ask('2. Enter Hospital / Client Name [City General & Maternity Hospital]: ');
      if (!client.trim()) client = 'City General & Maternity Hospital';
    }
    const enteredExpiry = await ask('3. Enter Expiration Date (YYYY-MM-DD or LIFETIME) [LIFETIME]: ');
    if (enteredExpiry.trim()) expiry = enteredExpiry.trim();

    const enteredTier = await ask('4. Enter License Tier (STANDARD / PRO / ENTERPRISE) [ENTERPRISE]: ');
    if (enteredTier.trim()) tier = enteredTier.trim().toUpperCase();

    rl.close();
  }

  const cleanMid = (machineId || '').trim().toUpperCase();
  if (!cleanMid.startsWith('CHMS-')) {
    console.error('\n❌ ERROR: Invalid Machine ID format. It should start with CHMS-XXXX-XXXX-XXXX-XXXX');
    process.exit(1);
  }

  const today = new Date().toISOString().slice(0, 10);
  const payload = {
    mid: cleanMid,
    client: client.trim(),
    tier: tier,
    issuedAt: today,
    expiresAt: expiry.trim().toUpperCase(),
  };

  const licenseKey = generateKey(payload);

  console.log('\n----------------------------------------------------------------');
  console.log('  ✅ LICENSE GENERATED SUCCESSFULLY');
  console.log('----------------------------------------------------------------');
  console.log(`  Client / Hospital:  ${payload.client}`);
  console.log(`  Target Machine ID:  ${payload.mid}`);
  console.log(`  License Tier:       ${payload.tier}`);
  console.log(`  Issue Date:         ${payload.issuedAt}`);
  console.log(`  Expiration:         ${payload.expiresAt}`);
  console.log('----------------------------------------------------------------');
  console.log('\n🔑 ACTIVATION LICENSE KEY (Send this to the client):\n');
  console.log(licenseKey);
  console.log('\n----------------------------------------------------------------');
  console.log('ℹ️  Note: This key will ONLY work on the physical machine matching:');
  console.log(`   ${payload.mid}`);
  console.log('   If copied to any other PC, the application will lock automatically.');
  console.log('================================================================\n');
}

run().catch((err) => {
  console.error('Fatal error:', err);
  process.exit(1);
});
