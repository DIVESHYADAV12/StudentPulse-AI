import React from 'react';
import { Card } from './Card';
import { PageContainer } from '../layout/PageContainer';

export const Skeleton = ({ className = '' }) => (
  <div
    className={`animate-pulse rounded-control bg-cream-200/80 ${className}`}
    aria-hidden="true"
  />
);

export const DashboardSkeleton = () => (
  <PageContainer className="py-6 sm:py-8 space-y-8" aria-busy="true" aria-label="Loading dashboard">
    <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-5 border-b border-line">
      <div className="space-y-2.5">
        <Skeleton className="h-6 w-48 rounded-pill" />
        <Skeleton className="h-9 w-72 sm:w-96" />
        <Skeleton className="h-4 w-64" />
      </div>
      <Skeleton className="h-10 w-44" />
    </div>

    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      <Card className="flex flex-col items-center justify-between min-h-[340px]">
        <div className="w-full flex justify-between">
          <Skeleton className="h-4 w-28" />
          <Skeleton className="h-5 w-28 rounded-pill" />
        </div>
        <Skeleton className="w-40 h-40 rounded-full my-4" />
        <Skeleton className="h-10 w-full" />
      </Card>

      <div className="lg:col-span-2 space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[1, 2, 3].map((i) => (
            <Card key={i} padding="p-5" className="space-y-3">
              <Skeleton className="w-10 h-10" />
              <Skeleton className="h-3 w-24" />
              <Skeleton className="h-8 w-16" />
              <Skeleton className="h-3 w-28" />
            </Card>
          ))}
        </div>
        <Card padding="p-5" className="space-y-3">
          <Skeleton className="h-4 w-44" />
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-10 w-full" />
        </Card>
      </div>
    </div>

    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <Card className="h-96 space-y-4">
        <Skeleton className="h-6 w-48" />
        <Skeleton className="h-64 w-full" />
      </Card>
      <Card className="h-96 space-y-4">
        <Skeleton className="h-6 w-48" />
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-14 w-full" />
        <Skeleton className="h-14 w-full" />
        <Skeleton className="h-14 w-full" />
      </Card>
    </div>
  </PageContainer>
);

export const PageSkeleton = ({ cards = 2 }) => (
  <PageContainer className="py-6 sm:py-8 space-y-8" aria-busy="true" aria-label="Loading page">
    <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-5 border-b border-line">
      <div className="space-y-2.5">
        <Skeleton className="h-6 w-44 rounded-pill" />
        <Skeleton className="h-9 w-72" />
        <Skeleton className="h-4 w-80 max-w-full" />
      </div>
      <Skeleton className="h-10 w-36" />
    </div>
    <div className="space-y-6">
      {Array.from({ length: cards }).map((_, idx) => (
        <Card key={idx} className="space-y-4">
          <Skeleton className="h-6 w-48" />
          <Skeleton className="h-24 w-full" />
        </Card>
      ))}
    </div>
  </PageContainer>
);
