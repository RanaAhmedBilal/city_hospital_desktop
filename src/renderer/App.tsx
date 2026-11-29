import React, { useState, useEffect } from 'react';
import { useAuthStore } from './stores/authStore';
import { invokeIpc } from './lib/ipc';
import { Navbar } from './components/layout/Navbar';
import { Sidebar } from './components/layout/Sidebar';
import { PatientSafetyBanner } from './components/layout/PatientSafetyBanner';
import { LoginPage } from './pages/auth/LoginPage';
import { DashboardPage } from './pages/dashboard/DashboardPage';
import { PatientListPage } from './pages/patients/PatientListPage';
import { PatientProfilePage } from './pages/patients/PatientProfilePage';
import { VisitQueuePage } from './pages/visits/VisitQueuePage';
import { VitalsTriagePage } from './pages/vitals/VitalsTriagePage';
import { LabOrdersPage } from './pages/lab/LabOrdersPage';
import { BillingPage } from './pages/billing/BillingPage';
import { ReportsPage } from './pages/reports/ReportsPage';
import { AdminMasterPage } from './pages/admin/AdminMasterPage';
import { AuditTrailPage } from './pages/admin/AuditTrailPage';
import { LicenseActivationPage } from './pages/auth/LicenseActivationPage';
import { ErrorBoundary } from './components/common/ErrorBoundary';
import { LicenseStatusDto } from '../shared/types';

