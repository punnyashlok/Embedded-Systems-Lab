import { useEffect, useState } from 'react';
import { LabProvider, useLab } from './context/LabContext';
import { TopBar } from './components/TopBar';
import { SidebarNav } from './components/SidebarNav';
import { OverviewView } from './components/OverviewView';
import { GlossaryDrawer } from './components/GlossaryDrawer';
import { EventLogDrawer } from './components/EventLogDrawer';
import { ReportModal } from './components/ReportModal';
import { CppStudio } from './modules/CppStudio';
import { McuFundamentals } from './modules/McuFundamentals';
import { ProtocolLab } from './modules/ProtocolLab';
import { SensorLab } from './modules/SensorLab';
import { MotorControlLab } from './modules/MotorControlLab';
import { PythonDashboardLab } from './modules/PythonDashboardLab';
import { TestingDebuggingLab } from './modules/TestingDebuggingLab';
import { LAB_MODULES } from './data/modules';

function LabShell() {
  const { activeModule, setActiveModule } = useLab();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [glossaryOpen, setGlossaryOpen] = useState(false);
  const [eventLogOpen, setEventLogOpen] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);

  // Accessible keyboard shortcuts (disabled while typing in inputs/textareas)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setGlossaryOpen(false);
        setEventLogOpen(false);
        setReportOpen(false);
        setMobileMenuOpen(false);
        return;
      }

      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;

      if (e.key === '0') {
        setActiveModule('overview');
      } else if (e.key >= '1' && e.key <= '7') {
        const mod = LAB_MODULES[Number(e.key) - 1];
        if (mod) setActiveModule(mod.id);
      } else if (e.key.toLowerCase() === 'g') {
        setEventLogOpen(false);
        setGlossaryOpen((v) => !v);
      } else if (e.key.toLowerCase() === 'l') {
        setGlossaryOpen(false);
        setEventLogOpen((v) => !v);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [setActiveModule]);

  const renderActiveModule = () => {
    switch (activeModule) {
      case 'overview':
        return <OverviewView />;
      case 'cpp-studio':
        return <CppStudio />;
      case 'mcu-fundamentals':
        return <McuFundamentals />;
      case 'protocol-lab':
        return <ProtocolLab />;
      case 'sensor-sim':
        return <SensorLab />;
      case 'motor-control':
        return <MotorControlLab />;
      case 'python-dashboard':
        return <PythonDashboardLab />;
      case 'testing-debugging':
        return <TestingDebuggingLab />;
      default:
        return <OverviewView />;
    }
  };

  return (
    <div className="min-h-screen bg-[#0A0A0B] text-zinc-100 flex flex-col">
      <TopBar
        onOpenMobileMenu={() => setMobileMenuOpen(true)}
        onOpenReport={() => setReportOpen(true)}
      />

      <div className="flex flex-1">
        <SidebarNav
          mobileOpen={mobileMenuOpen}
          onCloseMobile={() => setMobileMenuOpen(false)}
          onOpenGlossary={() => setGlossaryOpen(true)}
          onOpenEventLog={() => setEventLogOpen(true)}
        />

        <main className="flex-1 min-w-0 px-6 py-10 sm:px-10 lg:px-12">
          <div className="mx-auto max-w-5xl">{renderActiveModule()}</div>
        </main>
      </div>

      <GlossaryDrawer open={glossaryOpen} onClose={() => setGlossaryOpen(false)} />
      <EventLogDrawer open={eventLogOpen} onClose={() => setEventLogOpen(false)} />
      <ReportModal open={reportOpen} onClose={() => setReportOpen(false)} />
    </div>
  );
}

export default function App() {
  return (
    <LabProvider>
      <LabShell />
    </LabProvider>
  );
}
