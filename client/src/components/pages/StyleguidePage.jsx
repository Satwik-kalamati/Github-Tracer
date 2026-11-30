import React, { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Type,
  AlignLeft,
  CheckCircle2,
  Clock,
  Sparkles,
  ArrowRight,
  Code2,
  Layers,
  ShieldCheck,
  TrendingUp,
} from 'lucide-react'
import {
  CosmicBackground,
  GlassCard,
  OutlinedTitle,
  Button,
  Badge,
  KpiCard,
  Heading,
  Text,
  Label,
  Metric,
  Mono,
} from '../shared'

export default function StyleguidePage() {
  const [activeTab, setActiveTab] = useState('all')

  const typeScale = [
    {
      name: '--text-display',
      class: 'text-display',
      spec: 'clamp(2.5rem, 6vw, 4.5rem)',
      leading: '1.05',
      weight: '800 (Extrabold)',
      tracking: '-0.01em',
      sample: 'Cosmic Intelligence',
      usage: 'Landing Hero only',
    },
    {
      name: '--text-h1',
      class: 'text-h1',
      spec: 'clamp(1.5rem, 2.6vw, 2.125rem)',
      leading: '1.15',
      weight: '700 (Bold)',
      tracking: '0 (0.02em in box)',
      sample: 'STUDENT DASHBOARD',
      usage: 'Inner page titles in outlined box',
    },
    {
      name: '--text-h2',
      class: 'text-h2',
      spec: 'clamp(1.25rem, 2vw, 1.5rem)',
      leading: '1.25',
      weight: '700 (Bold)',
      tracking: '0',
      sample: 'Department Metrics',
      usage: 'Section headings, modal titles',
    },
    {
      name: '--text-h3',
      class: 'text-h3',
      spec: '1.125rem (18px)',
      leading: '1.35',
      weight: '600 (Semibold)',
      tracking: '0',
      sample: 'Contribution Overview',
      usage: 'Card titles, sub-sections',
    },
    {
      name: '--text-body',
      class: 'text-body',
      spec: '0.9375rem (15px)',
      leading: '1.6',
      weight: '400 (Regular)',
      tracking: '0',
      sample: 'Track, analyze and celebrate student activity across departmental Git repositories with granular telemetry.',
      usage: 'Body copy, descriptions (max 62ch - 70ch)',
    },
    {
      name: '--text-body-sm',
      class: 'text-body-sm',
      spec: '0.875rem (14px)',
      leading: '1.5',
      weight: '400 (Regular)',
      tracking: '0',
      sample: 'Secondary metadata, navigation links, table cells, and form inputs.',
      usage: 'Sidebar items, table content, forms',
    },
    {
      name: '--text-label',
      class: 'text-label',
      spec: '0.75rem (12px)',
      leading: '1.3',
      weight: '600 (Semibold)',
      tracking: '0.08em (uppercase)',
      sample: 'DEPARTMENT TRACKING',
      usage: 'Eyebrows, KPI headers, section labels',
    },
    {
      name: '--text-caption',
      class: 'text-caption',
      spec: '0.75rem (12px)',
      leading: '1.4',
      weight: '400 (Regular)',
      tracking: '0',
      sample: 'Last synced 2 hours ago via GitHub webhooks',
      usage: 'Timestamps, badges, chart labels, footnotes',
    },
    {
      name: '--text-metric',
      class: 'text-metric',
      spec: 'clamp(2rem, 3vw, 2.5rem)',
      leading: '1.0',
      weight: '700 (Bold)',
      tracking: '0 (tabular-nums)',
      sample: '1,280',
      unit: 'Commits',
      usage: 'KPI metric numbers',
    },
    {
      name: '--text-button',
      class: 'text-button',
      spec: '0.875rem (14px)',
      leading: '1.0',
      weight: '600 (Semibold)',
      tracking: '0.01em',
      sample: 'Create Project',
      usage: 'Buttons, interactive chips',
    },
  ]

  const colorTokens = [
    {
      name: 'Primary Text',
      token: '--color-text-primary',
      value: 'rgba(255, 255, 255, 0.92)',
      bg: 'rgba(26, 2, 8, 0.60)',
      contrast: '13.5:1',
      rating: 'AAA (Pass)',
      ratingColor: '#34d399',
      usage: 'Headings, active icons, high-emphasis text',
      sample: 'High emphasis text and titles',
    },
    {
      name: 'Body Text',
      token: '--color-text-body',
      value: 'rgba(255, 255, 255, 0.82)',
      bg: 'rgba(26, 2, 8, 0.60)',
      contrast: '11.2:1',
      rating: 'AAA (Pass)',
      ratingColor: '#34d399',
      usage: 'Main paragraph text, card content',
      sample: 'Standard readable paragraph body copy',
    },
    {
      name: 'Secondary Text',
      token: '--color-text-secondary',
      value: 'rgba(255, 255, 255, 0.68)',
      bg: 'rgba(26, 2, 8, 0.60)',
      contrast: '8.1:1',
      rating: 'AAA (Pass)',
      ratingColor: '#34d399',
      usage: 'Subtitles, secondary labels, metadata (min 0.65)',
      sample: 'Secondary explanatory descriptions',
    },
    {
      name: 'Disabled / Subtle Text',
      token: '--color-text-disabled',
      value: 'rgba(255, 255, 255, 0.45)',
      bg: 'rgba(26, 2, 8, 0.60)',
      contrast: '4.6:1',
      rating: 'AA (Pass)',
      ratingColor: '#fbbf24',
      usage: 'Disabled state, subtle grid lines, placeholders',
      sample: 'Non-critical disabled metadata',
    },
    {
      name: 'In-Progress Status',
      token: '--color-status-in-progress',
      value: '#ff6b81',
      bg: 'rgba(26, 2, 8, 0.60)',
      contrast: '5.8:1',
      rating: 'AA (Pass)',
      ratingColor: '#34d399',
      usage: 'In-progress status accent, active badges',
      sample: 'In progress · 4 milestones remaining',
    },
    {
      name: 'Completed Status',
      token: '--color-status-completed',
      value: '#34d399',
      bg: 'rgba(26, 2, 8, 0.60)',
      contrast: '8.9:1',
      rating: 'AAA (Pass)',
      ratingColor: '#34d399',
      usage: 'Success notifications, completed tags only',
      sample: 'Completed · 100% verified',
    },
  ]

  const tabularRows = [
    { repo: 'insight-telemetry-engine', progress: '68%', count: 124, date: '14 Oct 2026' },
    { repo: 'campus-portal-core', progress: '42%', count: 86, date: '02 Nov 2026' },
    { repo: 'neural-curriculum-planner', progress: '24%', count: 39, date: '19 Nov 2026' },
    { repo: 'distributed-lab-grader', progress: '100%', count: 412, date: '25 Nov 2026' },
    { repo: 'astronomy-data-pipeline', progress: '05%', count: 12, date: '01 Dec 2026' },
  ]

  return (
    <div className="min-h-screen bg-bg text-text">
      {/* Top Banner & Header */}
      <div className="relative border-b border-white/10 bg-gradient-to-b from-[#c8102e]/25 to-transparent px-6 py-10 md:py-16">
        <div className="max-w-[1280px] mx-auto">
          <div className="flex items-center gap-2 mb-3">
            <span className="font-body text-label font-semibold uppercase tracking-[0.08em] text-white/70">
              DEVELOPER SPECIFICATION
            </span>
            <span className="px-2 py-0.5 rounded-full bg-[#ff6b81]/20 border border-[#ff6b81]/50 text-caption font-semibold text-[#ff6b81]">
              DEV ONLY
            </span>
          </div>

          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-6">
            <OutlinedTitle size="md">
              DESIGN SYSTEM // STYLEGUIDE
            </OutlinedTitle>

            <div className="flex items-center gap-3">
              <Link to="/student">
                <Button variant="secondary" size="sm">
                  Back to Dashboard
                </Button>
              </Link>
            </div>
          </div>

          <p className="font-body text-body font-normal text-white/[0.78] max-w-[62ch] leading-[1.6]">
            Live reference for typography tokens, type scale, font families, tabular numeric alignment,
            WCAG contrast metrics, and core UI components. All styling is driven strictly through global design tokens.
          </p>

          {/* Quick jump navigation */}
          <div className="flex flex-wrap gap-2 mt-8 pt-6 border-t border-white/10">
            {['all', 'fonts', 'scale', 'tabular', 'contrast', 'components'].map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setActiveTab(tab)}
                className={`px-3 py-1.5 rounded-[8px] font-body text-button font-semibold transition-all ${
                  activeTab === tab
                    ? 'bg-accent text-white shadow-sm'
                    : 'bg-white/[0.08] text-white/80 hover:bg-white/[0.14] hover:text-white'
                }`}
              >
                {tab === 'all' ? 'All Tokens' : tab.charAt(0).toUpperCase() + tab.slice(1)}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="max-w-[1280px] mx-auto px-6 py-12 flex flex-col gap-16">
        {/* =========================================================================
            SECTION 1: FONT FAMILIES
           ========================================================================= */}
        {(activeTab === 'all' || activeTab === 'fonts') && (
          <section id="fonts">
            <div className="flex items-center gap-3 mb-6">
              <Type className="w-5 h-5 text-[#ff4d6a]" />
              <Heading level={2}>Font Families & Fallbacks</Heading>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {/* Montserrat */}
              <GlassCard className="p-6">
                <div className="flex items-center justify-between mb-3">
                  <span className="font-body text-label uppercase text-white/65">
                    Heading Stack
                  </span>
                  <span className="text-caption font-mono text-white/60">
                    --font-heading
                  </span>
                </div>
                <h3 className="font-heading text-2xl font-bold text-white mb-2">
                  Montserrat
                </h3>
                <div className="flex gap-2 mb-4">
                  <Badge variant="in-progress">600</Badge>
                  <Badge variant="in-progress">700</Badge>
                  <Badge variant="in-progress">800</Badge>
                </div>
                <p className="font-body text-body-sm text-white/[0.78] mb-4">
                  Used for page headings, the outlined title box, metric numbers, and branding.
                  Weights 300 and 400 are purged.
                </p>
                <div className="p-3 rounded-lg bg-surface-2 border border-white/10 font-mono text-caption text-white/60">
                  system-ui, -apple-system, &quot;Segoe UI&quot;, sans-serif
                </div>
              </GlassCard>

              {/* Inter */}
              <GlassCard className="p-6">
                <div className="flex items-center justify-between mb-3">
                  <span className="font-body text-label uppercase text-white/65">
                    Body Stack
                  </span>
                  <span className="text-caption font-mono text-white/60">
                    --font-body
                  </span>
                </div>
                <h3 className="font-body text-2xl font-bold text-white mb-2">
                  Inter
                </h3>
                <div className="flex gap-2 mb-4">
                  <Badge variant="completed">400</Badge>
                  <Badge variant="completed">500</Badge>
                  <Badge variant="completed">600</Badge>
                </div>
                <p className="font-body text-body-sm text-white/[0.78] mb-4">
                  Used everywhere else: body copy, sidebar items, tables, forms, buttons, chips, and tooltips.
                </p>
                <div className="p-3 rounded-lg bg-surface-2 border border-white/10 font-mono text-caption text-white/60">
                  system-ui, -apple-system, &quot;Segoe UI&quot;, sans-serif
                </div>
              </GlassCard>

              {/* JetBrains Mono */}
              <GlassCard className="p-6">
                <div className="flex items-center justify-between mb-3">
                  <span className="font-body text-label uppercase text-white/65">
                    Monospace Stack
                  </span>
                  <span className="text-caption font-mono text-white/60">
                    --font-mono
                  </span>
                </div>
                <h3 className="font-mono text-2xl font-bold text-white mb-2">
                  JetBrains Mono
                </h3>
                <div className="flex gap-2 mb-4">
                  <Badge variant="neutral">400</Badge>
                  <Badge variant="neutral">500</Badge>
                </div>
                <p className="font-body text-body-sm text-white/[0.78] mb-4">
                  Used for commit SHAs, repo full names, file paths, the &quot;Ctrl K&quot; shortcut chip, and code.
                </p>
                <div className="p-3 rounded-lg bg-surface-2 border border-white/10 font-mono text-caption text-white/60">
                  ui-monospace, Menlo, monospace
                </div>
              </GlassCard>
            </div>
          </section>
        )}

        {/* =========================================================================
            SECTION 2: TYPE SCALE SPECIMENS
           ========================================================================= */}
        {(activeTab === 'all' || activeTab === 'scale') && (
          <section id="scale">
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center gap-3">
                <Layers className="w-5 h-5 text-[#ff4d6a]" />
                <Heading level={2}>Rem-Based Type Scale</Heading>
              </div>
              <span className="font-body text-caption text-white/60">
                Base 16px · Never drops below 12px
              </span>
            </div>

            <GlassCard className="p-0 overflow-hidden divide-y divide-white/10">
              {typeScale.map((item) => (
                <div
                  key={item.name}
                  className="p-5 md:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4 hover:bg-white/[0.02] transition-colors"
                >
                  <div className="lg:w-1/3">
                    <div className="flex items-center gap-2 mb-1">
                      <code className="font-mono text-caption text-[#ff4d6a] font-semibold">
                        {item.name}
                      </code>
                      <span className="px-1.5 py-0.5 rounded bg-white/10 text-caption font-mono text-white/70">
                        .{item.class}
                      </span>
                    </div>
                    <div className="font-body text-caption text-white/60">
                      {item.spec} · Leading: {item.leading} · Tracking: {item.tracking}
                    </div>
                    <div className="font-body text-caption text-white/50 mt-0.5 italic">
                      {item.usage}
                    </div>
                  </div>

                  <div className="lg:w-2/3 overflow-x-auto py-1">
                    <div className={`${item.class} text-white`}>
                      {item.sample}
                      {item.unit && (
                        <span className="font-body text-body-sm font-medium text-white/70 ml-1.5 align-baseline">
                          {item.unit}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </GlassCard>
          </section>
        )}

        {/* =========================================================================
            SECTION 3: TABULAR NUMERIC ALIGNMENT
           ========================================================================= */}
        {(activeTab === 'all' || activeTab === 'tabular') && (
          <section id="tabular">
            <div className="flex items-center gap-3 mb-6">
              <Code2 className="w-5 h-5 text-[#ff4d6a]" />
              <Heading level={2}>Tabular Figures Alignment</Heading>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Percentages & Metrics Alignment */}
              <GlassCard className="p-6">
                <div className="flex items-center justify-between mb-4">
                  <Label opacity="65">NUMBERS & PERCENTAGES ALIGNMENT</Label>
                  <Badge variant="completed">tabular-nums lining-nums</Badge>
                </div>
                <p className="font-body text-body-sm text-white/[0.78] mb-6">
                  Digits are rendered with uniform character widths so columns of percentages,
                  dates, and metrics align perfectly vertically without jitter.
                </p>

                <div className="flex flex-col divide-y divide-white/10 border border-white/10 rounded-lg overflow-hidden bg-white/[0.02]">
                  {tabularRows.map((row) => (
                    <div key={row.repo} className="flex items-center justify-between px-4 py-3">
                      <div className="font-mono text-body-sm text-white/80 truncate max-w-[220px]">
                        {row.repo}
                      </div>
                      <div className="flex items-center gap-6">
                        <span className="font-body text-caption text-white/60 tabular-nums">
                          {row.date}
                        </span>
                        <span className="font-mono text-body-sm text-white/90 tabular-nums font-semibold w-12 text-right">
                          {row.progress}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </GlassCard>

              {/* Metric Card Preview */}
              <GlassCard className="p-6 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between mb-4">
                    <Label opacity="65">KPI CARD SPECIFICATION</Label>
                    <Badge variant="in-progress">Shared Component</Badge>
                  </div>
                  <p className="font-body text-body-sm text-white/[0.78] mb-6">
                    Numbers use <code className="text-[#ff4d6a] font-mono">--text-metric</code> (clamp 2rem–2.5rem, weight 700) with tabular figures.
                    The unit is a separate span at 14px weight 500 at 70% opacity, baseline-aligned.
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <KpiCard
                    label="Active Streak"
                    value="12"
                    unit="Days"
                    icon={Clock}
                    trend={[8, 9, 10, 10, 11, 11, 12, 12]}
                  />
                  <KpiCard
                    label="PR Velocity"
                    value="94"
                    unit="%"
                    icon={TrendingUp}
                    trend={[75, 80, 82, 88, 90, 92, 94, 94]}
                  />
                </div>
              </GlassCard>
            </div>
          </section>
        )}

        {/* =========================================================================
            SECTION 4: COLOR AND CONTRAST FOR TEXT (WCAG AA & AAA)
           ========================================================================= */}
        {(activeTab === 'all' || activeTab === 'contrast') && (
          <section id="contrast">
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center gap-3">
                <ShieldCheck className="w-5 h-5 text-[#ff4d6a]" />
                <Heading level={2}>Text Colors & WCAG Contrast</Heading>
              </div>
              <span className="font-body text-caption text-white/60">
                Minimum 4.5:1 required (AA) · Target &gt; 7:1 (AAA)
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {colorTokens.map((token) => (
                <GlassCard key={token.name} className="p-6 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between mb-3">
                      <span className="font-body text-label uppercase text-white/65">
                        {token.name}
                      </span>
                      <span
                        className="px-2 py-0.5 rounded-full text-caption font-semibold border"
                        style={{
                          backgroundColor: `${token.ratingColor}20`,
                          borderColor: `${token.ratingColor}60`,
                          color: token.ratingColor,
                        }}
                      >
                        {token.rating}
                      </span>
                    </div>

                    <div className="mb-4">
                      <div
                        className="text-lg font-semibold mb-1"
                        style={{ color: token.value }}
                      >
                        {token.sample}
                      </div>
                      <div className="font-body text-caption text-white/60">
                        {token.usage}
                      </div>
                    </div>
                  </div>

                  <div className="pt-4 border-t border-white/10 flex items-center justify-between font-mono text-caption">
                    <span className="text-white/50">{token.value}</span>
                    <span className="font-semibold text-white/90">
                      {token.contrast} Contrast
                    </span>
                  </div>
                </GlassCard>
              ))}
            </div>
          </section>
        )}

        {/* =========================================================================
            SECTION 5: SHARED UI COMPONENTS DEMO
           ========================================================================= */}
        {(activeTab === 'all' || activeTab === 'components') && (
          <section id="components">
            <div className="flex items-center gap-3 mb-6">
              <Sparkles className="w-5 h-5 text-[#ff4d6a]" />
              <Heading level={2}>Shared Typography Components</Heading>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Typography Helper Components */}
              <GlassCard className="p-6">
                <div className="flex items-center justify-between mb-4">
                  <Label opacity="65">REUSABLE COMPONENTS</Label>
                  <Badge variant="completed">&lt;Typography /&gt;</Badge>
                </div>

                <div className="flex flex-col gap-4">
                  <div className="p-4 rounded-lg bg-white/[0.03] border border-white/10">
                    <div className="text-caption font-mono text-white/50 mb-1">
                      &lt;Heading level=&#123;3&#125;&gt;
                    </div>
                    <Heading level={3}>Section Title with Balance Wrapping</Heading>
                  </div>

                  <div className="p-4 rounded-lg bg-white/[0.03] border border-white/10">
                    <div className="text-caption font-mono text-white/50 mb-1">
                      &lt;Text variant=&quot;body&quot;&gt;
                    </div>
                    <Text variant="body">
                      Standard paragraph text formatted in Inter 15px with line-height 1.6, max width 62ch, and text-wrap pretty.
                    </Text>
                  </div>

                  <div className="p-4 rounded-lg bg-white/[0.03] border border-white/10">
                    <div className="text-caption font-mono text-white/50 mb-1">
                      &lt;Label opacity=&quot;70&quot;&gt;
                    </div>
                    <Label opacity="70">UPPERCASE EYEBROW LABEL (0.08EM LETTER SPACING)</Label>
                  </div>

                  <div className="p-4 rounded-lg bg-white/[0.03] border border-white/10">
                    <div className="text-caption font-mono text-white/50 mb-1">
                      &lt;Mono&gt;
                    </div>
                    <Mono>commit a7f920c · git checkout -b feature/red-cosmic</Mono>
                  </div>
                </div>
              </GlassCard>

              {/* Buttons and Badges */}
              <GlassCard className="p-6 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between mb-4">
                    <Label opacity="65">BUTTONS & BADGES</Label>
                    <Badge variant="in-progress">Inter 14px / 12px</Badge>
                  </div>

                  <div className="mb-6">
                    <div className="text-caption font-semibold text-white/60 mb-2 uppercase tracking-label">
                      Button Variants (Inter 14px, Weight 600, Tracking 0.01em)
                    </div>
                    <div className="flex flex-wrap gap-3">
                      <Button variant="primary">Primary Action</Button>
                      <Button variant="secondary">Secondary</Button>
                      <Button variant="ghost">Ghost Button</Button>
                      <Button variant="danger">Danger Action</Button>
                    </div>
                  </div>

                  <div>
                    <div className="text-caption font-semibold text-white/60 mb-2 uppercase tracking-label">
                      Status Badges (Inter 12px, Weight 600, Normal Case)
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <Badge variant="in-progress" dot>In progress</Badge>
                      <Badge variant="completed" dot>Completed</Badge>
                      <Badge variant="planning" dot>Planning</Badge>
                      <Badge variant="warning" dot>Warning</Badge>
                      <Badge variant="danger" dot>Blocked</Badge>
                      <Badge variant="neutral">Neutral Tag</Badge>
                    </div>
                  </div>
                </div>

                <div className="mt-6 pt-6 border-t border-white/10 flex items-center justify-between text-caption text-white/60">
                  <span>Outlined Title Box</span>
                  <span className="font-mono text-[#ff4d6a]">2px solid white · 8px 18px padding</span>
                </div>
              </GlassCard>
            </div>
          </section>
        )}
      </div>
    </div>
  )
}
