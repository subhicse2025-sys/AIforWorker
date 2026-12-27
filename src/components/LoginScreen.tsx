import React, { useState } from 'react';
import {
  CheckCircle2,
  ShieldCheck,
  ScanEye,
  ArrowRight,
  UserCheck,
  HardHat,
  Sparkles,
  FileCheck2,
} from 'lucide-react';
import { UserProfile, UserRole } from '../types';
import { DEMO_USERS, TEAM_MEMBERS } from '../data/presets';

interface LoginScreenProps {
  onLogin: (user: UserProfile) => void;
}

export const LoginScreen: React.FC<LoginScreenProps> = ({ onLogin }) => {
  const [selectedRole, setSelectedRole] = useState<UserRole>('worker');
  const [employeeName, setEmployeeName] = useState(DEMO_USERS.worker.name);
  const [employeeCode, setEmployeeCode] = useState(DEMO_USERS.worker.employeeCode);
  const [shift, setShift] = useState('Shift A (06:00 – 14:00)');

  const handleSelectPreset = (role: UserRole) => {
    setSelectedRole(role);
    const preset = DEMO_USERS[role];
    setEmployeeName(preset.name);
    setEmployeeCode(preset.employeeCode);
    setShift(preset.shift);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = employeeName.trim() || DEMO_USERS[selectedRole].name;
    const initials = trimmed
      .split(/\s+/)
      .slice(0, 2)
      .map((s) => s[0]?.toUpperCase() || '')
      .join('');
    onLogin({
      id: `usr-${selectedRole}-${Date.now()}`,
      name: trimmed,
      role: selectedRole,
      title:
        selectedRole === 'worker' ? 'Line Quality Inspector' : 'QA Shift Supervisor',
      employeeCode: employeeCode.trim() || DEMO_USERS[selectedRole].employeeCode,
      shift,
      avatarInitials: initials || (selectedRole === 'worker' ? 'WK' : 'SV'),
    });
  };

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-slate-950">
      {/* Left Industrial Hero Panel */}
      <div className="relative lg:w-[54%] p-8 lg:p-14 flex flex-col justify-between overflow-hidden bg-gradient-to-br from-slate-950 via-slate-900 to-[#0d2240] text-white">
        {/* Subtle Grid Overlay */}
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.07]"
          style={{
            backgroundImage:
              'linear-gradient(to right, #94a3b8 1px, transparent 1px), linear-gradient(to bottom, #94a3b8 1px, transparent 1px)',
            backgroundSize: '38px 38px',
          }}
        />
        <div className="pointer-events-none absolute -top-24 -right-24 w-96 h-96 rounded-full bg-blue-600/20 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 -left-24 w-80 h-80 rounded-full bg-pink-500/15 blur-3xl" />

        {/* Header */}
        <div className="relative z-10 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-600 flex items-center justify-center shadow-lg shadow-blue-600/30">
              <ScanEye className="w-5 h-5 text-white" />
            </div>
            <div>
              <div className="font-bold text-base tracking-tight">Factory Quality Inspector</div>
              <div className="text-[11px] uppercase tracking-wider text-pink-300 font-medium">
                Team NexaTech
              </div>
            </div>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-500/15 border border-blue-400/30 px-3 py-1 text-xs font-medium text-blue-200">
            <Sparkles className="w-3.5 h-3.5 text-pink-300" />
            Quality Control
          </span>
        </div>

        {/* Center Pitch */}
        <div className="relative z-10 my-10 lg:my-0 max-w-xl">
          <div className="inline-flex items-center gap-2 text-xs font-mono uppercase tracking-widest text-blue-300 mb-4">
            <span className="w-6 h-px bg-blue-400" />
            AI for Every Worker
          </div>
          <h1 className="text-3xl sm:text-4xl lg:text-[42px] font-bold leading-[1.12] tracking-tight mb-5">
            Smarter Inspections,{' '}
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 via-sky-300 to-pink-300">
              Better Quality,
            </span>{' '}
            Faster Decisions.
          </h1>
          <p className="text-slate-300 text-sm sm:text-base leading-relaxed mb-8">
            An evidence-based industrial inspection copilot that pairs multi-image computer vision
            defect detection with automated quality standards, real-time contradiction checking,
            and human-in-the-loop supervisor approval.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {[
              {
                icon: ScanEye,
                title: 'AI Vision Analysis',
                desc: 'Scratches, cracks, dents & chips mapped in real time',
              },
              {
                icon: ShieldCheck,
                title: 'Data Integrity First',
                desc: 'Flags missing fields & note-vs-image contradictions',
              },
              {
                icon: FileCheck2,
                title: 'Instant PDF Reports',
                desc: 'Timestamped certificates with digital signatures',
              },
            ].map((item) => (
              <div
                key={item.title}
                className="rounded-xl bg-white/[0.05] border border-white/10 p-3.5 backdrop-blur-sm"
              >
                <item.icon className="w-4.5 h-4.5 text-blue-400 mb-2" />
                <div className="text-xs font-semibold text-white mb-0.5">{item.title}</div>
                <div className="text-[11px] text-slate-400 leading-snug">{item.desc}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Footer Team Line */}
        <div className="relative z-10 pt-4 border-t border-white/10 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
          <span>Interactive Prototype Mode</span>
          <span className="text-slate-300/90">{TEAM_MEMBERS.join(' • ')}</span>
        </div>
      </div>

      {/* Right Login Card */}
      <div className="lg:w-[46%] flex items-center justify-center p-6 sm:p-10 bg-slate-50">
        <div className="w-full max-w-md bg-white rounded-2xl border border-slate-200 shadow-xl shadow-slate-200/60 p-7 sm:p-8">
          <div className="mb-6">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-mono font-medium uppercase tracking-wider text-blue-600 bg-blue-50 px-2.5 py-1 rounded-md mb-3">
              Step 1 of 10 • Worker Authentication
            </span>
            <h2 className="text-2xl font-bold text-slate-900 tracking-tight">
              Sign in to Inspection Station
            </h2>
            <p className="text-sm text-slate-500 mt-1">
              Select a role profile to launch the quality control workflow.
            </p>
          </div>

          {/* Role Quick Selector */}
          <div className="grid grid-cols-2 gap-3 mb-5">
            <button
              type="button"
              onClick={() => handleSelectPreset('worker')}
              className={`group relative rounded-xl border p-3.5 text-left transition-all cursor-pointer ${
                selectedRole === 'worker'
                  ? 'border-blue-600 bg-blue-50/70 ring-2 ring-blue-600/15'
                  : 'border-slate-200 hover:border-slate-300 bg-white'
              }`}
            >
              <div className="flex items-center justify-between mb-1.5">
                <div
                  className={`w-8 h-8 rounded-lg flex items-center justify-center ${
                    selectedRole === 'worker'
                      ? 'bg-blue-600 text-white'
                      : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  <HardHat className="w-4 h-4" />
                </div>
                {selectedRole === 'worker' && (
                  <CheckCircle2 className="w-4 h-4 text-blue-600" />
                )}
              </div>
              <div className="text-sm font-semibold text-slate-900">Worker</div>
              <div className="text-[11px] text-slate-500">Inspect & review</div>
            </button>

            <button
              type="button"
              onClick={() => handleSelectPreset('supervisor')}
              className={`group relative rounded-xl border p-3.5 text-left transition-all cursor-pointer ${
                selectedRole === 'supervisor'
                  ? 'border-pink-500 bg-pink-50/60 ring-2 ring-pink-500/15'
                  : 'border-slate-200 hover:border-slate-300 bg-white'
              }`}
            >
              <div className="flex items-center justify-between mb-1.5">
                <div
                  className={`w-8 h-8 rounded-lg flex items-center justify-center ${
                    selectedRole === 'supervisor'
                      ? 'bg-pink-600 text-white'
                      : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  <UserCheck className="w-4 h-4" />
                </div>
                {selectedRole === 'supervisor' && (
                  <CheckCircle2 className="w-4 h-4 text-pink-600" />
                )}
              </div>
              <div className="text-sm font-semibold text-slate-900">Supervisor</div>
              <div className="text-[11px] text-slate-500">Verify & approve</div>
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Full Name
              </label>
              <input
                type="text"
                value={employeeName}
                onChange={(e) => setEmployeeName(e.target.value)}
                placeholder="e.g. Worker 1"
                className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Employee ID
                </label>
                <input
                  type="text"
                  value={employeeCode}
                  onChange={(e) => setEmployeeCode(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm font-mono text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Active Shift
                </label>
                <select
                  value={shift}
                  onChange={(e) => setShift(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-2.5 py-2.5 text-sm text-slate-900 bg-white focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                >
                  <option>Shift A (06:00 – 14:00)</option>
                  <option>Shift B (14:00 – 22:00)</option>
                  <option>Shift C (22:00 – 06:00)</option>
                </select>
              </div>
            </div>

            <button
              type="submit"
              className="w-full mt-2 inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white font-semibold py-3 px-4 text-sm shadow-lg shadow-blue-600/25 transition-colors cursor-pointer"
            >
              Launch {selectedRole === 'worker' ? 'Worker Dashboard' : 'Supervisor Console'}
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          <p className="mt-5 text-[11px] text-center text-slate-500">
            Demo Tip: You can switch between <strong>Worker</strong> and{' '}
            <strong>Supervisor</strong> roles anytime from the top bar.
          </p>
        </div>
      </div>
    </div>
  );
};
