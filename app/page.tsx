'use client'

import React, { useState, useCallback } from 'react'
import { callAIAgent } from '@/lib/aiAgent'
import { parseLLMJson } from '@/lib/jsonParser'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Switch } from '@/components/ui/switch'
import { Skeleton } from '@/components/ui/skeleton'
import { Table, TableHeader, TableBody, TableHead, TableRow, TableCell } from '@/components/ui/table'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import { Tooltip, TooltipTrigger, TooltipContent, TooltipProvider } from '@/components/ui/tooltip'
import { Alert, AlertTitle, AlertDescription } from '@/components/ui/alert'
import {
  BarChart3, TrendingUp, TrendingDown, ArrowUp, ArrowDown, ArrowRight,
  Loader2, Download, ChevronLeft, X, Home,
  FileText, Filter, RefreshCw, AlertCircle, Plus
} from 'lucide-react'

// ---- Constants ----
const MANAGER_AGENT_ID = '69a1aabc826ad862d45158b2'
const GOOGLE_ADS_AGENT_ID = '69a1aa65f0b6b0621c8ecb1a'
const BUDGET_STRATEGY_AGENT_ID = '69a1aaa163cead3f400eb193'

const THEME_VARS = {
  '--background': '220 15% 97%',
  '--foreground': '220 20% 15%',
  '--card': '0 0% 100%',
  '--card-foreground': '220 20% 15%',
  '--primary': '220 75% 50%',
  '--primary-foreground': '0 0% 100%',
  '--secondary': '220 12% 92%',
  '--secondary-foreground': '220 20% 15%',
  '--accent': '160 65% 40%',
  '--accent-foreground': '0 0% 100%',
  '--destructive': '0 70% 50%',
  '--destructive-foreground': '0 0% 100%',
  '--muted': '220 10% 90%',
  '--muted-foreground': '220 12% 50%',
  '--border': '220 15% 88%',
  '--ring': '220 75% 50%',
  '--radius': '0.125rem',
} as React.CSSProperties

// ---- Interfaces ----
interface PerformanceSummary {
  total_sales?: number
  average_roas?: number
  total_spend?: number
  impression_share_lost?: number
  trends?: string
}

interface CampaignData {
  campaign_name?: string
  status?: string
  sales_1w?: number
  sales_2w?: number
  sales_3w?: number
  roas_1w?: number
  roas_2w?: number
  roas_3w?: number
  cost_1w?: number
  cost_2w?: number
  cost_3w?: number
  impression_share_1w?: number
  impression_share_loss_1w?: number
}

interface Recommendation {
  step_number?: number
  campaign_name?: string
  action?: string
  current_budget?: number
  recommended_budget?: number
  expected_impact?: string
  reasoning?: string
}

interface ArtifactFile {
  file_url?: string
  name?: string
  format_type?: string
}

interface AgentResult {
  executive_summary?: string
  performance_summary?: PerformanceSummary
  campaign_data?: CampaignData[]
  trend_comparison?: string
  reallocation_recommendations?: Recommendation[]
  report_generated_at?: string
}

