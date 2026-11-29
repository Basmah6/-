import React from 'react';
import { Compass, Navigation } from 'lucide-react';
import { AppLanguage, AppPage } from '../types/navigationTypes';
import { t } from '../services/i18n';

interface HeaderProps {
  currentPage: AppPage;
  onNavigate: (page: AppPage) => void;
  language: AppLanguage;
  hasActiveRoute: boolean;
}

export const Header: React.FC<HeaderProps> = ({
  currentPage,
  onNavigate,
  language,
  hasActiveRoute,
}) => {
  const labels = t(language);

  const navItems: Array<{ id: AppPage; label: string }> = [
    { id: 'home', label: labels.navHome },
    { id: 'buildings', label: labels.navBuildings },
    { id: 'navigation', label: labels.navMap },
    { id: 'history', label: labels.navHistory },
    { id: 'settings', label: labels.navSettings },
  ];

  return (
    <>
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-slate-200">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 h-14 sm:h-16 flex items-center justify-between gap-4 md:gap-8">
          {/* Zone 1: Single-line Brand Wordmark */}
          <button
            type="button"
            onClick={() => onNavigate('home')}
            className="flex items-center gap-2.5 text-[#0B1F3A] hover:opacity-85 transition-opacity whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0D9488] rounded-lg px-1 py-1"
          >
            <span className="w-8 h-8 rounded-lg bg-[#0B1F3A] text-white flex items-center justify-center shrink-0">
              <Compass className="w-4.5 h-4.5 text-[#2DD4BF]" aria-hidden="true" />
            </span>
            <span className="font-display text-lg font-extrabold tracking-tight">
              {labels.brandName}
            </span>
          </button>

          {/* Zone 2: Concise single-line navigation links */}
          <nav
            aria-label={language === 'ar' ? 'التنقل الرئيسي' : 'Primary navigation'}
            className="hidden md:flex items-center gap-6"
          >
            {navItems.map((item) => {
              const active = currentPage === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onNavigate(item.id)}
                  className={`relative py-1.5 text-sm font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0D9488] rounded ${
                    active
                      ? 'text-[#0B1F3A] font-semibold'
                      : 'text-slate-600 hover:text-[#0B1F3A]'
                  }`}
                >
                  {item.label}
                  {active && (
                    <span className="absolute inset-x-0 -bottom-[17px] h-0.5 bg-[#0D9488]" />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Single Primary Action */}
          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={() => onNavigate('navigation')}
              className="inline-flex items-center gap-2 px-4 py-2 min-h-[40px] rounded-lg bg-[#0B1F3A] hover:bg-[#132F54] text-white text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0D9488]"
            >
              <Navigation className="w-4 h-4 text-[#2DD4BF]" aria-hidden="true" />
              <span>
                {hasActiveRoute
                  ? language === 'ar'
                    ? 'متابعة التوجيه'
                    : 'Active Route'
                  : labels.startNavCta}
              </span>
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Bottom Navigation Bar (compact <= 56px height) */}
      <nav
        aria-label={language === 'ar' ? 'شريط التنقل السفلي' : 'Mobile navigation'}
        className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-white/95 backdrop-blur-md border-t border-slate-200 grid grid-cols-5 h-14"
      >
        {navItems.map((item) => {
          const active = currentPage === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigate(item.id)}
              className={`flex flex-col items-center justify-center px-1 text-[11px] font-medium transition-colors whitespace-nowrap ${
                active
                  ? 'text-[#0D9488] font-bold bg-[#0D9488]/5'
                  : 'text-slate-600 hover:text-[#0B1F3A]'
              }`}
            >
              <span className="truncate max-w-full">{item.label}</span>
            </button>
          );
        })}
      </nav>
    </>
  );
};
