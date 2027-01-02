import React from 'react';
import { Link } from 'react-router-dom';
import { Activity } from 'lucide-react';

/** The same SmartCare logo used on the homepage: Activity icon + wordmark. */
export default function Logo({ light = false, compact = false, to = '/' }: { light?: boolean; compact?: boolean; to?: string }) {
  const tone = light ? 'text-white' : 'text-blue-600';
  return (
    <Link to={to} className="flex items-center gap-2 shrink-0" aria-label="SmartCare home">
      <Activity className={`w-6 h-6 ${tone}`} aria-hidden="true" />
      {!compact && <span className={`font-semibold text-lg tracking-tight ${tone}`}>SmartCare</span>}
    </Link>
  );
}