// ---- Sample Data ----
const SAMPLE_RESULT: AgentResult = {
  executive_summary: '## Executive Summary\n\nAnalysis of 4 Google Ads campaigns over 3-week period reveals **mixed performance trends**. Total portfolio sales declined 8% week-over-week while ROAS improved marginally. Budget reallocation from underperforming Display campaigns to high-ROAS Shopping campaigns is recommended.\n\n### Key Highlights\n- Shopping campaigns show **strongest ROAS** at 4.2x\n- Brand campaign impressions declining due to budget constraints\n- Search Non-Brand has **highest growth potential**',
  performance_summary: {
    total_sales: 127450.80,
    average_roas: 3.42,
    total_spend: 37250.00,
    impression_share_lost: 18.5,
    trends: 'Sales trending **down 8%** WoW. ROAS **up 3%**. Impression share loss **increasing** due to budget caps on high-performing campaigns.'
  },
  campaign_data: [
    { campaign_name: 'Brand - Core', status: 'Active', sales_1w: 32100, sales_2w: 34500, sales_3w: 36200, roas_1w: 5.2, roas_2w: 5.0, roas_3w: 4.8, cost_1w: 6173, cost_2w: 6900, cost_3w: 7541, impression_share_1w: 72, impression_share_loss_1w: 15 },
    { campaign_name: 'Shopping - Products', status: 'Active', sales_1w: 45200, sales_2w: 42800, sales_3w: 40100, roas_1w: 4.2, roas_2w: 4.0, roas_3w: 3.8, cost_1w: 10762, cost_2w: 10700, cost_3w: 10552, impression_share_1w: 58, impression_share_loss_1w: 28 },
    { campaign_name: 'Search - Non-Brand', status: 'Active', sales_1w: 28900, sales_2w: 27200, sales_3w: 25800, roas_1w: 2.8, roas_2w: 2.6, roas_3w: 2.5, cost_1w: 10321, cost_2w: 10461, cost_3w: 10320, impression_share_1w: 45, impression_share_loss_1w: 22 },
    { campaign_name: 'Display - Retargeting', status: 'Active', sales_1w: 21250, sales_2w: 23100, sales_3w: 24500, roas_1w: 2.1, roas_2w: 2.4, roas_3w: 2.6, cost_1w: 10119, cost_2w: 9625, cost_3w: 9423, impression_share_1w: 65, impression_share_loss_1w: 8 }
  ],
  trend_comparison: '## Trend Comparison\n\n**Shopping - Products** is the top performer with improving ROAS (3.8 to 4.2) and is constrained by budget (28% impression share lost).\n\n**Display - Retargeting** shows declining performance with ROAS dropping from 2.6 to 2.1 over 3 weeks.\n\n**Search - Non-Brand** maintains steady growth with improving ROAS week-over-week.\n\n**Brand - Core** shows stable but high ROAS, losing 15% impression share to budget.',
  reallocation_recommendations: [
    { step_number: 1, campaign_name: 'Shopping - Products', action: 'Increase Budget', current_budget: 10762, recommended_budget: 13500, expected_impact: '+$6,800 incremental sales, ROAS maintained at 4.0+', reasoning: 'Highest ROAS with significant impression share loss (28%) indicates strong demand not being captured.' },
    { step_number: 2, campaign_name: 'Display - Retargeting', action: 'Decrease Budget', current_budget: 10119, recommended_budget: 7500, expected_impact: 'Save $2,619 with minimal sales impact (~$1,200 reduction)', reasoning: 'Declining ROAS trend (2.6 to 2.1) suggests audience fatigue. Reduce spend and refresh creatives.' },
    { step_number: 3, campaign_name: 'Search - Non-Brand', action: 'Maintain Budget', current_budget: 10321, recommended_budget: 10500, expected_impact: 'Stable performance with slight ROAS improvement expected', reasoning: 'Steady improving ROAS trend. Small increase to capture additional impression share.' },
    { step_number: 4, campaign_name: 'Brand - Core', action: 'Slight Increase', current_budget: 6173, recommended_budget: 6750, expected_impact: '+5% impression share recovery, ~$1,500 additional sales', reasoning: 'High ROAS (5.2x) justifies budget increase to reduce 15% impression share loss.' }
  ],
  report_generated_at: '2025-01-15T14:32:00Z'
}

const SAMPLE_PDF_FILES: ArtifactFile[] = [
  { file_url: 'https://example.com/report.pdf', name: 'AdBudget_Optimization_Report.pdf', format_type: 'pdf' }
]

// ---- Helpers ----
function formatCurrency(value: number | undefined): string {
  if (value === undefined || value === null) return '$0.00'
  return '$' + value.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
}

function formatNumber(value: number | undefined, decimals = 2): string {
  if (value === undefined || value === null) return '0'
  return value.toFixed(decimals)
}

function formatPercent(value: number | undefined): string {
  if (value === undefined || value === null) return '0%'
  return value.toFixed(1) + '%'
}

function renderMarkdown(text: string) {
  if (!text) return null
  return (
    <div className="space-y-2">
      {text.split('\n').map((line, i) => {
        if (line.startsWith('### ')) return <h4 key={i} className="font-semibold text-sm mt-3 mb-1">{line.slice(4)}</h4>
        if (line.startsWith('## ')) return <h3 key={i} className="font-semibold text-base mt-3 mb-1">{line.slice(3)}</h3>
        if (line.startsWith('# ')) return <h2 key={i} className="font-bold text-lg mt-4 mb-2">{line.slice(2)}</h2>
        if (line.startsWith('- ') || line.startsWith('* ')) return <li key={i} className="ml-4 list-disc text-sm">{formatInline(line.slice(2))}</li>
        if (/^\d+\.\s/.test(line)) return <li key={i} className="ml-4 list-decimal text-sm">{formatInline(line.replace(/^\d+\.\s/, ''))}</li>
        if (!line.trim()) return <div key={i} className="h-1" />
        return <p key={i} className="text-sm">{formatInline(line)}</p>
      })}
    </div>
  )
}

function formatInline(text: string) {
  const parts = text.split(/\*\*(.*?)\*\*/g)
  if (parts.length === 1) return text
  return parts.map((part, i) =>
    i % 2 === 1 ? <strong key={i} className="font-semibold">{part}</strong> : part
  )
}

function safeParseData(data: unknown): AgentResult | null {
  if (!data) return null
  if (typeof data === 'string') {
    try {
      return parseLLMJson(data) as AgentResult
    } catch {
      return null
    }
  }
  return data as AgentResult
}

// ---- ErrorBoundary ----
class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; error: string }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props)
    this.state = { hasError: false, error: '' }
  }
  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error: error.message }
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-background text-foreground">
          <div className="text-center p-8 max-w-md">
            <h2 className="text-xl font-semibold mb-2">Something went wrong</h2>
            <p className="text-muted-foreground mb-4 text-sm">{this.state.error}</p>
            <button onClick={() => this.setState({ hasError: false, error: '' })} className="px-4 py-2 bg-primary text-primary-foreground rounded-md text-sm">Try again</button>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}

