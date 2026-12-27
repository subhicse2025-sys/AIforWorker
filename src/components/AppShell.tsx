import React, { useState } from 'react';
import {
  LayoutDashboard,
  ScanEye,
  ShieldAlert,
  FileCheck2,
  ClipboardList,
  Archive,
  SlidersHorizontal,
  Layers,
  Bell,
  LogOut,
  HardHat,
  UserCheck,
  Check,
  Menu,
  X,
  AlertTriangle,
  AlertCircle,
  Info,
} from 'lucide-react';
import { AppView, InspectionRecord, SmartAlert, UserProfile, UserRole } from '../types';

interface AppShellProps {
  user: UserProfile;
  activeView: AppView;
  activeRecord: InspectionRecord | null;
  pendingSupervisorCount: number;
  alerts: SmartAlert[];
  databaseStatus: 'connecting' | 'connected' | 'offline';
  onNavigate: (view: AppView) => void;
  onSwitchRole: (role: UserRole) => void;
  onLogout: () => void;
  onAlertClick: (alert: SmartAlert) => void;
  onMarkAllAlertsRead: () => void;
  children: React.ReactNode;
}

const WORKFLOW_STEPS = [
  { num: 1, label: 'Login', view: null },
  { num: 2, label: 'Task', view: 'dashboard' as AppView },
  { num: 3, label: 'Capture', view: 'dashboard' as AppView },
  { num: 4, label: 'AI Scan', view: 'inspection_results' as AppView },
  { num: 5, label: 'Defects', view: 'inspection_results' as AppView },
  { num: 6, label: 'Checklist', view: 'verification' as AppView },
  { num: 7, label: 'Integrity', view: 'verification' as AppView },
  { num: 8, label: 'Review', view: 'verification' as AppView },
  { num: 9, label: 'Approval', view: 'verification' as AppView },
  { num: 10, label: 'Report', view: 'final_report' as AppView },
];