export const App: React.FC = () => {
  const { user, token, logout, setUser } = useAuthStore();
  const [isValidating, setIsValidating] = useState<boolean>(!!token);
  const [licenseStatus, setLicenseStatus] = useState<LicenseStatusDto | null>(null);
  const [isCheckingLicense, setIsCheckingLicense] = useState<boolean>(true);
  const [activeTab, setActiveTab] = useState<string>('dashboard');
  const [selectedPatientProfileId, setSelectedPatientProfileId] = useState<string | null>(null);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState<boolean>(false);
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState<boolean>(false);

  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth < 1024) {
        setIsSidebarCollapsed(false);
      }
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const handleToggleSidebar = () => {
    if (window.innerWidth < 1024) {
      setIsMobileSidebarOpen(!isMobileSidebarOpen);
    } else {
      setIsSidebarCollapsed(!isSidebarCollapsed);
    }
  };

  // Check Hardware License Status on Startup
  useEffect(() => {
    invokeIpc<LicenseStatusDto>('license:get-status')
      .then((res) => {
        if (res.success && res.data) {
          setLicenseStatus(res.data);
        } else {
          setLicenseStatus({
            isLicensed: false,
            machineId: '',
            reason: res.error || 'Failed to query hardware license status.',
          });
        }
      })
      .catch((err) => {
        setLicenseStatus({
          isLicensed: false,
          machineId: '',
          reason: err?.message || 'Error communicating with license service.',
        });
      })
      .finally(() => {
        setIsCheckingLicense(false);
      });
  }, []);

  useEffect(() => {
    if (token) {
      invokeIpc('auth:get-current-user').then((res) => {
        if (res.success && res.data) {
          setUser(res.data, token);
        } else {
          logout();
        }
        setIsValidating(false);
      });
    } else {
      setIsValidating(false);
    }
  }, []);

  if (isCheckingLicense) {
    return (
      <div
        style={{
          minHeight: '100vh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: '#0a0f1d',
          color: '#94a3b8',
        }}
      >
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.75rem' }}>
          <div style={{ width: '36px', height: '36px', border: '3px solid rgba(56, 189, 248, 0.2)', borderTopColor: '#38bdf8', borderRadius: '50%', animation: 'spin 1s linear infinite' }} />
          <div style={{ fontSize: '0.9rem', color: '#38bdf8', fontWeight: 600 }}>Verifying hardware terminal security...</div>
        </div>
      </div>
    );
  }

  // If machine is not licensed or copy-pasted to another computer, block entry with LicenseActivationPage
  if (!licenseStatus || !licenseStatus.isLicensed) {
    return (
      <LicenseActivationPage
        licenseStatus={licenseStatus || { isLicensed: false, machineId: '', reason: 'Activation required.' }}
        onActivated={(updated) => setLicenseStatus(updated)}
      />
    );
  }

  if (isValidating) {
    return (
      <div
        style={{
          minHeight: '100vh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: 'var(--bg-main)',
          color: 'var(--text-secondary)',
        }}
      >
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.75rem' }}>
          <div style={{ fontSize: '0.9rem', color: 'var(--primary-400)' }}>Verifying session credentials...</div>
        </div>
      </div>
    );
  }

  if (!user) {
    return <LoginPage />;
  }

  const renderContent = () => {
    if (selectedPatientProfileId) {
      return (
        <PatientProfilePage
          patientId={selectedPatientProfileId}
          onBack={() => setSelectedPatientProfileId(null)}
          onSelectVisitForConsultation={() => {
            setSelectedPatientProfileId(null);
            setActiveTab('vitals');
          }}
        />
      );
    }

    switch (activeTab) {
      case 'dashboard':
        return <DashboardPage onNavigate={(tab) => setActiveTab(tab)} />;
      case 'patients':
        return (
          <PatientListPage
            onSelectPatient={() => setActiveTab('visits')}
            onOpenProfile={(id) => setSelectedPatientProfileId(id)}
          />
        );
      case 'visits':
        return (
          <VisitQueuePage
            onNavigateToVitals={() => setActiveTab('vitals')}
            onNavigateToLab={() => setActiveTab('lab')}
            onNavigateToBilling={() => setActiveTab('billing')}
            onNavigateToPatients={() => setActiveTab('patients')}
          />
        );
      case 'vitals':
        return (
          <VitalsTriagePage
            onNavigateToBilling={() => setActiveTab('billing')}
            onNavigateToLab={() => setActiveTab('lab')}
          />
        );
      case 'lab':
        return (
          <LabOrdersPage
            onNavigateToBilling={() => setActiveTab('billing')}
            onNavigateToQueue={() => setActiveTab('visits')}
          />
        );
      case 'billing':
        return <BillingPage />;
      case 'reports':
        return <ReportsPage />;
      case 'masters':
        return <AdminMasterPage />;
      case 'audit':
        return <AuditTrailPage />;
      default:
        return <DashboardPage onNavigate={(tab) => setActiveTab(tab)} />;
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100vh', width: '100vw', overflow: 'hidden' }}>
      <Navbar onToggleSidebar={handleToggleSidebar} />

      <div style={{ display: 'flex', flex: 1, overflow: 'hidden', position: 'relative' }}>
        <Sidebar
          activeTab={activeTab}
          isCollapsed={isSidebarCollapsed}
          isMobileOpen={isMobileSidebarOpen}
          onCloseMobile={() => setIsMobileSidebarOpen(false)}
          setActiveTab={(tab) => {
            setSelectedPatientProfileId(null);
            setActiveTab(tab);
          }}
        />

        <main
          className="app-main-content"
          style={{
            flex: 1,
            backgroundColor: 'var(--bg-main)',
            overflowY: 'auto',
            padding: '1.25rem 1.75rem',
            minWidth: 0,
          }}
        >
          {/* Patient Safety Banner rendered globally across clinical workflows */}
          <PatientSafetyBanner />

          <ErrorBoundary
            fallbackTitle="Module Render Error"
            fallbackMessage="An unexpected error occurred while rendering this clinical section. You can return to the Dashboard or retry without losing the application frame."
            onReset={() => {
              setSelectedPatientProfileId(null);
              setActiveTab('dashboard');
            }}
          >
            {renderContent()}
          </ErrorBoundary>
        </main>
      </div>
    </div>
  );
};
