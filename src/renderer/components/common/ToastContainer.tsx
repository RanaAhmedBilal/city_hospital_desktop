import React, { useState } from 'react';
import { useToastStore, ToastItem } from '../../stores/toastStore';
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle,
  Info,
  X,
  Copy,
  Check,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';

export const ToastContainer: React.FC = () => {
  const { toasts, dismissToast } = useToastStore();

  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="assertive"
      style={{
        position: 'fixed',
        top: '1rem',
        right: '1.25rem',
        zIndex: 99999,
        display: 'flex',
        flexDirection: 'column',
        gap: '0.625rem',
        maxWidth: '440px',
        width: 'calc(100vw - 2.5rem)',
        pointerEvents: 'none',
      }}
    >
      {toasts.map((toast) => (
        <ToastCard key={toast.id} toast={toast} onDismiss={() => dismissToast(toast.id)} />
      ))}
    </div>
  );
};

interface ToastCardProps {
  toast: ToastItem;
  onDismiss: () => void;
}

const ToastCard: React.FC<ToastCardProps> = ({ toast, onDismiss }) => {
  const [showDetails, setShowDetails] = useState(false);
  const [copied, setCopied] = useState(false);

  const getTheme = () => {
    switch (toast.type) {
      case 'error':
        return {
          borderColor: 'rgba(244, 63, 94, 0.45)',
          bgColor: '#1a1016',
          iconColor: '#f43f5e',
          icon: <AlertCircle size={20} color="#f43f5e" style={{ flexShrink: 0 }} />,
          headerColor: '#fecdd3',
        };
      case 'warning':
        return {
          borderColor: 'rgba(251, 191, 36, 0.45)',
          bgColor: '#1c170d',
          iconColor: '#fbbf24',
          icon: <AlertTriangle size={20} color="#fbbf24" style={{ flexShrink: 0 }} />,
          headerColor: '#fef3c7',
        };
      case 'success':
        return {
          borderColor: 'rgba(52, 211, 153, 0.45)',
          bgColor: '#0d1915',
          iconColor: '#34d399',
          icon: <CheckCircle size={20} color="#34d399" style={{ flexShrink: 0 }} />,
          headerColor: '#d1fae5',
        };
      case 'info':
      default:
        return {
          borderColor: 'rgba(56, 189, 248, 0.45)',
          bgColor: '#0c1626',
          iconColor: '#38bdf8',
          icon: <Info size={20} color="#38bdf8" style={{ flexShrink: 0 }} />,
          headerColor: '#e0f2fe',
        };
    }
  };

  const theme = getTheme();

  const handleCopyDetails = (e: React.MouseEvent) => {
    e.stopPropagation();
    const detailsStr =
      typeof toast.details === 'object'
        ? JSON.stringify(toast.details, null, 2)
        : String(toast.details || toast.message);

    navigator.clipboard.writeText(detailsStr).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  return (
    <div
      style={{
        pointerEvents: 'auto',
        backgroundColor: theme.bgColor,
        border: `1px solid ${theme.borderColor}`,
        borderRadius: 'var(--radius-md, 10px)',
        boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.6), 0 8px 10px -6px rgba(0, 0, 0, 0.4)',
        padding: '0.875rem 1rem',
        color: 'var(--text-primary, #f8fafc)',
        display: 'flex',
        flexDirection: 'column',
        gap: '0.5rem',
        backdropFilter: 'blur(12px)',
        animation: 'slideInRight 0.25s cubic-bezier(0.16, 1, 0.3, 1)',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.75rem' }}>
        <div style={{ marginTop: '0.1rem' }}>{theme.icon}</div>

        <div style={{ flex: 1, minWidth: 0 }}>
          {toast.title && (
            <div
              style={{
                fontSize: '0.875rem',
                fontWeight: 600,
                color: theme.headerColor,
                marginBottom: '0.2rem',
                lineHeight: 1.3,
              }}
            >
              {toast.title}
            </div>
          )}
          <div
            style={{
              fontSize: '0.825rem',
              color: 'var(--text-primary, #f8fafc)',
              lineHeight: 1.4,
              wordBreak: 'break-word',
            }}
          >
            {toast.message}
          </div>

          {toast.action && (
            <button
              onClick={() => {
                toast.action?.onClick();
                onDismiss();
              }}
              style={{
                marginTop: '0.5rem',
                padding: '0.3rem 0.65rem',
                backgroundColor: 'rgba(255, 255, 255, 0.1)',
                border: `1px solid ${theme.borderColor}`,
                borderRadius: 'var(--radius-sm, 6px)',
                color: theme.headerColor,
                fontSize: '0.775rem',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              {toast.action.label}
            </button>
          )}

          {toast.details && (
            <div style={{ marginTop: '0.4rem' }}>
              <button
                onClick={() => setShowDetails(!showDetails)}
                style={{
                  background: 'none',
                  border: 'none',
                  padding: 0,
                  color: 'var(--text-muted, #64748b)',
                  fontSize: '0.75rem',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.25rem',
                  cursor: 'pointer',
                  textDecoration: 'underline',
                }}
              >
                {showDetails ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
                {showDetails ? 'Hide details' : 'Technical details'}
              </button>

              {showDetails && (
                <div
                  style={{
                    marginTop: '0.4rem',
                    padding: '0.5rem',
                    backgroundColor: 'rgba(0, 0, 0, 0.35)',
                    borderRadius: '4px',
                    fontSize: '0.725rem',
                    fontFamily: 'var(--font-mono, monospace)',
                    color: 'var(--text-secondary, #94a3b8)',
                    maxHeight: '120px',
                    overflowY: 'auto',
                    position: 'relative',
                  }}
                >
                  <button
                    onClick={handleCopyDetails}
                    title="Copy details"
                    style={{
                      position: 'absolute',
                      top: '4px',
                      right: '4px',
                      background: 'rgba(255, 255, 255, 0.1)',
                      border: 'none',
                      borderRadius: '3px',
                      padding: '2px 4px',
                      color: 'var(--text-primary, #fff)',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '2px',
                      fontSize: '0.675rem',
                    }}
                  >
                    {copied ? <Check size={10} color="#34d399" /> : <Copy size={10} />}
                    {copied ? 'Copied' : 'Copy'}
                  </button>
                  <pre style={{ margin: 0, whiteSpace: 'pre-wrap', wordBreak: 'break-all' }}>
                    {typeof toast.details === 'object'
                      ? JSON.stringify(toast.details, null, 2)
                      : String(toast.details)}
                  </pre>
                </div>
              )}
            </div>
          )}
        </div>

        <button
          onClick={onDismiss}
          aria-label="Dismiss notification"
          style={{
            background: 'none',
            border: 'none',
            padding: '2px',
            cursor: 'pointer',
            color: 'var(--text-muted, #64748b)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            borderRadius: '4px',
            transition: 'color 0.15s ease',
          }}
          onMouseEnter={(e) => (e.currentTarget.style.color = '#fff')}
          onMouseLeave={(e) => (e.currentTarget.style.color = 'var(--text-muted, #64748b)')}
        >
          <X size={16} />
        </button>
      </div>
    </div>
  );
};
