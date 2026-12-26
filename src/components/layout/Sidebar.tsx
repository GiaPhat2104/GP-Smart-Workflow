import { AnimatePresence, motion } from 'framer-motion';
import {
  ChevronLeft,
  ChevronRight,
  FileBarChart2,
  KanbanSquare,
  LayoutDashboard,
  Mail,
  Phone,
  Users,
  X,
  Zap,
} from 'lucide-react';
import { BRAND } from '../../data/brand';
import type { ViewTab } from '../../types/workflow';

export interface SidebarProps {
  activeTab: ViewTab;
  onSelectTab: (tab: ViewTab) => void;
  collapsed: boolean;
  onToggleCollapse: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

const NAV_ITEMS: Array<{ id: ViewTab; label: string; icon: typeof LayoutDashboard }> = [
  { id: 'dashboard', label: 'Tổng quan', icon: LayoutDashboard },
  { id: 'kanban', label: 'Kanban Board', icon: KanbanSquare },
  { id: 'pipeline', label: 'Pipeline CRM', icon: Users },
  { id: 'reports', label: 'Báo cáo', icon: FileBarChart2 },
];

function SidebarContent({
  activeTab,
  onSelectTab,
  collapsed,
  onToggleCollapse,
  onCloseMobile,
  isMobile = false,
}: SidebarProps & { isMobile?: boolean }) {
  const compact = !isMobile && collapsed;

  return (
    <div className="flex h-full flex-col bg-[#070C1E] text-slate-100">
      <div
        className={`flex h-16 items-center border-b border-white/[0.08] ${
          compact ? 'justify-center px-2' : 'justify-between px-4'
        }`}
      >
        <button
          type="button"
          onClick={() => {
            onSelectTab('dashboard');
            if (isMobile) onCloseMobile();
          }}
          className="flex min-w-0 items-center gap-3 text-left"
        >
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#00f0ff]/35 bg-[#080D22] p-1">
            <img src={BRAND.assets.logoMark} alt={BRAND.name} className="h-full w-full object-contain" />
          </div>
          {!compact && (
            <div className="min-w-0">
              <div className="truncate text-sm font-bold tracking-wide text-white">{BRAND.name}</div>
              <div className="truncate text-[11px] font-medium text-[#00f0ff]">Smart Workflow</div>
            </div>
          )}
        </button>

        {isMobile ? (
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Đóng menu"
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/[0.08] text-slate-300 hover:bg-white/[0.08]"
          >
            <X className="h-4 w-4" />
          </button>
        ) : !compact ? (
          <button
            type="button"
            onClick={onToggleCollapse}
            aria-label="Thu gọn"
            className="flex h-7 w-7 items-center justify-center rounded-lg border border-white/[0.08] text-slate-400 hover:border-[#00f0ff]/40 hover:text-white"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
        ) : null}
      </div>

      {compact && (
        <div className="flex justify-center pt-3">
          <button
            type="button"
            onClick={onToggleCollapse}
            aria-label="Mở rộng"
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/[0.08] text-slate-400 hover:border-[#00f0ff]/40 hover:text-white"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      )}

      <nav className={`flex-1 space-y-1.5 py-4 ${compact ? 'px-2' : 'px-3'}`}>
        {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
          const active = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => {
                onSelectTab(id);
                if (isMobile) onCloseMobile();
              }}
              title={compact ? label : undefined}
              className={`relative flex w-full items-center rounded-xl transition ${
                compact ? 'justify-center p-2.5' : 'gap-3 px-3 py-2.5'
              } ${
                active
                  ? 'border border-[#00f0ff]/35 bg-[#00f0ff]/10 text-white'
                  : 'border border-transparent text-slate-400 hover:border-white/[0.08] hover:bg-white/[0.04] hover:text-white'
              }`}
            >
              {active && (
                <motion.span
                  layoutId={isMobile ? 'wf-nav-mobile' : 'wf-nav-desktop'}
                  transition={{ type: 'spring', stiffness: 400, damping: 32 }}
                  className="absolute left-0 top-1/2 h-5 w-[3px] -translate-y-1/2 rounded-r-full bg-[#00f0ff]"
                />
              )}
              <Icon className={`h-[18px] w-[18px] shrink-0 ${active ? 'text-[#00f0ff]' : ''}`} />
              {!compact && <span className="truncate text-sm font-medium">{label}</span>}
            </button>
          );
        })}
      </nav>

      <div className={`border-t border-white/[0.08] py-4 ${compact ? 'px-2' : 'px-3'}`}>
        {!compact ? (
          <div className="space-y-2">
            <div className="px-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-500">
              Kết nối nhanh
            </div>
            <div className="grid grid-cols-3 gap-1.5">
              <a
                href={BRAND.zaloUrl}
                target="_blank"
                rel="noreferrer"
                className="flex flex-col items-center gap-1 rounded-lg border border-white/[0.08] bg-white/[0.02] py-2 text-[11px] font-medium text-slate-300 hover:border-[#00f0ff]/40 hover:text-[#00f0ff]"
              >
                <Zap className="h-3.5 w-3.5" />
                <span>Zalo</span>
              </a>
              <a
                href={BRAND.phoneHref}
                className="flex flex-col items-center gap-1 rounded-lg border border-white/[0.08] bg-white/[0.02] py-2 text-[11px] font-medium text-slate-300 hover:border-[#d9a466]/40 hover:text-[#d9a466]"
              >
                <Phone className="h-3.5 w-3.5" />
                <span>Hotline</span>
              </a>
              <a
                href={BRAND.emailHref}
                className="flex flex-col items-center gap-1 rounded-lg border border-white/[0.08] bg-white/[0.02] py-2 text-[11px] font-medium text-slate-300 hover:border-white/25 hover:text-white"
              >
                <Mail className="h-3.5 w-3.5" />
                <span>Email</span>
              </a>
            </div>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-1.5">
            <a
              href={BRAND.zaloUrl}
              target="_blank"
              rel="noreferrer"
              title="Zalo"
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/[0.08] text-slate-400 hover:border-[#00f0ff]/40 hover:text-[#00f0ff]"
            >
              <Zap className="h-3.5 w-3.5" />
            </a>
            <a
              href={BRAND.phoneHref}
              title={BRAND.phoneDisplay}
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/[0.08] text-slate-400 hover:border-[#d9a466]/40 hover:text-[#d9a466]"
            >
              <Phone className="h-3.5 w-3.5" />
            </a>
            <a
              href={BRAND.emailHref}
              title={BRAND.email}
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/[0.08] text-slate-400 hover:text-white"
            >
              <Mail className="h-3.5 w-3.5" />
            </a>
          </div>
        )}
      </div>
    </div>
  );
}

export function Sidebar(props: SidebarProps) {
  return (
    <>
      <aside
        className={`hidden shrink-0 border-r border-white/[0.08] transition-[width] duration-300 lg:block ${
          props.collapsed ? 'w-[76px]' : 'w-[248px]'
        }`}
      >
        <div className="sticky top-0 h-screen">
          <SidebarContent {...props} />
        </div>
      </aside>

      <AnimatePresence>
        {props.mobileOpen && (
          <div className="fixed inset-0 z-50 flex lg:hidden">
            <motion.button
              type="button"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={props.onCloseMobile}
              className="fixed inset-0 bg-black/70 backdrop-blur-sm"
            />
            <motion.aside
              initial={{ x: -268 }}
              animate={{ x: 0 }}
              exit={{ x: -268 }}
              transition={{ type: 'spring', stiffness: 360, damping: 34 }}
              className="relative z-10 h-full w-[264px] border-r border-white/[0.08] shadow-2xl"
            >
              <SidebarContent {...props} isMobile />
            </motion.aside>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
