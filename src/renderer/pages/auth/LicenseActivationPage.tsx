import React, { useState } from 'react';
import { invokeIpc } from '../../lib/ipc';
import { HospitalLogo } from '../../components/common/HospitalLogo';
import { LicenseStatusDto, LicenseActivationResultDto } from '../../../shared/types';
import { ShieldAlert, KeyRound, Copy, Check, Lock, Laptop, PhoneCall, AlertCircle, ArrowRight } from 'lucide-react';

interface LicenseActivationPageProps {
  licenseStatus: LicenseStatusDto;
  onActivated: (updatedStatus: LicenseStatusDto) => void;
}

export const LicenseActivationPage: React.FC<LicenseActivationPageProps> = ({
  licenseStatus,
  onActivated,
}) => {
  const [licenseKeyInput, setLicenseKeyInput] = useState('');
  const [isActivating, setIsActivating] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(licenseStatus.reason || null);
  const [isCopied, setIsCopied] = useState(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const handleCopyMachineId = () => {
    if (licenseStatus.machineId) {
      navigator.clipboard.writeText(licenseStatus.machineId);
      setIsCopied(true);
      setTimeout(() => setIsCopied(false), 3000);
    }
  };

  const handleActivate = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);

    const key = licenseKeyInput.trim();
    if (!key) {
      setErrorMessage('Please enter or paste your activation license key.');
      return;
    }

    setIsActivating(true);
    try {
      const res = await invokeIpc<LicenseActivationResultDto>('license:activate', {
        licenseKey: key,
      });

      if (res.success && res.data?.success && res.data.status) {
        const activatedStatus = res.data.status;
        setSuccessMessage(res.data.message || 'System activated successfully!');
        setTimeout(() => {
          onActivated(activatedStatus);
        }, 1200);
      } else {
        setErrorMessage(res.data?.message || res.error || 'Activation key rejected. Please check the key.');
      }
    } catch (err: any) {
      setErrorMessage(err?.message || 'Failed to dispatch activation request.');
    } finally {
      setIsActivating(false);
    }
  };

  return (
    <div
      style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: '#0a0f1d',
        backgroundImage: 'radial-gradient(ellipse at 50% 10%, rgba(30, 167, 225, 0.12), transparent 70%)',
        padding: '1.5rem',
      }}
    >
      <div
        style={{
          width: '100%',
          maxWidth: '560px',
          background: 'rgba(15, 23, 42, 0.85)',
          backdropFilter: 'blur(16px)',
          border: '1px solid rgba(56, 189, 248, 0.2)',
          borderRadius: '16px',
          padding: '2.25rem',
          boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.6), 0 0 30px rgba(30, 167, 225, 0.15)',
          color: '#f8fafc',
        }}
      >
        {/* Header Branding */}
        <div style={{ textAlign: 'center', marginBottom: '1.75rem' }}>
          <div style={{ display: 'inline-flex', marginBottom: '0.75rem' }}>
            <HospitalLogo size={76} />
          </div>
          <h1 style={{ fontSize: '1.35rem', fontWeight: 800, color: '#ffffff', letterSpacing: '-0.02em', margin: 0 }}>
            City General &amp; Maternity Hospital
          </h1>
          <div style={{ fontSize: '0.8rem', color: '#38bdf8', fontWeight: 600, marginTop: '4px' }}>
            Node-Locked Terminal &bull; Hardware Protection System
          </div>
        </div>

        {/* Security Warning Notice */}
        <div
          style={{
            background: 'rgba(239, 68, 68, 0.12)',
            border: '1px solid rgba(239, 68, 68, 0.35)',
            borderRadius: '10px',
            padding: '1rem',
            marginBottom: '1.5rem',
            display: 'flex',
            gap: '0.75rem',
            alignItems: 'flex-start',
          }}
        >
          <ShieldAlert size={22} color="#f87171" style={{ flexShrink: 0, marginTop: '2px' }} />
          <div style={{ fontSize: '0.82rem', lineHeight: '1.45', color: '#fecaca' }}>
            <strong>Unlicensed System or Copy Detected:</strong>
            <div style={{ marginTop: '3px', color: '#cbd5e1' }}>
              This software is cryptographically bound to authorized physical hardware. Copying or moving installed files to another computer without an authorized license is prohibited.
            </div>
          </div>
        </div>

        {/* Machine ID Box */}
        <div
          style={{
            background: 'rgba(30, 41, 59, 0.7)',
            border: '1px solid rgba(51, 65, 85, 0.8)',
            borderRadius: '10px',
            padding: '1rem 1.15rem',
            marginBottom: '1.5rem',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
            <span style={{ fontSize: '0.75rem', fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.05em', display: 'flex', alignItems: 'center', gap: '6px' }}>
              <Laptop size={14} color="#38bdf8" /> Hardware Machine Code (HWID)
            </span>
            <button
              type="button"
              onClick={handleCopyMachineId}
              style={{
                background: isCopied ? 'rgba(16, 185, 129, 0.2)' : 'rgba(56, 189, 248, 0.15)',
                border: `1px solid ${isCopied ? '#10b981' : '#38bdf8'}`,
                color: isCopied ? '#34d399' : '#38bdf8',
                padding: '3px 8px',
                borderRadius: '6px',
                fontSize: '0.72rem',
                fontWeight: 700,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '4px',
                transition: 'all 0.2s',
              }}
              title="Copy Machine Code to Clipboard"
            >
              {isCopied ? <Check size={12} /> : <Copy size={12} />}
              <span>{isCopied ? 'Copied!' : 'Copy Code'}</span>
            </button>
          </div>

          <div
            style={{
              fontFamily: 'Consolas, monospace',
              fontSize: '1.15rem',
              fontWeight: 800,
              letterSpacing: '1px',
              color: '#38bdf8',
              background: '#090d16',
              padding: '0.6rem 0.85rem',
              borderRadius: '6px',
              border: '1px solid #1e293b',
              textAlign: 'center',
              userSelect: 'all',
            }}
          >
            {licenseStatus.machineId || 'GENERATING-HWID...'}
          </div>

          <div style={{ fontSize: '0.74rem', color: '#94a3b8', marginTop: '6px' }}>
            Share this Hardware Code with your software vendor to generate your official activation key.
          </div>
        </div>

        {/* Activation Form */}
        <form onSubmit={handleActivate} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <div>
            <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: '#e2e8f0', marginBottom: '6px' }}>
              Enter Activation License Key <span style={{ color: '#f43f5e' }}>*</span>
            </label>
            <div style={{ position: 'relative' }}>
              <textarea
                rows={3}
                required
                value={licenseKeyInput}
                onChange={(e) => setLicenseKeyInput(e.target.value)}
                placeholder="Paste your CHLIC-... key here"
                style={{
                  width: '100%',
                  boxSizing: 'border-box',
                  background: '#090d16',
                  border: '1px solid rgba(56, 189, 248, 0.4)',
                  borderRadius: '8px',
                  color: '#ffffff',
                  fontFamily: 'Consolas, monospace',
                  fontSize: '0.82rem',
                  padding: '0.75rem',
                  resize: 'none',
                  outline: 'none',
                  lineHeight: '1.4',
                }}
              />
            </div>
          </div>

          {errorMessage && (
            <div
              style={{
                background: 'rgba(239, 68, 68, 0.15)',
                border: '1px solid #ef4444',
                color: '#fca5a5',
                padding: '0.65rem 0.85rem',
                borderRadius: '8px',
                fontSize: '0.78rem',
                display: 'flex',
                gap: '6px',
                alignItems: 'center',
              }}
            >
              <AlertCircle size={15} style={{ flexShrink: 0 }} />
              <span>{errorMessage}</span>
            </div>
          )}

          {successMessage && (
            <div
              style={{
                background: 'rgba(16, 185, 129, 0.15)',
                border: '1px solid #10b981',
                color: '#6ee7b7',
                padding: '0.65rem 0.85rem',
                borderRadius: '8px',
                fontSize: '0.78rem',
                display: 'flex',
                gap: '6px',
                alignItems: 'center',
              }}
            >
              <Check size={15} style={{ flexShrink: 0 }} />
              <span>{successMessage}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={isActivating || !licenseKeyInput.trim()}
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '8px',
              background: 'linear-gradient(135deg, #0284c7 0%, #0369a1 100%)',
              color: '#ffffff',
              border: 'none',
              borderRadius: '8px',
              padding: '0.8rem 1.25rem',
              fontSize: '0.9rem',
              fontWeight: 700,
              cursor: isActivating ? 'not-allowed' : 'pointer',
              opacity: isActivating || !licenseKeyInput.trim() ? 0.65 : 1,
              boxShadow: '0 4px 14px rgba(2, 132, 199, 0.35)',
              transition: 'all 0.2s',
            }}
          >
            {isActivating ? (
              <span>Verifying Cryptographic Hardware Signature...</span>
            ) : (
              <>
                <KeyRound size={17} />
                <span>Verify &amp; Activate Terminal</span>
                <ArrowRight size={16} />
              </>
            )}
          </button>
        </form>

        {/* Support Helpline Footer */}
        <div
          style={{
            marginTop: '1.75rem',
            paddingTop: '1.25rem',
            borderTop: '1px solid rgba(51, 65, 85, 0.6)',
            textAlign: 'center',
            fontSize: '0.75rem',
            color: '#64748b',
            display: 'flex',
            flexDirection: 'column',
            gap: '4px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px', color: '#94a3b8' }}>
            <PhoneCall size={13} color="#38bdf8" />
            <span>Developer / License Support: <strong>+92 3006183122</strong></span>
          </div>
          <div>Authorized Deployment for City General &amp; Maternity Hospital</div>
        </div>
      </div>
    </div>
  );
};
