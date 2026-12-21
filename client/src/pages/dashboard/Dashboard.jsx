import React, { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import api from '../../services/api';
import { PageContainer } from '../../components/layout/PageContainer';
import {
  PageHeader,
  Card,
  Badge,
  Button,
  SectionTitle,
  EmptyState,
  DashboardSkeleton,
} from '../../components/ui';
import {
  Sparkles,
  Target,
  Code2,
  FolderGit2,
  Github,
  ArrowRight,
  AlertTriangle,
  Lightbulb,
  Compass,
  RefreshCw,
  ArrowUpRight,
  CircleDot,
  Layers,
} from 'lucide-react';
import {
  Radar,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  ResponsiveContainer,
  Tooltip,
} from 'recharts';

const IMPORTANCE_ORDER = { critical: 0, important: 1, bonus: 2 };

const getScoreBand = (val) => {
  if (val >= 70) {
    return {
      stroke: '#059669',
      track: '#D1FAE5',
      badgeVariant: 'forest',
      label: 'Interview Ready',
    };
  }
  if (val >= 40) {
    return {
      stroke: '#D97706',
      track: '#FEF3C7',
      badgeVariant: 'amber',
      label: 'Developing Competence',
    };
  }
  return {
    stroke: '#E11D48',
    track: '#FFE4E6',
    badgeVariant: 'danger',
    label: 'Foundational Stage',
  };
};

const ReadinessRing = ({ score }) => {
  const [animatedScore, setAnimatedScore] = useState(0);
  const clamped = Math.max(0, Math.min(100, score));
  const band = getScoreBand(clamped);

  const size = 176;
  const strokeWidth = 12;
  const center = size / 2;
  const radius = center - strokeWidth - 6;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (animatedScore / 100) * circumference;

  useEffect(() => {
    const id = requestAnimationFrame(() => {
      setAnimatedScore(clamped);
    });
    return () => cancelAnimationFrame(id);
  }, [clamped]);

  // 80% target tick mark clockwise from 12 o'clock (288 deg)
  const targetAngleDeg = 0.8 * 360;

  return (
    <div className="my-4 flex flex-col items-center justify-center">
      <div className="relative w-44 h-44 flex items-center justify-center">
        <svg
          width={size}
          height={size}
          viewBox={`0 0 ${size} ${size}`}
          className="overflow-visible"
          role="img"
          aria-label={`Career readiness score ${clamped} percent, target 80 percent`}
        >
          {/* Background track */}
          <circle
            cx={center}
            cy={center}
            r={radius}
            fill="none"
            stroke="#ECE6DC"
            strokeWidth={strokeWidth}
          />
          {/* Progress arc starting at 12 o'clock */}
          <circle
            cx={center}
            cy={center}
            r={radius}
            fill="none"
            stroke={band.stroke}
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={dashOffset}
            transform={`rotate(-90 ${center} ${center})`}
            style={{ transition: 'stroke-dashoffset 850ms cubic-bezier(0.22, 1, 0.36, 1)' }}
          />
          {/* 80% Target Tick Mark */}
          <g transform={`rotate(${targetAngleDeg} ${center} ${center})`}>
            <line
              x1={center}
              y1={center - radius - strokeWidth / 2 - 4}
              x2={center}
              y2={center - radius + strokeWidth / 2 + 4}
              stroke="#0F172A"
              strokeWidth={2.5}
              strokeLinecap="round"
            />
          </g>
        </svg>

        <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none">
          <span className="text-4xl font-black text-ink-primary tracking-tight tabular-nums">
            {clamped}%
          </span>
          <span className="text-[11px] font-bold uppercase tracking-wider text-ink-muted mt-0.5">
            Benchmark
          </span>
        </div>
      </div>
      <div className="flex items-center gap-2 text-[11px] text-ink-muted font-medium mt-1">
        <span className="inline-block w-2.5 h-0.5 bg-ink-primary rounded-full" aria-hidden="true" />
        <span>80% target threshold</span>
      </div>
    </div>
  );
};

export const Dashboard = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      setError('');
      const res = await api.get('/dashboard/overview');
      setData(res.data);
    } catch (err) {
      console.error('Failed to load dashboard data', err);
      setError('Unable to load your readiness metrics right now. Please check your connection and try again.');
    } finally {
      setLoading(false);
    }
  };

  const score = Math.round(data?.readiness_score || 0);
  const scoreBand = getScoreBand(score);
  const activeRole = data?.latest_analysis?.target_role || data?.target_roles?.[0] || 'Full-Stack Developer';

  // Single source of truth for gaps & matched skills
  const analyzedSkills = data?.latest_analysis?.analyzed_skills || [];
  const matchedSkills = useMemo(
    () => analyzedSkills.filter((s) => s.status !== 'missing'),
    [analyzedSkills]
  );
  const missingSkills = useMemo(
    () =>
      analyzedSkills
        .filter((s) => s.status === 'missing')
        .sort(
          (a, b) =>
            (IMPORTANCE_ORDER[a.importance] ?? 9) - (IMPORTANCE_ORDER[b.importance] ?? 9)
        ),
    [analyzedSkills]
  );

  const totalRequired = matchedSkills.length + missingSkills.length;
  const matchPercentage = totalRequired > 0 ? Math.round((matchedSkills.length / totalRequired) * 100) : 0;

  // Actual backend portfolio calculation: +5% per project up to +15% max
  const projectsCount = data?.projects_count || 0;
  const projectBonus = Math.min(projectsCount * 5, 15);

  // Unified headline & AI suggestions derived from the exact same gap list
  const gapNames = missingSkills.map((s) => s.name);
  const headlineSummary = useMemo(() => {
    if (!data?.latest_analysis) {
      return 'Complete your profile skills and project portfolio to boost readiness.';
    }
    if (missingSkills.length === 0) {
      return `You match all ${totalRequired} core requirements for ${activeRole}. Keep sharpening depth through mock interviews and projects.`;
    }
    return `You match ${matchedSkills.length} of ${totalRequired} core skills for ${activeRole}. Closing gaps in ${gapNames.join(', ')} will give you the strongest boost.`;
  }, [data, missingSkills.length, matchedSkills.length, totalRequired, activeRole, gapNames]);

  const structuredSuggestions = useMemo(() => {
    if (!data) return [];
    const items = [];

    if (missingSkills.length > 0) {
      const criticalGaps = missingSkills.filter((s) => s.importance === 'critical');
      const gapList = (criticalGaps.length > 0 ? criticalGaps : missingSkills)
        .map((s) => s.name)
        .join(', ');
      items.push({
        id: 'gaps',
        icon: Target,
        priority: criticalGaps.length > 0 ? 'Critical' : 'Important',
        priorityVariant: criticalGaps.length > 0 ? 'danger' : 'amber',
        text: `Close ${missingSkills.length} ${activeRole} skill gap${missingSkills.length > 1 ? 's' : ''}: prioritize ${gapList}.`,
        to: '/skill-gap',
      });
    }

    if (projectsCount < 3) {
      const remainingBonus = 15 - projectBonus;
      items.push({
        id: 'projects',
        icon: FolderGit2,
        priority: projectsCount === 0 ? 'High Impact' : 'Recommended',
        priorityVariant: projectsCount === 0 ? 'amber' : 'forest',
        text:
          projectsCount === 0
            ? 'Add a portfolio project to unlock +5% readiness per project (up to +15%).'
            : `Add ${3 - projectsCount} more portfolio project${3 - projectsCount > 1 ? 's' : ''} to unlock the remaining +${remainingBonus}% portfolio bonus.`,
        to: '/profile',
      });
    }

    if (!data.github_connected) {
      items.push({
        id: 'github',
        icon: Github,
        priority: 'Quick Win',
        priorityVariant: 'info',
        text: 'Connect your public GitHub username to verify repositories and import detected tools.',
        to: '/profile',
      });
    }

    if ((data.skills_count || 0) < 5) {
      items.push({
        id: 'skills',
        icon: Code2,
        priority: 'Profile',
        priorityVariant: 'neutral',
        text: 'Add more verified technical skills to improve role benchmarking accuracy.',
        to: '/profile',
      });
    }

    if (items.length === 0) {
      items.push({
        id: 'interview',
        icon: Sparkles,
        priority: 'Next Step',
        priorityVariant: 'forest',
        text: `Run a live mock interview for ${activeRole} to validate your readiness under pressure.`,
        to: '/interview-prep',
      });
    }

    return items;
  }, [data, missingSkills, activeRole, projectsCount, projectBonus]);

  if (loading) {
    return <DashboardSkeleton />;
  }

  if (error) {
    return (
      <PageContainer className="py-10">
        <Card className="max-w-lg mx-auto">
          <EmptyState
            icon={AlertTriangle}
            title="Could not load dashboard"
            description={error}
            action={
              <Button onClick={fetchDashboardData} size="sm">
                <RefreshCw className="w-4 h-4" /> Retry
              </Button>
            }
          />
        </Card>
      </PageContainer>
    );
  }

  return (
    <PageContainer className="py-6 sm:py-8 space-y-8">
      <PageHeader
        eyebrow="Live Career Readiness Telemetry"
        eyebrowIcon={Sparkles}
        title="Student Command Dashboard"
        subtitle={
          <>
            Tracking your progress toward:{' '}
            <span className="font-bold text-forest-800">
              {data?.target_roles?.join(', ') || activeRole}
            </span>
          </>
        }
        action={
          <Button to="/skill-gap" size="md">
            <Target className="w-4 h-4" aria-hidden="true" />
            Run Skill Gap Analysis
          </Button>
        }
      />

      {/* Row 1: Readiness Gauge + 3-column Stats + AI Suggestions */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-stretch">
        {/* Readiness Ring Card */}
        <Card variant="tinted" className="flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2 mb-2">
              <span className="text-xs font-bold uppercase tracking-wider text-ink-muted">
                Career Readiness
              </span>
              <Badge variant={scoreBand.badgeVariant} size="sm">
                {scoreBand.label}
              </Badge>
            </div>

            <ReadinessRing score={score} />

            <p className="text-xs text-ink-secondary text-center leading-relaxed px-2 mt-2">
              {headlineSummary}
            </p>
          </div>

          <div className="pt-4 mt-5 border-t border-line flex items-center justify-between text-xs">
            <span className="text-ink-muted font-medium">Target: 80%</span>
            <Link
              to="/action-plan"
              className="font-semibold text-forest-800 hover:text-forest-950 hover:underline inline-flex items-center gap-1 transition-colors duration-150"
            >
              View Sprints <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </Link>
          </div>
        </Card>

        {/* Right Side: Aligned 3-column Stat Grid + Suggestions */}
        <div className="lg:col-span-2 flex flex-col gap-5">
          {/* 3-Column KPI Grid (collapses to 1 column on mobile) */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Stat 1: Verified Skills */}
            <Card padding="p-5" interactive className="flex flex-col justify-between">
              <div className="flex items-center justify-between gap-3 mb-3">
                <span className="text-xs font-bold uppercase tracking-wider text-ink-muted">
                  Verified Skills
                </span>
                <div className="w-9 h-9 rounded-control bg-forest-50 border border-forest-200 text-forest-800 flex items-center justify-center shrink-0">
                  <Code2 className="w-4 h-4" aria-hidden="true" />
                </div>
              </div>
              <div>
                <p className="text-stat-value text-ink-primary tabular-nums">
                  {data?.skills_count || 0}
                </p>
                <Link
                  to="/profile"
                  className="text-xs font-semibold text-forest-800 hover:text-forest-950 hover:underline mt-2 inline-flex items-center gap-1"
                >
                  Manage skills <ArrowRight className="w-3 h-3" aria-hidden="true" />
                </Link>
              </div>
            </Card>

            {/* Stat 2: Portfolio Projects */}
            <Card padding="p-5" interactive className="flex flex-col justify-between">
              <div className="flex items-center justify-between gap-3 mb-3">
                <span className="text-xs font-bold uppercase tracking-wider text-ink-muted">
                  Portfolio Projects
                </span>
                <div className="w-9 h-9 rounded-control bg-forest-50 border border-forest-200 text-forest-800 flex items-center justify-center shrink-0">
                  <FolderGit2 className="w-4 h-4" aria-hidden="true" />
                </div>
              </div>
              <div>
                <div className="flex items-baseline gap-2">
                  <p className="text-stat-value text-ink-primary tabular-nums">{projectsCount}</p>
                  <span className="text-xs font-semibold text-forest-800">
                    {projectsCount > 0 ? `+${projectBonus}% bonus` : '+0% bonus'}
                  </span>
                </div>
                <Link
                  to="/profile"
                  className="text-xs font-semibold text-forest-800 hover:text-forest-950 hover:underline mt-2 inline-flex items-center gap-1"
                >
                  {projectsCount >= 3 ? 'View portfolio' : 'Add projects (max +15%)'}{' '}
                  <ArrowRight className="w-3 h-3" aria-hidden="true" />
                </Link>
              </div>
            </Card>

            {/* Stat 3: Gaps in Target Role */}
            <Card padding="p-5" interactive className="flex flex-col justify-between">
              <div className="flex items-center justify-between gap-3 mb-3">
                <span className="text-xs font-bold uppercase tracking-wider text-ink-muted">
                  Gaps in Target Role
                </span>
                <div
                  className={`w-9 h-9 rounded-control border flex items-center justify-center shrink-0 ${
                    missingSkills.length > 0
                      ? 'bg-amber-50 border-amber-200 text-amber-800'
                      : 'bg-forest-50 border-forest-200 text-forest-800'
                  }`}
                >
                  <AlertTriangle className="w-4 h-4" aria-hidden="true" />
                </div>
              </div>
              <div>
                <p className="text-stat-value text-ink-primary tabular-nums">
                  {missingSkills.length}{' '}
                  <span className="text-sm font-bold text-ink-muted">Missing</span>
                </p>
                <Link
                  to="/skill-gap"
                  className="text-xs font-semibold text-forest-800 hover:text-forest-950 hover:underline mt-2 inline-flex items-center gap-1"
                >
                  View missing skills <ArrowRight className="w-3 h-3" aria-hidden="true" />
                </Link>
              </div>
            </Card>
          </div>

          {/* Row inside Right Column: GitHub Sync + Actionable AI Suggestions (3-col grid) */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 flex-1">
            {/* GitHub Sync Tile */}
            <Card padding="p-5" interactive className="flex flex-col justify-between">
              <div className="flex items-center justify-between gap-3 mb-3">
                <span className="text-xs font-bold uppercase tracking-wider text-ink-muted">
                  GitHub Sync
                </span>
                <div
                  className={`w-9 h-9 rounded-control border flex items-center justify-center shrink-0 ${
                    data?.github_connected
                      ? 'bg-forest-50 border-forest-200 text-forest-800'
                      : 'bg-amber-50 border-amber-200 text-amber-800'
                  }`}
                >
                  <Github className="w-4 h-4" aria-hidden="true" />
                </div>
              </div>
              <div>
                <p className="text-base font-extrabold text-ink-primary">
                  {data?.github_connected ? 'Connected' : 'Not Connected'}
                </p>
                <p className="text-[11px] text-ink-muted mt-0.5">
                  {data?.github_connected ? 'Repos verified on profile' : 'Sync repos & tools'}
                </p>
                <Link
                  to="/profile"
                  className="text-xs font-semibold text-forest-800 hover:text-forest-950 hover:underline mt-2.5 inline-flex items-center gap-1"
                >
                  {data?.github_connected ? 'Re-sync GitHub' : 'Connect username'}{' '}
                  <ArrowRight className="w-3 h-3" aria-hidden="true" />
                </Link>
              </div>
            </Card>

            {/* Actionable AI Suggestions List */}
            <Card variant="tinted" padding="p-5" className="md:col-span-2 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between gap-2 mb-3">
                  <div className="flex items-center gap-2">
                    <Lightbulb className="w-4 h-4 text-amber-600 shrink-0" aria-hidden="true" />
                    <h2 className="text-xs font-bold uppercase tracking-wider text-ink-primary">
                      Actionable AI Suggestions
                    </h2>
                  </div>
                  <span className="text-[11px] font-semibold text-ink-muted">
                    {structuredSuggestions.length} item{structuredSuggestions.length !== 1 ? 's' : ''}
                  </span>
                </div>

                <ul className="space-y-2.5">
                  {structuredSuggestions.map((item) => {
                    const Icon = item.icon;
                    return (
                      <li key={item.id}>
                        <Link
                          to={item.to}
                          className="group flex items-start justify-between gap-3 p-2.5 rounded-control bg-surface border border-line hover:border-forest-300 transition-all duration-150"
                        >
                          <div className="flex items-start gap-2.5 min-w-0">
                            <Icon
                              className="w-4 h-4 text-forest-700 mt-0.5 shrink-0"
                              aria-hidden="true"
                            />
                            <span className="text-xs text-ink-primary leading-relaxed font-medium">
                              {item.text}
                            </span>
                          </div>
                          <div className="flex items-center gap-1.5 shrink-0">
                            <Badge variant={item.priorityVariant} size="xs">
                              {item.priority}
                            </Badge>
                            <ArrowUpRight
                              className="w-3.5 h-3.5 text-ink-muted group-hover:text-forest-800 transition-colors"
                              aria-hidden="true"
                            />
                          </div>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </div>
            </Card>
          </div>
        </div>
      </div>

      {/* Composite Readiness Breakdown ("Explain My Score") */}
      {data?.readiness_breakdown?.length > 0 && (
        <Card>
          <SectionTitle
            icon={Layers}
            title="Composite Readiness Breakdown"
            subtitle="Transparent score across all 5 student evidence pillars (total 100 pts)"
            rightSlot={
              <Badge variant={scoreBand.badgeVariant} size="sm">
                {score} / 100 pts
              </Badge>
            }
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            {data.readiness_breakdown.map((pillar) => {
              const pct =
                pillar.max_points > 0
                  ? Math.min(100, Math.round((pillar.earned / pillar.max_points) * 100))
                  : 0;
              return (
                <div
                  key={pillar.key}
                  className="p-3.5 rounded-control bg-surface-subtle border border-line flex flex-col justify-between gap-2"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-ink-primary">{pillar.label}</span>
                      <span className="text-xs font-extrabold text-forest-800 tabular-nums shrink-0">
                        {pillar.earned}/{pillar.max_points}
                      </span>
                    </div>
                    <div className="w-full h-1.5 rounded-pill bg-cream-200 overflow-hidden mt-2">
                      <div
                        className="h-full bg-forest-700 rounded-pill transition-all duration-700"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                  <p className="text-[11px] text-ink-muted leading-snug">{pillar.detail}</p>
                </div>
              );
            })}
          </div>
        </Card>
      )}

      {/* Row 2: Equal-height Radar Chart & Active Role Alignment */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
        {/* Domain Competency Radar */}
        <Card className="flex flex-col justify-between h-full">
          <div>
            <SectionTitle
              icon={Compass}
              title="Competency Radar"
              subtitle="Skill coverage across 5 engineering pillars"
              rightSlot={<Badge variant="cream" size="xs">5 Pillars</Badge>}
            />

            <div className="w-full h-72 sm:h-80">
              <ResponsiveContainer width="100%" height="100%">
                <RadarChart
                  cx="50%"
                  cy="50%"
                  outerRadius="68%"
                  data={data?.radar_data || []}
                  margin={{ top: 12, right: 24, bottom: 12, left: 24 }}
                >
                  <PolarGrid stroke="#DFD7C7" />
                  <PolarAngleAxis
                    dataKey="domain"
                    tick={{ fill: '#1E293B', fontSize: 11, fontWeight: 600 }}
                  />
                  <PolarRadiusAxis
                    angle={30}
                    domain={[0, 100]}
                    tick={{ fill: '#64748B', fontSize: 10 }}
                    axisLine={false}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#FFFFFF',
                      borderColor: '#ECE6DC',
                      borderRadius: '12px',
                      fontSize: '12px',
                    }}
                  />
                  <Radar
                    name="Proficiency"
                    dataKey="score"
                    stroke="#047857"
                    strokeWidth={2}
                    fill="#10B981"
                    fillOpacity={0.35}
                  />
                </RadarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <p className="text-[11px] text-center text-ink-muted pt-3 border-t border-line">
            Higher coverage across the polygon indicates well-rounded role readiness.
          </p>
        </Card>

        {/* Active Role Alignment */}
        <Card className="flex flex-col justify-between h-full">
          <div>
            <SectionTitle
              icon={Target}
              title="Active Role Alignment"
              subtitle="Required skills match & priority focus"
              rightSlot={<Badge variant="forest">{activeRole}</Badge>}
            />

            <div className="space-y-5">
              <div>
                <div className="flex items-center justify-between text-xs font-bold mb-2">
                  <span className="text-ink-primary">Core Skill Match</span>
                  <span className="text-forest-800 tabular-nums">
                    {matchedSkills.length} / {totalRequired} Required ({matchPercentage}%)
                  </span>
                </div>
                <div className="w-full h-2.5 rounded-pill bg-surface-muted overflow-hidden border border-line">
                  <div
                    className="h-full bg-forest-700 rounded-pill transition-all duration-700"
                    style={{ width: `${matchPercentage}%` }}
                  />
                </div>
              </div>

              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-ink-muted mb-2.5">
                  Immediate Priority Actions
                </h3>
                <div className="space-y-2.5">
                  {(missingSkills.length > 0
                    ? [
                        `Prioritize closing ${missingSkills.length} missing requirement${missingSkills.length > 1 ? 's' : ''}: ${gapNames.join(', ')}.`,
                        ...(data?.latest_analysis?.priority_action_items?.slice(1) || []),
                      ]
                    : data?.latest_analysis?.priority_action_items || []
                  ).map((item, i) => (
                    <div
                      key={i}
                      className="flex items-start gap-2.5 p-3 rounded-control bg-surface-subtle border border-line text-xs text-ink-primary leading-relaxed"
                    >
                      <CircleDot
                        className="w-4 h-4 text-forest-700 mt-0.5 shrink-0"
                        aria-hidden="true"
                      />
                      <span>{item}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          <div className="pt-4 mt-6 border-t border-line flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs text-ink-muted font-medium">
              Want the full competency breakdown?
            </span>
            <Button to="/skill-gap" variant="secondary" size="sm">
              Open Skill Gap Analyzer
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </Button>
          </div>
        </Card>
      </div>
    </PageContainer>
  );
};
