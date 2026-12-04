import { useNavigate } from 'react-router';
import {
  BookOpen,
  Briefcase,
  Building2,
  CircleDollarSign,
  GraduationCap,
  HeartHandshake,
  Layers,
  Sparkles,
  UserCheck,
  Users,
} from 'lucide-react';

export type EducationHubPortal =
  | 'overview'
  | 'students'
  | 'attendance'
  | 'academics'
  | 'fees'
  | 'campus'
  | 'family'
  | 'groups'
  | 'career'
  | 'ecosystem'
  | 'student-portal'
  | 'parent-portal'
  | 'teacher-portal';

interface Props {
  activeTab: EducationHubPortal;
  onSelectTab: (tab: EducationHubPortal) => void;
}

const PILLARS: {
  id: string;
  label: string;
  subtitle: string;
  tab?: EducationHubPortal;
  href?: string;
  badge?: string;
  icon: typeof Building2;
}[] = [
  { id: 'erp', label: 'Institution ERP', subtitle: 'School & college admin', tab: 'overview', icon: Building2 },
  { id: 'student', label: 'Student Portal', subtitle: 'Academic records & passes', tab: 'student-portal', icon: GraduationCap },
  { id: 'parent', label: 'Parent Portal', subtitle: 'Children, fees & notices', tab: 'parent-portal', icon: HeartHandshake },
  { id: 'teacher', label: 'Teacher Portal', subtitle: 'Classes & assessments', tab: 'teacher-portal', icon: UserCheck },
  { id: 'academy', label: 'Mana Academy', subtitle: 'Community skills & coaching', href: '/academy', badge: 'Community', icon: Sparkles },
  { id: 'lms', label: 'Learning Mgmt', subtitle: 'Quizzes, syllabus & AI', tab: 'academics', icon: BookOpen },
  { id: 'finance', label: 'Education Finance', subtitle: 'Fees, receipts & ledger', tab: 'fees', icon: CircleDollarSign },
  { id: 'alumni', label: 'Alumni & Careers', subtitle: 'Jobs, mentors & placements', tab: 'career', icon: Briefcase },
];

const SHARED_SERVICES = [
  'Identity',
  'Payments',
  'Notifications',
  'Documents',
  'Sports',
  'Events',
  'Finance',
  'Analytics',
];

export function EducationEcosystemPortalNav({ activeTab, onSelectTab }: Props) {
  const navigate = useNavigate();

  return (
    <section className="mb-6 rounded-2xl border border-slate-200 bg-gradient-to-br from-slate-900 via-blue-950 to-indigo-950 p-5 text-white shadow-md">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-2.5 py-0.5 text-[10px] font-bold tracking-wider uppercase text-blue-200">
            <Layers size={12} /> Unified Mana Education Hub
          </div>
          <h2 className="mt-1.5 text-lg font-extrabold tracking-tight text-white">
            Formal Education ERP &amp; Community Academy Ecosystem
          </h2>
          <p className="mt-0.5 text-xs text-slate-300">
            Unified entry point sharing Identity, Payments, Notifications &amp; Documents while keeping Institution ERP and Mana Academy data models strictly separate.
          </p>
        </div>
        <div className="flex items-center gap-2 text-[11px] font-semibold">
          <span className="rounded-lg bg-white/10 px-2.5 py-1 text-blue-200">
            <Users className="mr-1 inline h-3.5 w-3.5" /> 8 Portals
          </span>
        </div>
      </div>

      <div className="mt-4 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
        {PILLARS.map((pillar) => {
          const Icon = pillar.icon;
          const isActive = pillar.tab !== undefined && activeTab === pillar.tab;
          return (
            <button
              key={pillar.id}
              type="button"
              onClick={() => (pillar.href ? navigate(pillar.href) : pillar.tab && onSelectTab(pillar.tab))}
              className={`flex items-start gap-3 rounded-xl border p-3 text-left transition cursor-pointer ${
                isActive
                  ? 'border-blue-400 bg-blue-600/30 shadow-sm'
                  : 'border-white/10 bg-white/5 hover:border-white/25 hover:bg-white/10'
              }`}
            >
              <div className="rounded-lg bg-white/10 p-2 text-blue-200 shrink-0">
                <Icon size={16} />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5">
                  <span className="text-xs font-bold text-white truncate">{pillar.label}</span>
                  {pillar.badge && (
                    <span className="rounded-full bg-amber-400/20 px-1.5 py-0.2 text-[9px] font-extrabold uppercase text-amber-300">
                      {pillar.badge}
                    </span>
                  )}
                </div>
                <span className="mt-0.5 block text-[11px] text-slate-300 truncate">{pillar.subtitle}</span>
              </div>
            </button>
          );
        })}
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-1.5 border-t border-white/10 pt-3 text-[10px] font-semibold text-slate-300">
        <span className="uppercase tracking-wider text-blue-200 mr-1">Shared Mana Services:</span>
        {SHARED_SERVICES.map((svc) => (
          <span key={svc} className="rounded-md bg-white/10 px-2 py-0.5 text-white/90">
            {svc}
          </span>
        ))}
      </div>
    </section>
  );
}
