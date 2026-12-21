import React, { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import api from '../../services/api';
import { PageContainer } from '../../components/layout/PageContainer';
import {
  PageHeader,
  Card,
  SectionTitle,
  Badge,
  Button,
  EmptyState,
  Input,
  Textarea,
  Modal,
  PageSkeleton,
  useToast,
} from '../../components/ui';
import {
  Map as MapIcon,
  CheckCircle2,
  Circle,
  Wrench,
  Award,
  ExternalLink,
  Upload,
  Github,
  FileText,
  ArrowLeft,
  ArrowRight,
  Search,
  Plus,
  BookOpen,
  Sparkles,
  AlertTriangle,
  RefreshCw,
  Globe,
  Clock,
} from 'lucide-react';

const EVIDENCE_BADGE_VARIANT = {
  GitHub: 'info',
  Resume: 'purple',
  Profile: 'forest',
  Project: 'amber',
};

export const Roadmaps = () => {
  const { showToast } = useToast();
  const [roadmaps, setRoadmaps] = useState([]);
  const [evidenceSummary, setEvidenceSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  // Filtering & Active Roadmap Detail
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeRoadmapId, setActiveRoadmapId] = useState(null);
  const [addingTaskName, setAddingTaskName] = useState(null);

  // Resume Upload Modal State
  const [showResumeModal, setShowResumeModal] = useState(false);
  const [resumeFile, setResumeFile] = useState(null);
  const [resumeText, setResumeText] = useState('');
  const [uploadingResume, setUploadingResume] = useState(false);

  useEffect(() => {
    fetchRoadmaps();
  }, []);

  const fetchRoadmaps = async () => {
    try {
      setLoading(true);
      setLoadError('');
      const res = await api.get('/roadmaps');
      setRoadmaps(res.data.roadmaps || []);
      setEvidenceSummary(res.data.evidence_summary || null);
    } catch (err) {
      console.error('Failed to load roadmaps', err);
      setLoadError('Unable to load industry IT roadmaps. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleUploadResume = async (e) => {
    e.preventDefault();
    if (!resumeFile && !resumeText.trim()) {
      showToast({ message: 'Choose a PDF/TXT file or paste your resume text.', type: 'error' });
      return;
    }

    try {
      setUploadingResume(true);
      let res;
      if (resumeFile) {
        const formData = new FormData();
        formData.append('file', resumeFile);
        formData.append('auto_add_skills', 'true');
        res = await api.post('/profile/upload-resume', formData, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
      } else {
        res = await api.post('/profile/parse-resume-text', {
          resume_text: resumeText.trim(),
          filename: 'pasted-resume.txt',
          auto_add_skills: true,
        });
      }

      const detectedCount = res.data?.parsed?.detected_skills?.length || 0;
      const certCount = res.data?.parsed?.detected_certifications?.length || 0;
      setShowResumeModal(false);
      setResumeFile(null);
      setResumeText('');
      await fetchRoadmaps();

      showToast({
        message: `Resume synced! Detected ${detectedCount} tech skills and ${certCount} certifications across all roadmaps.`,
        type: 'success',
      });
    } catch (err) {
      console.error('Resume upload failed', err);
      showToast({
        message: err.response?.data?.detail || 'Could not parse resume. Try a text PDF or paste text.',
        type: 'error',
      });
    } finally {
      setUploadingResume(false);
    }
  };

  const handleAddSkillToActionPlan = async (item, roadmapTitle) => {
    try {
      setAddingTaskName(item.name);
      await api.post('/action-plan/tasks', {
        week_number: 1,
        title: `Learn ${item.name} (${roadmapTitle})`,
        category: 'practice',
        description: `Topics: ${item.what_to_learn}. Practice tool: ${item.practice_tool}.`,
        resource_url: item.where_to_learn?.url || null,
        skill_name: item.name,
        points: 20,
        estimated_minutes: 60,
      });
      showToast({
        message: `Added "${item.name}" to your Action Plan.`,
        type: 'success',
      });
    } catch (err) {
      console.error('Failed to add roadmap skill to plan', err);
      showToast({ message: `Could not add "${item.name}" to Action Plan.`, type: 'error' });
    } finally {
      setAddingTaskName(null);
    }
  };

  const categories = useMemo(() => {
    const cats = new Set(roadmaps.map((r) => r.category));
    return ['All', ...Array.from(cats)];
  }, [roadmaps]);

  const filteredRoadmaps = useMemo(() => {
    return roadmaps.filter((rm) => {
      const catMatch = selectedCategory === 'All' || rm.category === selectedCategory;
      const q = searchQuery.trim().toLowerCase();
      if (!q) return catMatch;
      const textMatch =
        rm.title.toLowerCase().includes(q) ||
        rm.summary.toLowerCase().includes(q) ||
        rm.tools_to_master.some((t) => t.name.toLowerCase().includes(q)) ||
        rm.phases.some((p) => p.items.some((i) => i.name.toLowerCase().includes(q)));
      return catMatch && textMatch;
    });
  }, [roadmaps, selectedCategory, searchQuery]);

  const activeRoadmap = useMemo(
    () => roadmaps.find((r) => r.id === activeRoadmapId) || null,
    [roadmaps, activeRoadmapId]
  );

  if (loading) {
    return <PageSkeleton cards={3} />;
  }

  if (loadError) {
    return (
      <PageContainer className="py-10">
        <Card className="max-w-lg mx-auto">
          <EmptyState
            icon={AlertTriangle}
            title="Could not load Global IT Roadmaps"
            description={loadError}
            action={
              <Button onClick={fetchRoadmaps} size="sm">
                <RefreshCw className="w-4 h-4" /> Retry
              </Button>
            }
          />
        </Card>
      </PageContainer>
    );
  }

  // Detailed Interactive Roadmap View
  if (activeRoadmap) {
    return (
      <PageContainer className="py-6 sm:py-8 space-y-8">
        <PageHeader
          eyebrow={`${activeRoadmap.category} • ${activeRoadmap.demand_level}`}
          eyebrowIcon={Globe}
          title={activeRoadmap.title}
          subtitle={activeRoadmap.summary}
          action={
            <div className="flex items-center gap-2.5 flex-wrap">
              <Button variant="outline" size="sm" onClick={() => setActiveRoadmapId(null)}>
                <ArrowLeft className="w-4 h-4" aria-hidden="true" /> All Roadmaps
              </Button>
              <Button size="sm" onClick={() => setShowResumeModal(true)}>
                <Upload className="w-4 h-4" aria-hidden="true" /> Upload Resume
              </Button>
            </div>
          }
        />

        {/* Progress Overview Card */}
        <Card variant="tinted">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-4">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-ink-muted">
                Verified Against Profile, GitHub &amp; Resume
              </span>
              <div className="flex items-baseline gap-2.5 mt-1">
                <span className="text-3xl sm:text-4xl font-black text-forest-800 tabular-nums">
                  {Math.round(activeRoadmap.completion_percentage)}%
                </span>
                <span className="text-sm font-semibold text-ink-secondary">
                  ({activeRoadmap.completed_count} of {activeRoadmap.total_count} milestones completed)
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              <Badge variant="cream" size="md" icon={Clock}>
                {activeRoadmap.avg_timeline}
              </Badge>
              <Badge variant="forest" size="md" icon={Wrench}>
                {activeRoadmap.tools_completed_count}/{activeRoadmap.tools_total_count} Tools Evidenced
              </Badge>
            </div>
          </div>

          <div className="w-full h-3 rounded-pill bg-surface-muted overflow-hidden border border-line">
            <div
              className="h-full bg-forest-700 rounded-pill transition-all duration-700"
              style={{ width: `${activeRoadmap.completion_percentage}%` }}
            />
          </div>
        </Card>

        {/* Phases & Technologies */}
        <div className="space-y-6">
          {activeRoadmap.phases.map((phase) => {
            const doneInPhase = phase.items.filter((i) => i.completed).length;
            return (
              <Card key={phase.phase}>
                <SectionTitle
                  icon={MapIcon}
                  title={phase.phase}
                  rightSlot={
                    <Badge
                      variant={doneInPhase === phase.items.length ? 'forest' : 'cream'}
                      size="sm"
                    >
                      {doneInPhase} / {phase.items.length} completed
                    </Badge>
                  }
                />

                <div className="space-y-3">
                  {phase.items.map((item) => (
                    <div
                      key={item.name}
                      className={`p-4 rounded-control border transition-all duration-150 ${
                        item.completed
                          ? 'bg-forest-50/45 border-forest-200'
                          : 'bg-surface border-line-strong hover:border-forest-300'
                      }`}
                    >
                      <div className="flex flex-col md:flex-row md:items-start justify-between gap-3">
                        <div className="flex items-start gap-3 min-w-0">
                          {item.completed ? (
                            <CheckCircle2
                              className="w-5 h-5 text-forest-700 mt-0.5 shrink-0"
                              aria-hidden="true"
                            />
                          ) : (
                            <Circle
                              className="w-5 h-5 text-ink-muted mt-0.5 shrink-0"
                              aria-hidden="true"
                            />
                          )}

                          <div className="min-w-0 space-y-1.5">
                            <div className="flex items-center gap-2 flex-wrap">
                              <h3 className="text-sm font-bold text-ink-primary">{item.name}</h3>
                              {item.completed ? (
                                item.evidence_sources.map((src) => (
                                  <Badge
                                    key={src}
                                    variant={EVIDENCE_BADGE_VARIANT[src] || 'forest'}
                                    shape="tag"
                                    size="xs"
                                  >
                                    {src}
                                  </Badge>
                                ))
                              ) : (
                                <Badge variant="amber" shape="tag" size="xs">
                                  Not Completed
                                </Badge>
                              )}
                            </div>

                            <p className="text-xs text-ink-secondary leading-relaxed">
                              <strong className="text-ink-primary">What to learn:</strong>{' '}
                              {item.what_to_learn}
                            </p>

                            <div className="flex items-center gap-4 flex-wrap text-xs pt-1">
                              {item.where_to_learn?.url && (
                                <a
                                  href={item.where_to_learn.url}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="font-semibold text-forest-800 hover:underline inline-flex items-center gap-1"
                                >
                                  <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
                                  Learn: {item.where_to_learn.label}
                                  <ExternalLink className="w-3 h-3" aria-hidden="true" />
                                </a>
                              )}
                              <span className="text-ink-muted inline-flex items-center gap-1">
                                <Wrench className="w-3.5 h-3.5" aria-hidden="true" />
                                Practice tool: <strong className="text-ink-primary">{item.practice_tool}</strong>
                              </span>
                            </div>
                          </div>
                        </div>

                        {!item.completed && (
                          <div className="flex items-center gap-2 shrink-0 pl-8 md:pl-0">
                            <Button
                              variant="secondary"
                              size="sm"
                              className="h-8 px-3 text-xs"
                              loading={addingTaskName === item.name}
                              onClick={() => handleAddSkillToActionPlan(item, activeRoadmap.title)}
                            >
                              {addingTaskName !== item.name && (
                                <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                              )}
                              Add to Plan
                            </Button>
                            <Button to="/skill-quiz" variant="outline" size="sm" className="h-8 px-3 text-xs">
                              Quiz
                            </Button>
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </Card>
            );
          })}
        </div>

        {/* Tools to Master & Certifications Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card>
            <SectionTitle
              icon={Wrench}
              title="Tools to Practice & Master"
              subtitle="Hands-on tools checked against your GitHub & Resume"
            />
            <div className="space-y-3">
              {activeRoadmap.tools_to_master.map((tool) => (
                <div
                  key={tool.name}
                  className={`p-3.5 rounded-control border flex items-center justify-between gap-3 ${
                    tool.completed
                      ? 'bg-forest-50/45 border-forest-200'
                      : 'bg-surface-subtle border-line'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-sm font-bold text-ink-primary">{tool.name}</span>
                      {tool.completed ? (
                        tool.evidence_sources.map((s) => (
                          <Badge key={s} variant={EVIDENCE_BADGE_VARIANT[s] || 'forest'} size="xs">
                            {s}
                          </Badge>
                        ))
                      ) : (
                        <Badge variant="neutral" size="xs">To Practice</Badge>
                      )}
                    </div>
                    <p className="text-xs text-ink-secondary mt-0.5">{tool.purpose}</p>
                  </div>
                  <a
                    href={tool.url}
                    target="_blank"
                    rel="noreferrer"
                    className="text-xs font-semibold text-forest-800 hover:underline inline-flex items-center gap-1 shrink-0"
                  >
                    Docs <ExternalLink className="w-3 h-3" aria-hidden="true" />
                  </a>
                </div>
              ))}
            </div>
          </Card>

          <Card>
            <SectionTitle
              icon={Award}
              title="Industry Certifications"
              subtitle="High-signal credentials recognized globally by recruiters"
            />
            <div className="space-y-3">
              {activeRoadmap.certifications.map((cert) => (
                <a
                  key={cert.name}
                  href={cert.url}
                  target="_blank"
                  rel="noreferrer"
                  className="p-4 rounded-control bg-surface-subtle border border-line hover:border-forest-400 transition-all duration-150 flex items-center justify-between gap-3 group"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-ink-primary group-hover:text-forest-800 transition-colors">
                      {cert.name}
                    </p>
                    <p className="text-xs text-ink-muted mt-0.5">Provider: {cert.provider}</p>
                  </div>
                  <ExternalLink className="w-4 h-4 text-ink-muted group-hover:text-forest-800 shrink-0" aria-hidden="true" />
                </a>
              ))}
            </div>
          </Card>
        </div>

        {/* Resume Upload Modal */}
        <ResumeUploadModal
          open={showResumeModal}
          onClose={() => setShowResumeModal(false)}
          resumeFile={resumeFile}
          setResumeFile={setResumeFile}
          resumeText={resumeText}
          setResumeText={setResumeText}
          uploading={uploadingResume}
          onSubmit={handleUploadResume}
        />
      </PageContainer>
    );
  }

  // Card-Wise Global Roadmaps Directory
  return (
    <PageContainer className="py-6 sm:py-8 space-y-8">
      <PageHeader
        eyebrow="Global IT Career Tracks"
        eyebrowIcon={Globe}
        title="Industry-Oriented IT Roadmaps"
        subtitle="Explore global engineering career paths—automatically checked against your Profile, GitHub repositories, and uploaded Resume."
        action={
          <div className="flex items-center gap-2.5 flex-wrap">
            <Button variant="outline" to="/profile">
              <Github className="w-4 h-4" aria-hidden="true" />
              {evidenceSummary?.github_connected
                ? `@${evidenceSummary.github_username}`
                : 'Connect GitHub'}
            </Button>
            <Button onClick={() => setShowResumeModal(true)}>
              <Upload className="w-4 h-4" aria-hidden="true" />
              {evidenceSummary?.resume_uploaded ? 'Update Resume' : 'Upload Resume'}
            </Button>
          </div>
        }
      />

      {/* Evidence Sync Status Strip */}
      <Card variant="tinted" padding="p-4 sm:p-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-3 flex-wrap">
            <span className="text-xs font-bold uppercase tracking-wider text-ink-muted">
              Live Roadmap Evidence:
            </span>
            <Badge variant="forest" size="sm">
              {evidenceSummary?.profile_skills_count || 0} Profile Skills
            </Badge>
            <Badge variant={evidenceSummary?.github_connected ? 'info' : 'neutral'} size="sm" icon={Github}>
              {evidenceSummary?.github_connected
                ? `GitHub (${evidenceSummary.github_repos_count || 0} repos)`
                : 'GitHub Not Synced'}
            </Badge>
            <Badge variant={evidenceSummary?.resume_uploaded ? 'purple' : 'neutral'} size="sm" icon={FileText}>
              {evidenceSummary?.resume_uploaded
                ? `Resume (${evidenceSummary.resume_skills_count} skills)`
                : 'No Resume Uploaded'}
            </Badge>
          </div>

          <span className="text-xs text-ink-secondary">
            Click any card to inspect exact topics, practice tools &amp; certifications.
          </span>
        </div>
      </Card>

      {/* Filters & Search */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex flex-wrap gap-2" role="group" aria-label="Roadmap categories">
          {categories.map((cat) => {
            const active = selectedCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                aria-pressed={active}
                onClick={() => setSelectedCategory(cat)}
                className={`px-3.5 py-2 rounded-pill text-xs font-semibold border transition-all duration-150 ${
                  active
                    ? 'bg-forest-800 text-white border-forest-900 shadow-sm'
                    : 'bg-surface text-ink-secondary border-line-strong hover:border-forest-400'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>

        <div className="w-full md:w-72">
          <Input
            icon={Search}
            type="text"
            aria-label="Search roadmaps or technologies"
            placeholder="Search role, tech, or tool..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
      </div>

      {/* Card-Wise Roadmaps Grid */}
      {filteredRoadmaps.length === 0 ? (
        <Card>
          <EmptyState
            icon={MapIcon}
            title="No roadmaps match your filter"
            description="Try clearing the search query or selecting All categories."
          />
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredRoadmaps.map((rm) => {
            const allItems = rm.phases.flatMap((p) => p.items);
            const completedItems = allItems.filter((i) => i.completed);
            const pendingItems = allItems.filter((i) => !i.completed);

            return (
              <Card
                key={rm.id}
                interactive
                className="flex flex-col justify-between gap-5"
              >
                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <Badge variant="forest" size="xs">
                      {rm.category}
                    </Badge>
                    <Badge variant="cream" shape="tag" size="xs">
                      {rm.demand_level}
                    </Badge>
                  </div>

                  <div>
                    <h2 className="text-lg font-extrabold text-ink-primary leading-snug">
                      {rm.title}
                    </h2>
                    <p className="text-xs text-ink-secondary mt-1.5 leading-relaxed line-clamp-2">
                      {rm.summary}
                    </p>
                  </div>

                  {/* Progress Meter */}
                  <div>
                    <div className="flex items-center justify-between text-xs font-bold mb-1.5">
                      <span className="text-ink-primary">
                        {rm.completed_count} / {rm.total_count} Completed
                      </span>
                      <span className="text-forest-800 tabular-nums">
                        {Math.round(rm.completion_percentage)}%
                      </span>
                    </div>
                    <div className="w-full h-2 rounded-pill bg-surface-muted overflow-hidden border border-line">
                      <div
                        className="h-full bg-forest-700 rounded-pill transition-all duration-700"
                        style={{ width: `${rm.completion_percentage}%` }}
                      />
                    </div>
                  </div>

                  {/* Completed vs Remaining Tech Preview */}
                  <div className="space-y-2">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-ink-muted">
                      Tech Checklist
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {completedItems.slice(0, 4).map((item) => (
                        <Badge key={item.name} variant="forest" shape="tag" size="xs" icon={CheckCircle2}>
                          {item.name}
                        </Badge>
                      ))}
                      {pendingItems.slice(0, 4).map((item) => (
                        <Badge key={item.name} variant="neutral" shape="tag" size="xs">
                          {item.name}
                        </Badge>
                      ))}
                      {allItems.length > 8 && (
                        <Badge variant="cream" shape="tag" size="xs">
                          +{allItems.length - 8} more
                        </Badge>
                      )}
                    </div>
                  </div>

                  {/* Practice Tools Preview */}
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-wider text-ink-muted mb-1.5">
                      Tools to Practice ({rm.tools_completed_count}/{rm.tools_total_count})
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {rm.tools_to_master.map((t) => (
                        <span
                          key={t.name}
                          className={`text-[11px] font-semibold px-2 py-0.5 rounded border ${
                            t.completed
                              ? 'bg-forest-50 text-forest-900 border-forest-200'
                              : 'bg-surface-subtle text-ink-secondary border-line'
                          }`}
                        >
                          {t.name}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="pt-4 border-t border-line flex items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold text-ink-muted inline-flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5" aria-hidden="true" /> {rm.avg_timeline}
                  </span>
                  <Button size="sm" onClick={() => setActiveRoadmapId(rm.id)}>
                    View Roadmap <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </Button>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      <ResumeUploadModal
        open={showResumeModal}
        onClose={() => setShowResumeModal(false)}
        resumeFile={resumeFile}
        setResumeFile={setResumeFile}
        resumeText={resumeText}
        setResumeText={setResumeText}
        uploading={uploadingResume}
        onSubmit={handleUploadResume}
      />
    </PageContainer>
  );
};

const ResumeUploadModal = ({
  open,
  onClose,
  resumeFile,
  setResumeFile,
  resumeText,
  setResumeText,
  uploading,
  onSubmit,
}) => (
  <Modal
    open={open}
    onClose={onClose}
    title="Upload or Paste Resume"
    description="StudentPulse extracts your technical skills, tools, and certifications to check off roadmap progress automatically."
    maxWidth="max-w-lg"
  >
    <form onSubmit={onSubmit} className="space-y-4">
      <div>
        <label className="block text-xs font-bold uppercase tracking-wider text-ink-primary mb-2">
          Upload Resume File (.pdf, .txt, .md)
        </label>
        <label className="flex flex-col items-center justify-center p-5 rounded-control border-2 border-dashed border-line-strong hover:border-forest-500 bg-surface-subtle cursor-pointer transition-colors">
          <Upload className="w-6 h-6 text-forest-700 mb-2" aria-hidden="true" />
          <span className="text-xs font-bold text-ink-primary">
            {resumeFile ? resumeFile.name : 'Click to select PDF or TXT resume'}
          </span>
          <span className="text-[11px] text-ink-muted mt-0.5">
            Skills &amp; certifications are auto-synced to your Profile and Roadmaps
          </span>
          <input
            type="file"
            accept=".pdf,.txt,.md"
            onChange={(e) => setResumeFile(e.target.files?.[0] || null)}
            className="sr-only"
          />
        </label>
      </div>

      <Textarea
        label="Or Paste Resume Text"
        rows={5}
        placeholder="Paste skills, experience, projects, or certifications from your resume..."
        value={resumeText}
        onChange={(e) => setResumeText(e.target.value)}
      />

      <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-line">
        <Button variant="outline" size="sm" onClick={onClose}>
          Cancel
        </Button>
        <Button
          type="submit"
          size="sm"
          loading={uploading}
          disabled={!resumeFile && !resumeText.trim()}
        >
          <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
          Analyze &amp; Sync Resume
        </Button>
      </div>
    </form>
  </Modal>
);
