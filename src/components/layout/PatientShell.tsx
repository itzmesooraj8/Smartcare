import React from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft } from 'lucide-react';
import Sidebar from '@/components/layout/Sidebar';

type PatientShellProps = {
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
  backTo?: string;
  backLabel?: string;
  children: React.ReactNode;
  wide?: boolean;
};

/** Shared page frame for patient pages: sidebar + consistent header + spacing. */
export default function PatientShell({ title, subtitle, actions, backTo, backLabel = 'Back', children, wide }: PatientShellProps) {
  return (
    <div className="min-h-screen bg-[#fafafa] dark:bg-black text-foreground selection:bg-indigo-500/30">
      <Sidebar />
      <div className="lg:pl-72 min-h-screen transition-all duration-300">
        <main className={`px-4 sm:px-6 lg:px-10 pt-16 lg:pt-10 pb-10 mx-auto space-y-6 lg:space-y-8 ${wide ? 'max-w-[1600px]' : 'max-w-6xl'}`}>
          {backTo && (
            <Link
              to={backTo}
              className="inline-flex items-center gap-1 text-sm font-medium text-slate-500 hover:text-indigo-600 dark:text-slate-400 dark:hover:text-indigo-400 transition-colors"
            >
              <ChevronLeft className="w-4 h-4" />
              {backLabel}
            </Link>
          )}
          <header className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="min-w-0">
              <h1 className="text-3xl lg:text-4xl font-bold tracking-tight text-slate-900 dark:text-white">
                {title}
              </h1>
              {subtitle && (
                <p className="text-slate-500 dark:text-slate-400 mt-2 text-base lg:text-lg">
                  {subtitle}
                </p>
              )}
            </div>
            {actions && <div className="flex flex-wrap items-center gap-3">{actions}</div>}
          </header>
          {children}
        </main>
      </div>
    </div>
  );
}