// ---- Inline Components ----

function MetricCard({ label, value, subtext, icon, trend }: {
  label: string
  value: string
  subtext?: string
  icon: React.ReactNode
  trend?: 'up' | 'down' | 'neutral'
}) {
  return (
    <Card className="border border-border bg-card">
      <CardContent className="p-4">
        <div className="flex items-start justify-between">
          <div className="space-y-1">
            <p className="text-[10px] font-medium text-muted-foreground tracking-wider uppercase">{label}</p>
            <p className="text-2xl font-semibold tracking-tight text-foreground">{value}</p>
            {subtext && (
              <div className="flex items-center gap-1">
                {trend === 'up' && <ArrowUp className="h-3 w-3 text-emerald-600" />}
                {trend === 'down' && <ArrowDown className="h-3 w-3 text-red-500" />}
                <p className={cn('text-[11px]', trend === 'up' ? 'text-emerald-600' : trend === 'down' ? 'text-red-500' : 'text-muted-foreground')}>{subtext}</p>
              </div>
            )}
          </div>
          <div className="p-2 bg-secondary rounded-sm">{icon}</div>
        </div>
      </CardContent>
    </Card>
  )
}

function CampaignChip({ name, onRemove }: { name: string; onRemove: () => void }) {
  return (
    <Badge variant="secondary" className="gap-1 px-2 py-1 text-xs font-medium">
      {name}
      <button onClick={onRemove} className="ml-1 hover:text-destructive"><X className="h-3 w-3" /></button>
    </Badge>
  )
}

function AgentStatusItem({ name, role, isActive }: { name: string; role: string; isActive: boolean }) {
  return (
    <div className="flex items-center gap-2 py-1">
      <div className={cn('h-1.5 w-1.5 rounded-full flex-shrink-0', isActive ? 'bg-emerald-500 animate-pulse' : 'bg-muted-foreground/40')} />
      <div className="min-w-0">
        <p className="text-[11px] font-medium text-foreground truncate">{name}</p>
        <p className="text-[10px] text-muted-foreground truncate">{role}</p>
      </div>
    </div>
  )
}

function LoadingSkeleton() {
  return (
    <div className="space-y-6 p-6">
      <div className="flex items-center gap-3">
        <Loader2 className="h-5 w-5 animate-spin text-primary" />
        <p className="text-sm font-medium text-muted-foreground">Analyzing campaigns... This may take a moment.</p>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[1, 2, 3, 4].map((i) => (
          <Card key={i} className="border border-border">
            <CardContent className="p-4 space-y-3">
              <Skeleton className="h-3 w-24" />
              <Skeleton className="h-8 w-32" />
              <Skeleton className="h-3 w-20" />
            </CardContent>
          </Card>
        ))}
      </div>
      <Card className="border border-border">
        <CardContent className="p-4 space-y-3">
          <Skeleton className="h-4 w-48" />
          <Skeleton className="h-32 w-full" />
        </CardContent>
      </Card>
      <Card className="border border-border">
        <CardContent className="p-4 space-y-3">
          <Skeleton className="h-4 w-56" />
          <Skeleton className="h-48 w-full" />
        </CardContent>
      </Card>
    </div>
  )
}