export const AppShell: React.FC<AppShellProps> = ({
  user,
  activeView,
  activeRecord,
  pendingSupervisorCount,
  alerts,
  databaseStatus,
  onNavigate,
  onSwitchRole,
  onLogout,
  onAlertClick,
  onMarkAllAlertsRead,
  children,
}) => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [alertsOpen, setAlertsOpen] = useState(false);

  const unreadCount = alerts.filter((a) => a.unread).length;
  const inWorkflow =
    activeRecord &&
    (activeView === 'inspection_results' ||
      activeView === 'verification' ||
      activeView === 'final_report');

  const navItems: {
    group: string;
    items: {
      id: AppView;
      label: string;
      icon: React.FC<{ className?: string }>;
      badge?: number;
      disabled?: boolean;
      hint?: string;
    }[];
  }[] = [
    {
      group: 'Core Workflow',
      items: [
        { id: 'dashboard', label: 'Worker Dashboard', icon: LayoutDashboard },
        {
          id: 'inspection_results',
          label: 'AI Inspection Results',
          icon: ScanEye,
          disabled: !activeRecord,
          hint: 'Screen 2',
        },
        {
          id: 'verification',
          label: 'Quality Verification',
          icon: ShieldAlert,
          disabled: !activeRecord,
          hint: 'Screen 3',
        },
        {
          id: 'final_report',
          label: 'Final Report',
          icon: FileCheck2,
          disabled: !activeRecord,
          hint: 'Screen 4',
        },
      ],
    },
    {
      group: 'Operations & Admin',
      items: [
        {
          id: 'supervisor_queue',
          label: 'Supervisor Queue',
          icon: ClipboardList,
          badge: pendingSupervisorCount || undefined,
        },
        { id: 'archive', label: 'Reports Archive', icon: Archive },
        { id: 'standards', label: 'Standards Config', icon: SlidersHorizontal },
        { id: 'architecture', label: 'System & Roadmap', icon: Layers },
      ],
    },
  ];

  const SidebarContent = () => (
    <div className="flex flex-col h-full bg-slate-900 text-slate-100">
      {/* Brand */}
      <div className="px-5 py-4 border-b border-slate-800 flex items-center justify-between">
        <button
          onClick={() => onNavigate('dashboard')}
          className="flex items-center gap-2.5 text-left cursor-pointer"
        >
          <div className="w-9 h-9 rounded-lg bg-blue-600 flex items-center justify-center shrink-0 shadow-md shadow-blue-600/30">
            <ScanEye className="w-5 h-5 text-white" />
          </div>
          <div className="leading-tight">
            <div className="text-sm font-bold tracking-tight text-white">
              Factory QA AI
            </div>
            <div className="text-[10px] font-medium uppercase tracking-wider text-pink-300">
              Team NexaTech
            </div>
          </div>
        </button>
        <button
          className="lg:hidden text-slate-400 hover:text-white"
          onClick={() => setSidebarOpen(false)}
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Nav Groups */}
      <nav className="flex-1 px-3 py-4 space-y-5 overflow-y-auto">
        {navItems.map((group) => (
          <div key={group.group}>
            <div className="px-3 mb-2 text-[10px] font-semibold uppercase tracking-widest text-slate-500">
              {group.group}
            </div>
            <div className="space-y-1">
              {group.items.map((item) => {
                const Icon = item.icon;
                const active = activeView === item.id;
                return (
                  <button
                    key={item.id}
                    disabled={item.disabled}
                    onClick={() => {
                      onNavigate(item.id);
                      setSidebarOpen(false);
                    }}
                    className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                      active
                        ? 'bg-blue-600 text-white shadow-sm'
                        : item.disabled
                        ? 'text-slate-600 cursor-not-allowed'
                        : 'text-slate-300 hover:bg-slate-800 hover:text-white cursor-pointer'
                    }`}
                  >
                    <span className="flex items-center gap-2.5 truncate">
                      <Icon className="w-4 h-4 shrink-0" />
                      <span className="truncate">{item.label}</span>
                    </span>
                    {item.badge !== undefined && (
                      <span className="ml-2 px-1.5 py-0.5 text-[10px] font-bold rounded-full bg-pink-500 text-white">
                        {item.badge}
                      </span>
                    )}
                    {!item.badge && item.hint && !active && !item.disabled && (
                      <span className="text-[10px] font-mono text-slate-500">
                        {item.hint}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      {/* Active User Footer */}
      <div className="p-3 border-t border-slate-800">
        <div className="flex items-center gap-2.5 px-2 py-2 rounded-lg bg-slate-800/70">
          <div
            className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold shrink-0 ${
              user.role === 'supervisor'
                ? 'bg-pink-500/20 text-pink-300 ring-1 ring-pink-400/40'
                : 'bg-blue-500/20 text-blue-300 ring-1 ring-blue-400/40'
            }`}
          >
            {user.avatarInitials}
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-xs font-semibold text-white truncate">{user.name}</div>
            <div className="text-[10px] text-slate-400 truncate">
              {user.employeeCode} • {user.role === 'supervisor' ? 'Supervisor' : 'Worker'}
            </div>
          </div>
          <button
            onClick={onLogout}
            title="Sign out"
            className="p-1.5 text-slate-400 hover:text-white hover:bg-slate-700 rounded-md cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
          </button>
        </div>
        <div className="mt-2 px-2 flex items-center justify-between text-[10px] text-slate-500">
          <span className="font-mono text-emerald-400/90">● Prototype</span>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#f4f6f9]">
      {/* Desktop Sidebar */}
      <aside className="no-print hidden lg:block w-64 shrink-0 sticky top-0 h-screen">
        <SidebarContent />
      </aside>

      {/* Mobile Drawer */}
      {sidebarOpen && (
        <div className="no-print fixed inset-0 z-50 lg:hidden flex">
          <div className="w-64 h-full shadow-2xl">
            <SidebarContent />
          </div>
          <div
            className="flex-1 bg-slate-900/60 backdrop-blur-xs"
            onClick={() => setSidebarOpen(false)}
          />
        </div>
      )}

      {/* Main Column */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Bar */}
        <header className="no-print sticky top-0 z-30 h-14 bg-white border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-1.5 rounded-lg text-slate-600 hover:bg-slate-100"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="text-sm sm:text-base font-bold text-slate-900 truncate">
                  {activeView === 'dashboard' && 'Worker Dashboard & Task Launcher'}
                  {activeView === 'inspection_results' && 'AI Inspection Results'}
                  {activeView === 'verification' && 'Quality Verification & Data Integrity'}
                  {activeView === 'final_report' && 'Final Inspection Report'}
                  {activeView === 'supervisor_queue' && 'Supervisor Review Queue'}
                  {activeView === 'archive' && 'Reports Archive'}
                  {activeView === 'standards' && 'Quality Standards Configuration'}
                  {activeView === 'architecture' && 'System Architecture & Roadmap'}
                </h1>
                {activeRecord && inWorkflow && (
                  <span className="hidden sm:inline-flex items-center px-2 py-0.5 rounded-md bg-slate-100 border border-slate-200 text-[11px] font-mono text-slate-700">
                    {activeRecord.productId || 'UNASSIGNED-ID'}
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Right Controls */}
          <div className="flex items-center gap-2 sm:gap-3">
            <div
              className="hidden md:inline-flex items-center gap-1.5 text-[10px] text-slate-600"
              title={`MongoDB ${databaseStatus}`}
            >
              <span
                className={`w-2 h-2 rounded-full ${
                  databaseStatus === 'connected'
                    ? 'bg-emerald-500'
                    : databaseStatus === 'offline'
                    ? 'bg-rose-500'
                    : 'bg-amber-500'
                }`}
              />
              MongoDB {databaseStatus}
            </div>

            {/* Role Switcher (Demo Convenience) */}
            <div className="hidden sm:flex items-center bg-slate-100 p-0.5 rounded-lg border border-slate-200">
              <button
                onClick={() => onSwitchRole('worker')}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium transition-all cursor-pointer ${
                  user.role === 'worker'
                    ? 'bg-white text-blue-700 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <HardHat className="w-3.5 h-3.5" />
                Worker
              </button>
              <button
                onClick={() => onSwitchRole('supervisor')}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium transition-all cursor-pointer ${
                  user.role === 'supervisor'
                    ? 'bg-white text-pink-700 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <UserCheck className="w-3.5 h-3.5" />
                Supervisor
              </button>
            </div>

            {/* Smart Alerts Popover */}
            <div className="relative">
              <button
                onClick={() => setAlertsOpen((o) => !o)}
                className="relative p-2 rounded-lg text-slate-600 hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
                title="Smart Alerts"
              >
                <Bell className="w-4.5 h-4.5" />
                {unreadCount > 0 && (
                  <span className="absolute top-1 right-1 w-4 h-4 rounded-full bg-red-500 text-white text-[9px] font-bold flex items-center justify-center">
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </span>
                )}
              </button>

              {alertsOpen && (
                <>
                  <div
                    className="fixed inset-0 z-40"
                    onClick={() => setAlertsOpen(false)}
                  />
                  <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-white rounded-xl shadow-2xl border border-slate-200 z-50 overflow-hidden">
                    <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between">
                      <span className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                        Smart Alerts ({unreadCount})
                      </span>
                      {unreadCount > 0 && (
                        <button
                          onClick={onMarkAllAlertsRead}
                          className="text-[11px] font-medium text-blue-600 hover:text-blue-700 cursor-pointer"
                        >
                          Mark all read
                        </button>
                      )}
                    </div>
                    <div className="max-h-80 overflow-y-auto divide-y divide-slate-100">
                      {alerts.length === 0 ? (
                        <div className="px-4 py-8 text-center text-xs text-slate-400">
                          All clear — no active inspection alerts.
                        </div>
                      ) : (
                        alerts.map((alert) => (
                          <button
                            key={alert.id}
                            onClick={() => {
                              onAlertClick(alert);
                              setAlertsOpen(false);
                            }}
                            className={`w-full text-left px-4 py-3 hover:bg-slate-50 transition-colors flex gap-2.5 cursor-pointer ${
                              alert.unread ? 'bg-blue-50/40' : ''
                            }`}
                          >
                            <div className="mt-0.5 shrink-0">
                              {alert.type === 'critical' && (
                                <AlertCircle className="w-4 h-4 text-red-500" />
                              )}
                              {alert.type === 'warning' && (
                                <AlertTriangle className="w-4 h-4 text-amber-500" />
                              )}
                              {alert.type === 'info' && (
                                <Info className="w-4 h-4 text-blue-500" />
                              )}
                              {alert.type === 'success' && (
                                <Check className="w-4 h-4 text-emerald-500" />
                              )}
                            </div>
                            <div className="min-w-0 flex-1">
                              <div className="text-xs font-semibold text-slate-900">
                                {alert.title}
                              </div>
                              <div className="text-[11px] text-slate-600 mt-0.5 leading-snug">
                                {alert.message}
                              </div>
                              <div className="text-[10px] text-slate-400 mt-1 font-mono">
                                {new Date(alert.timestamp).toLocaleTimeString([], {
                                  hour: '2-digit',
                                  minute: '2-digit',
                                })}
                              </div>
                            </div>
                          </button>
                        ))
                      )}
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        </header>

        {/* 10-Step Workflow Progress Bar (shown inside an active inspection) */}
        {inWorkflow && activeRecord && (
          <div className="no-print bg-white border-b border-slate-200 px-4 sm:px-6 py-2.5 overflow-x-auto">
            <div className="flex items-center gap-1 min-w-max max-w-6xl mx-auto">
              {WORKFLOW_STEPS.map((step, idx) => {
                const completed = step.num < activeRecord.currentStep;
                const current = step.num === activeRecord.currentStep;
                const isTargetActive = step.view === activeView;
                const canClick =
                  step.view !== null && step.num <= Math.max(activeRecord.currentStep, 10);
                return (
                  <React.Fragment key={step.num}>
                    <button
                      disabled={!canClick}
                      onClick={() => step.view && onNavigate(step.view)}
                      className={`flex items-center gap-1.5 px-2 py-1 rounded-md text-[11px] font-medium transition-colors ${
                        current || isTargetActive
                          ? 'bg-blue-50 text-blue-700 ring-1 ring-blue-200'
                          : completed
                          ? 'text-emerald-700 hover:bg-emerald-50 cursor-pointer'
                          : canClick
                          ? 'text-slate-500 hover:bg-slate-100 cursor-pointer'
                          : 'text-slate-400'
                      }`}
                    >
                      <span
                        className={`w-4.5 h-4.5 rounded-full flex items-center justify-center text-[10px] font-bold ${
                          completed
                            ? 'bg-emerald-600 text-white'
                            : current
                            ? 'bg-blue-600 text-white'
                            : 'bg-slate-200 text-slate-600'
                        }`}
                      >
                        {completed ? <Check className="w-2.5 h-2.5" /> : step.num}
                      </span>
                      <span>{step.label}</span>
                    </button>
                    {idx < WORKFLOW_STEPS.length - 1 && (
                      <div
                        className={`w-3 h-px ${
                          completed ? 'bg-emerald-300' : 'bg-slate-200'
                        }`}
                      />
                    )}
                  </React.Fragment>
                );
              })}
            </div>
          </div>
        )}

        {/* Main Content */}
        <main className="flex-1 p-4 sm:p-6 max-w-[1440px] w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
};
