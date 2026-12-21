import React from 'react';
import { Outlet } from 'react-router-dom';
import { Navbar } from './Navbar';
import { PageContainer } from './PageContainer';

export const Layout = () => {
  return (
    <div className="min-h-screen bg-surface-canvas text-ink-primary flex flex-col">
      <Navbar />
      <main id="main-content" tabIndex={-1} className="flex-1 flex flex-col w-full outline-none">
        <Outlet />
      </main>
      <footer className="border-t border-line bg-surface py-5 mt-auto">
        <PageContainer className="flex flex-col sm:flex-row items-center justify-between text-xs text-ink-muted gap-3">
          <p>© {new Date().getFullYear()} StudentPulse AI. Empowering next-generation engineers.</p>
          <div className="flex items-center flex-wrap justify-center gap-x-4 gap-y-1">
            <span className="w-1.5 h-1.5 rounded-full bg-forest-600" aria-hidden="true" />
            <span>A little progress, every day.</span>
            <span aria-hidden="true">•</span>
            <span>Your future starts here</span>
          </div>
        </PageContainer>
      </footer>
    </div>
  );
};