function RecommendationCard({ rec, index }: { rec: Recommendation; index: number }) {
  const budgetDiff = (rec?.recommended_budget ?? 0) - (rec?.current_budget ?? 0)
  const isIncrease = budgetDiff > 0
  const isDecrease = budgetDiff < 0
  const percentChange = (rec?.current_budget ?? 0) > 0 ? ((budgetDiff / (rec?.current_budget ?? 1)) * 100) : 0

  return (
    <Card className="border border-border bg-card">
      <CardContent className="p-4">
        <div className="flex items-start gap-3">
          <div className={cn('flex-shrink-0 w-7 h-7 rounded-sm flex items-center justify-center text-xs font-semibold', isIncrease ? 'bg-emerald-100 text-emerald-700' : isDecrease ? 'bg-red-100 text-red-700' : 'bg-secondary text-muted-foreground')}>
            {rec?.step_number ?? index + 1}
          </div>
          <div className="flex-1 min-w-0 space-y-2">
            <div className="flex items-center gap-2 flex-wrap">
              <p className="text-sm font-semibold text-foreground">{rec?.campaign_name ?? 'Unknown'}</p>
              <Badge variant={isIncrease ? 'default' : isDecrease ? 'destructive' : 'secondary'} className="text-[10px] px-1.5 py-0">
                {rec?.action ?? 'N/A'}
              </Badge>
            </div>
            <div className="flex items-center gap-4 text-xs flex-wrap">
              <span className="text-muted-foreground">Current: <span className="font-medium text-foreground">{formatCurrency(rec?.current_budget)}</span></span>
              <ArrowRight className="h-3 w-3 text-muted-foreground flex-shrink-0" />
              <span className="text-muted-foreground">Recommended: <span className={cn('font-medium', isIncrease ? 'text-emerald-600' : isDecrease ? 'text-red-500' : 'text-foreground')}>{formatCurrency(rec?.recommended_budget)}</span></span>
              <span className={cn('font-medium', isIncrease ? 'text-emerald-600' : isDecrease ? 'text-red-500' : 'text-muted-foreground')}>
                ({isIncrease ? '+' : ''}{percentChange.toFixed(1)}%)
              </span>
            </div>
            {rec?.expected_impact && (
              <p className="text-xs text-muted-foreground"><span className="font-medium">Impact:</span> {rec.expected_impact}</p>
            )}
            {rec?.reasoning && (
              <p className="text-xs text-muted-foreground italic">{rec.reasoning}</p>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

// ---- Dashboard View ----
function DashboardView({
  accountId, setAccountId, campaignInput, setCampaignInput,
  campaigns, addCampaign, removeCampaign,
  selectedWindows, setSelectedWindows,
  onAnalyze, error, showSample, displayData
}: {
  accountId: string
  setAccountId: (v: string) => void
  campaignInput: string
  setCampaignInput: (v: string) => void
  campaigns: string[]
  addCampaign: () => void
  removeCampaign: (n: string) => void
  selectedWindows: string[]
  setSelectedWindows: (v: string[]) => void
  onAnalyze: () => void
  error: string | null
  showSample: boolean
  displayData: AgentResult | null
}) {
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      e.preventDefault()
      addCampaign()
    }
  }

  return (
    <div className="p-6 max-w-2xl mx-auto space-y-6">
      <div className="space-y-1">
        <h2 className="text-lg font-semibold tracking-tight">Campaign Analysis</h2>
        <p className="text-xs text-muted-foreground">Enter your Google Ads account details to analyze campaign performance and get budget reallocation recommendations.</p>
      </div>

      {error && (
        <Alert variant="destructive" className="border-destructive/30">
          <AlertCircle className="h-4 w-4" />
          <AlertTitle className="text-sm">Error</AlertTitle>
          <AlertDescription className="text-xs">{error}</AlertDescription>
        </Alert>
      )}

      <Card className="border border-border bg-card">
        <CardContent className="p-5 space-y-5">
          {/* Account ID */}
          <div className="space-y-1.5">
            <Label htmlFor="account-id" className="text-xs font-medium">Google Ads Account ID</Label>
            <Input id="account-id" placeholder="e.g. 123-456-7890" value={accountId} onChange={(e) => setAccountId(e.target.value)} className="h-9 text-sm" />
          </div>

          {/* Campaign Names */}
          <div className="space-y-1.5">
            <Label className="text-xs font-medium">Campaigns to Analyze</Label>
            <div className="flex gap-2">
              <Input placeholder="Enter campaign name (comma-separated)" value={campaignInput} onChange={(e) => setCampaignInput(e.target.value)} onKeyDown={handleKeyDown} className="h-9 text-sm flex-1" />
              <Button size="sm" variant="secondary" onClick={addCampaign} className="h-9 px-3">
                <Plus className="h-3.5 w-3.5 mr-1" />Add
              </Button>
            </div>
            {campaigns.length > 0 && (
              <div className="flex flex-wrap gap-1.5 mt-2">
                {campaigns.map((c) => (
                  <CampaignChip key={c} name={c} onRemove={() => removeCampaign(c)} />
                ))}
              </div>
            )}
            {campaigns.length === 0 && (
              <p className="text-[11px] text-muted-foreground mt-1">Add campaign names to analyze. You can enter multiple separated by commas.</p>
            )}
          </div>

          {/* Time Windows */}
          <div className="space-y-1.5">
            <Label className="text-xs font-medium">Time Windows</Label>
            <ToggleGroup type="multiple" value={selectedWindows} onValueChange={(v) => { if (v.length > 0) setSelectedWindows(v) }} className="justify-start">
              <ToggleGroupItem value="1W" className="text-xs h-8 px-4">1W</ToggleGroupItem>
              <ToggleGroupItem value="2W" className="text-xs h-8 px-4">2W</ToggleGroupItem>
              <ToggleGroupItem value="3W" className="text-xs h-8 px-4">3W</ToggleGroupItem>
            </ToggleGroup>
            <p className="text-[11px] text-muted-foreground">Select time windows for trend comparison.</p>
          </div>

          <Separator />

          {/* CTA */}
          <Button onClick={onAnalyze} className="w-full h-10 text-sm font-medium">
            <BarChart3 className="h-4 w-4 mr-2" />
            Analyze and Recommend
          </Button>
        </CardContent>
      </Card>

      {/* Recent analyses */}
      <Card className="border border-border bg-card">
        <CardHeader className="p-4 pb-2">
          <CardTitle className="text-sm font-medium">Recent Analyses</CardTitle>
        </CardHeader>
        <CardContent className="p-4 pt-2">
          {showSample && displayData ? (
            <div className="space-y-2">
              <div className="flex items-center justify-between py-2 px-3 bg-secondary/50 rounded-sm">
                <div>
                  <p className="text-xs font-medium">Sample Analysis</p>
                  <p className="text-[10px] text-muted-foreground">{displayData?.report_generated_at ? new Date(displayData.report_generated_at).toLocaleDateString() : 'Recent'}</p>
                </div>
                <Badge variant="secondary" className="text-[10px]">
                  {Array.isArray(displayData?.campaign_data) ? displayData.campaign_data.length : 0} campaigns
                </Badge>
              </div>
            </div>
          ) : (
            <div className="py-8 text-center">
              <FileText className="h-8 w-8 text-muted-foreground/30 mx-auto mb-2" />
              <p className="text-xs text-muted-foreground">No analyses yet. Configure your campaigns above and click Analyze.</p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}

// ---- Results View ----
function ResultsView({
  displayData, summary, campaignRows, recommendations, displayPdf, error, goBack, onRetry, selectedWindows
}: {
  displayData: AgentResult | null
  summary: PerformanceSummary | undefined
  campaignRows: CampaignData[]
  recommendations: Recommendation[]
  displayPdf: ArtifactFile[]
  error: string | null
  goBack: () => void
  onRetry: () => void
  selectedWindows: string[]
}) {
  const hasPdf = Array.isArray(displayPdf) && displayPdf.length > 0

  if (error && !displayData) {
    return (
      <div className="p-6 max-w-lg mx-auto space-y-4">
        <Alert variant="destructive" className="border-destructive/30">
          <AlertCircle className="h-4 w-4" />
          <AlertTitle className="text-sm">Analysis Failed</AlertTitle>
          <AlertDescription className="text-xs">{error}</AlertDescription>
        </Alert>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={goBack}><ChevronLeft className="h-3.5 w-3.5 mr-1" />Back</Button>
          <Button size="sm" onClick={onRetry}><RefreshCw className="h-3.5 w-3.5 mr-1" />Retry</Button>
        </div>
      </div>
    )
  }

  if (!displayData) {
    return (
      <div className="p-6 text-center">
        <p className="text-sm text-muted-foreground">No results to display.</p>
        <Button variant="outline" size="sm" className="mt-4" onClick={goBack}><ChevronLeft className="h-3.5 w-3.5 mr-1" />Back to Dashboard</Button>
      </div>
    )
  }

  return (
    <ScrollArea className="h-full">
      <div className="p-6 space-y-6">
        {/* Top bar */}
        <div className="flex items-center justify-between flex-wrap gap-2">
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="sm" onClick={goBack} className="h-8 px-2">
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <div>
              <h2 className="text-sm font-semibold tracking-tight">Analysis Results</h2>
              {displayData?.report_generated_at && (
                <p className="text-[10px] text-muted-foreground">Generated: {new Date(displayData.report_generated_at).toLocaleString()}</p>
              )}
            </div>
          </div>
          <div className="flex items-center gap-2">
            {hasPdf ? (
              <a href={displayPdf[0]?.file_url ?? '#'} target="_blank" rel="noopener noreferrer">
                <Button size="sm" variant="outline" className="h-8 text-xs">
                  <Download className="h-3.5 w-3.5 mr-1" />Export PDF
                </Button>
              </a>
            ) : (
              <Tooltip>
                <TooltipTrigger asChild>
                  <span>
                    <Button size="sm" variant="outline" className="h-8 text-xs" disabled>
                      <Download className="h-3.5 w-3.5 mr-1" />Export PDF
                    </Button>
                  </span>
                </TooltipTrigger>
                <TooltipContent><p className="text-xs">No PDF available</p></TooltipContent>
              </Tooltip>
            )}
          </div>
        </div>

        {/* Executive Summary */}
        {displayData?.executive_summary && (
          <Card className="border border-border bg-card">
            <CardHeader className="p-4 pb-2">
              <CardTitle className="text-sm font-medium">Executive Summary</CardTitle>
            </CardHeader>
            <CardContent className="p-4 pt-1">
              {renderMarkdown(displayData.executive_summary)}
            </CardContent>
          </Card>
        )}

        {/* Performance Summary Metrics */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <MetricCard label="Total Sales" value={formatCurrency(summary?.total_sales)} icon={<TrendingUp className="h-4 w-4 text-primary" />} subtext="Last period" trend="up" />
          <MetricCard label="Avg ROAS" value={formatNumber(summary?.average_roas) + 'x'} icon={<BarChart3 className="h-4 w-4 text-primary" />} subtext="Return on ad spend" trend="up" />
          <MetricCard label="Total Spend" value={formatCurrency(summary?.total_spend)} icon={<TrendingDown className="h-4 w-4 text-primary" />} subtext="Ad expenditure" trend="neutral" />
          <MetricCard label="Impression Share Lost" value={formatPercent(summary?.impression_share_lost)} icon={<AlertCircle className="h-4 w-4 text-destructive" />} subtext="Due to budget" trend="down" />
        </div>

        {/* Trends summary */}
        {summary?.trends && (
          <Card className="border border-border bg-card">
            <CardHeader className="p-4 pb-2">
              <CardTitle className="text-sm font-medium flex items-center gap-2">
                <TrendingUp className="h-4 w-4 text-primary" />Performance Trends
              </CardTitle>
            </CardHeader>
            <CardContent className="p-4 pt-1">
              {renderMarkdown(summary.trends)}
            </CardContent>
          </Card>
        )}

        {/* Campaign Data Table */}
        <Card className="border border-border bg-card">
          <CardHeader className="p-4 pb-2">
            <div className="flex items-center justify-between">
              <CardTitle className="text-sm font-medium">Campaign Performance Data</CardTitle>
              <Badge variant="secondary" className="text-[10px]">{campaignRows.length} campaigns</Badge>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            {campaignRows.length > 0 ? (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="py-2 px-3 text-[10px] font-semibold uppercase tracking-wider">Campaign</TableHead>
                      <TableHead className="py-2 px-3 text-[10px] font-semibold uppercase tracking-wider">Status</TableHead>
                      {selectedWindows.includes('1W') && <TableHead className="py-2 px-3 text-[10px] font-semibold uppercase tracking-wider text-right">Sales 1W</TableHead>}
                      {selectedWindows.includes('2W') && <TableHead className="py-2 px-3 text-[10px] font-semibold uppercase tracking-wider text-right">Sales 2W</TableHead>}
                      {selectedWindows.includes('3W') && <TableHead className="py-2 px-3 text-[10px] font-semibold uppercase tracking-wider text-right">Sales 3W</TableHead>}
                      {selectedWindows.includes('1W') && <TableHead className="py-2 px-3 text-[10px] font-semibold uppercase tracking-wider text-right">ROAS 1W</TableHead>}
                      {selectedWindows.includes('2W') && <TableHead className="py-2 px-3 text-[10px] font-semibold uppercase tracking-wider text-right">ROAS 2W</TableHead>}
                      {selectedWindows.includes('3W') && <TableHead className="py-2 px-3 text-[10px] font-semibold uppercase tracking-wider text-right">ROAS 3W</TableHead>}
                      {selectedWindows.includes('1W') && <TableHead className="py-2 px-3 text-[10px] font-semibold uppercase tracking-wider text-right">Cost 1W</TableHead>}
                      {selectedWindows.includes('2W') && <TableHead className="py-2 px-3 text-[10px] font-semibold uppercase tracking-wider text-right">Cost 2W</TableHead>}
                      {selectedWindows.includes('3W') && <TableHead className="py-2 px-3 text-[10px] font-semibold uppercase tracking-wider text-right">Cost 3W</TableHead>}
                      <TableHead className="py-2 px-3 text-[10px] font-semibold uppercase tracking-wider text-right">Imp. Share</TableHead>
                      <TableHead className="py-2 px-3 text-[10px] font-semibold uppercase tracking-wider text-right">Imp. Loss</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {campaignRows.map((row, idx) => {
                      const roas1 = row?.roas_1w ?? 0
                      const roas3 = row?.roas_3w ?? 0
                      const roasTrend = roas1 > roas3 ? 'up' : roas1 < roas3 ? 'down' : 'neutral'
                      return (
                        <TableRow key={idx} className="text-xs">
                          <TableCell className="py-2 px-3 font-medium text-xs">{row?.campaign_name ?? 'N/A'}</TableCell>
                          <TableCell className="py-2 px-3">
                            <Badge variant={row?.status === 'Active' ? 'default' : 'secondary'} className="text-[10px] px-1.5 py-0">{row?.status ?? 'Unknown'}</Badge>
                          </TableCell>
                          {selectedWindows.includes('1W') && <TableCell className="py-2 px-3 text-right font-medium text-xs">{formatCurrency(row?.sales_1w)}</TableCell>}
                          {selectedWindows.includes('2W') && <TableCell className="py-2 px-3 text-right text-xs">{formatCurrency(row?.sales_2w)}</TableCell>}
                          {selectedWindows.includes('3W') && <TableCell className="py-2 px-3 text-right text-xs">{formatCurrency(row?.sales_3w)}</TableCell>}
                          {selectedWindows.includes('1W') && (
                            <TableCell className={cn('py-2 px-3 text-right font-medium text-xs', roasTrend === 'up' ? 'text-emerald-600' : roasTrend === 'down' ? 'text-red-500' : '')}>
                              {formatNumber(row?.roas_1w)}x
                            </TableCell>
                          )}
                          {selectedWindows.includes('2W') && <TableCell className="py-2 px-3 text-right text-xs">{formatNumber(row?.roas_2w)}x</TableCell>}
                          {selectedWindows.includes('3W') && <TableCell className="py-2 px-3 text-right text-xs">{formatNumber(row?.roas_3w)}x</TableCell>}
                          {selectedWindows.includes('1W') && <TableCell className="py-2 px-3 text-right text-xs">{formatCurrency(row?.cost_1w)}</TableCell>}
                          {selectedWindows.includes('2W') && <TableCell className="py-2 px-3 text-right text-xs">{formatCurrency(row?.cost_2w)}</TableCell>}
                          {selectedWindows.includes('3W') && <TableCell className="py-2 px-3 text-right text-xs">{formatCurrency(row?.cost_3w)}</TableCell>}
                          <TableCell className="py-2 px-3 text-right text-xs">{formatPercent(row?.impression_share_1w)}</TableCell>
                          <TableCell className={cn('py-2 px-3 text-right font-medium text-xs', (row?.impression_share_loss_1w ?? 0) > 20 ? 'text-red-500' : (row?.impression_share_loss_1w ?? 0) > 10 ? 'text-amber-600' : 'text-emerald-600')}>
                            {formatPercent(row?.impression_share_loss_1w)}
                          </TableCell>
                        </TableRow>
                      )
                    })}
                  </TableBody>
                </Table>
              </div>
            ) : (
              <div className="p-6 text-center">
                <p className="text-xs text-muted-foreground">No campaign data available.</p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Trend Comparison */}
        {displayData?.trend_comparison && (
          <Card className="border border-border bg-card">
            <CardHeader className="p-4 pb-2">
              <CardTitle className="text-sm font-medium flex items-center gap-2">
                <Filter className="h-4 w-4 text-primary" />Trend Comparison
              </CardTitle>
            </CardHeader>
            <CardContent className="p-4 pt-1">
              {renderMarkdown(displayData.trend_comparison)}
            </CardContent>
          </Card>
        )}

        {/* Reallocation Recommendations */}
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <h3 className="text-sm font-semibold tracking-tight">Budget Reallocation Recommendations</h3>
            <Badge variant="secondary" className="text-[10px]">{recommendations.length} steps</Badge>
          </div>
          {recommendations.length > 0 ? (
            <div className="space-y-3">
              {recommendations.map((rec, idx) => (
                <RecommendationCard key={idx} rec={rec} index={idx} />
              ))}
            </div>
          ) : (
            <Card className="border border-border bg-card">
              <CardContent className="p-6 text-center">
                <p className="text-xs text-muted-foreground">No recommendations available.</p>
              </CardContent>
            </Card>
          )}
        </div>

        {/* Additional PDF files listing */}
        {hasPdf && displayPdf.length > 1 && (
          <Card className="border border-border bg-card">
            <CardHeader className="p-4 pb-2">
              <CardTitle className="text-sm font-medium">Report Files</CardTitle>
            </CardHeader>
            <CardContent className="p-4 pt-1 space-y-2">
              {displayPdf.map((f, i) => (
                <a key={i} href={f?.file_url ?? '#'} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 p-2 bg-secondary/50 rounded-sm hover:bg-secondary transition-colors">
                  <FileText className="h-4 w-4 text-primary" />
                  <span className="text-xs font-medium">{f?.name ?? 'Report'}</span>
                  <Badge variant="outline" className="text-[10px] ml-auto">{f?.format_type ?? 'file'}</Badge>
                </a>
              ))}
            </CardContent>
          </Card>
        )}

        {/* Bottom bar */}
        <div className="flex items-center justify-between pt-2 pb-4">
          <Button variant="outline" size="sm" onClick={goBack} className="h-8 text-xs">
            <ChevronLeft className="h-3.5 w-3.5 mr-1" />Back to Dashboard
          </Button>
          {displayData?.report_generated_at && (
            <p className="text-[10px] text-muted-foreground">Report generated: {displayData.report_generated_at}</p>
          )}
        </div>
      </div>
    </ScrollArea>
  )
}

// ---- Main Page ----
export default function Page() {
  // View state
  const [view, setView] = useState<'dashboard' | 'results'>('dashboard')

  // Form state
  const [accountId, setAccountId] = useState('')
  const [campaignInput, setCampaignInput] = useState('')
  const [campaigns, setCampaigns] = useState<string[]>([])
  const [selectedWindows, setSelectedWindows] = useState<string[]>(['1W', '2W', '3W'])

  // Agent state
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [resultData, setResultData] = useState<AgentResult | null>(null)
  const [pdfFiles, setPdfFiles] = useState<ArtifactFile[]>([])
  const [activeAgentId, setActiveAgentId] = useState<string | null>(null)

  // Sample data toggle
  const [showSample, setShowSample] = useState(false)

  // Derived data
  const displayData = showSample ? SAMPLE_RESULT : resultData
  const displayPdf = showSample ? SAMPLE_PDF_FILES : pdfFiles

  // Add campaign chip
  const addCampaign = useCallback(() => {
    const trimmed = campaignInput.trim()
    if (!trimmed) return
    const newCampaigns = trimmed.split(',').map(c => c.trim()).filter(c => c.length > 0 && !campaigns.includes(c))
    setCampaigns(prev => [...prev, ...newCampaigns])
    setCampaignInput('')
  }, [campaignInput, campaigns])

  const removeCampaign = useCallback((name: string) => {
    setCampaigns(prev => prev.filter(c => c !== name))
  }, [])

  // Handle analyze
  const handleAnalyze = useCallback(async () => {
    if (!accountId.trim()) {
      setError('Please enter an Account ID.')
      return
    }
    if (campaigns.length === 0) {
      setError('Please add at least one campaign name.')
      return
    }

    setLoading(true)
    setError(null)
    setResultData(null)
    setPdfFiles([])
    setActiveAgentId(MANAGER_AGENT_ID)
    setView('results')

    const message = `Analyze Google Ads campaigns for Account ID: ${accountId.trim()}. Campaigns to analyze: ${campaigns.join(', ')}. Time windows: ${selectedWindows.join(', ')}. Please pull performance metrics (sales, ROAS, cost, impression share, impression share loss due to budget) for each campaign across the selected time windows, analyze trends, and provide step-by-step budget reallocation recommendations.`

    try {
      const result = await callAIAgent(message, MANAGER_AGENT_ID)
      setActiveAgentId(null)

      if (result?.success && result?.response?.status === 'success') {
        const rawResult = result?.response?.result
        const parsed = safeParseData(rawResult)
        setResultData(parsed)

        const artifactFiles = result?.module_outputs?.artifact_files
        if (Array.isArray(artifactFiles)) {
          setPdfFiles(artifactFiles)
        }
      } else {
        setError(result?.response?.message ?? 'Analysis failed. Please try again.')
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'An unexpected error occurred.')
    } finally {
      setLoading(false)
      setActiveAgentId(null)
    }
  }, [accountId, campaigns, selectedWindows])

  // Reset to dashboard
  const goBack = useCallback(() => {
    setView('dashboard')
    setError(null)
  }, [])

  // Campaign data helpers
  const campaignRows = Array.isArray(displayData?.campaign_data) ? displayData.campaign_data : []
  const recommendations = Array.isArray(displayData?.reallocation_recommendations) ? displayData.reallocation_recommendations : []
  const summary = displayData?.performance_summary

  return (
    <ErrorBoundary>
      <div style={THEME_VARS} className="min-h-screen bg-background text-foreground flex flex-col">
        <TooltipProvider>
          {/* Header */}
          <header className="h-12 border-b border-border bg-card flex items-center px-4 gap-3 flex-shrink-0">
            <BarChart3 className="h-5 w-5 text-primary" />
            <div className="flex-1 min-w-0">
              <h1 className="text-sm font-semibold tracking-tight text-foreground leading-none">AdBudget Optimizer</h1>
              <p className="text-[10px] text-muted-foreground leading-none mt-0.5">Google Ads budget reallocation engine</p>
            </div>
            <div className="flex items-center gap-2">
              <Label htmlFor="sample-toggle" className="text-[11px] text-muted-foreground cursor-pointer select-none">Sample Data</Label>
              <Switch id="sample-toggle" checked={showSample} onCheckedChange={setShowSample} />
            </div>
          </header>

          <div className="flex flex-1 overflow-hidden">
            {/* Sidebar */}
            <aside className="w-52 border-r border-border bg-card flex-shrink-0 hidden md:flex flex-col">
              <div className="p-4 space-y-1">
                <button className={cn('flex items-center gap-2 w-full px-3 py-2 text-sm font-medium rounded-sm transition-colors', 'bg-primary text-primary-foreground')}>
                  <Home className="h-4 w-4" />
                  Dashboard
                </button>
                <button className="flex items-center gap-2 w-full px-3 py-2 text-sm font-medium rounded-sm text-muted-foreground hover:bg-secondary transition-colors">
                  <FileText className="h-4 w-4" />
                  Reports History
                </button>
              </div>
              <div className="mt-auto p-4 border-t border-border">
                <div className="space-y-2">
                  <p className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider">Agents</p>
                  <AgentStatusItem name="Campaign Optimizer" role="Manager (Entry)" isActive={activeAgentId === MANAGER_AGENT_ID} />
                  <AgentStatusItem name="Google Ads Data" role="Data sub-agent" isActive={activeAgentId === GOOGLE_ADS_AGENT_ID} />
                  <AgentStatusItem name="Budget Strategy" role="Strategy sub-agent" isActive={activeAgentId === BUDGET_STRATEGY_AGENT_ID} />
                </div>
              </div>
            </aside>

            {/* Main content */}
            <main className="flex-1 overflow-y-auto">
              {view === 'dashboard' && !loading && (
                <DashboardView
                  accountId={accountId}
                  setAccountId={setAccountId}
                  campaignInput={campaignInput}
                  setCampaignInput={setCampaignInput}
                  campaigns={campaigns}
                  addCampaign={addCampaign}
                  removeCampaign={removeCampaign}
                  selectedWindows={selectedWindows}
                  setSelectedWindows={setSelectedWindows}
                  onAnalyze={handleAnalyze}
                  error={error}
                  showSample={showSample}
                  displayData={displayData}
                />
              )}

              {loading && <LoadingSkeleton />}

              {view === 'results' && !loading && (
                <ResultsView
                  displayData={displayData}
                  summary={summary}
                  campaignRows={campaignRows}
                  recommendations={recommendations}
                  displayPdf={displayPdf}
                  error={error}
                  goBack={goBack}
                  onRetry={handleAnalyze}
                  selectedWindows={selectedWindows}
                />
              )}
            </main>
          </div>
        </TooltipProvider>
      </div>
    </ErrorBoundary>
  )
}
