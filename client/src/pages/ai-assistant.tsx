// Ultra Pro: AI Assistant dashboard page (/dashboard/ai).
import { useState, type ReactNode } from "react";
import { Link } from "wouter";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Bot,
  Sun,
  UtensilsCrossed,
  PenLine,
  MessageCircleQuestion,
  Loader2,
  Copy,
  Crown,
  CheckCircle2,
  ArrowRight,
  Info,
} from "lucide-react";
import { DashboardLayout } from "@/components/layout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Progress } from "@/components/ui/progress";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { useSubscription } from "@/hooks/use-subscription";
import { AiText } from "@/components/ai/ai-text";
import { ULTRA_PRO_FEATURES, ULTRA_PRO_MONTHLY_PRICE } from "@/components/ultra-pro-plan-card";
import {
  AiAssistantError,
  askAssistant,
  getAiUsage,
  getDailyBrief,
  getMenuInsights,
  writeDescription,
  type AiResponse,
  type AiUsageStatus,
  type DescriptionLanguage,
} from "@/lib/ai-assistant";

const USAGE_KEY = ["ai-usage"];

const EXAMPLE_QUESTIONS = [
  "Which day of the week is my busiest?",
  "What are my top 5 items this month?",
  "Are more people scanning the menu than ordering?",
  "How did this week compare with last week?",
];

function monthLabel(month: string) {
  const [y, m] = month.split("-").map(Number);
  if (!y || !m) return month;
  return new Date(y, m - 1, 1).toLocaleDateString("en-IN", { month: "long", year: "numeric" });
}

// ---------------------------------------------------------------------------
// Shared hook: run an AI action, keep the usage meter in sync, toast errors
// ---------------------------------------------------------------------------
function useAiAction<TVars>(fn: (vars: TVars) => Promise<AiResponse>) {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  return useMutation({
    mutationFn: fn,
    onSuccess: (res) => {
      queryClient.setQueryData<AiUsageStatus>(USAGE_KEY, (old) => ({
        plan_active: true,
        ...(old ?? {}),
        ...res.usage,
      }));
    },
    onError: (err: unknown) => {
      if (err instanceof AiAssistantError && err.usage) {
        queryClient.setQueryData<AiUsageStatus>(USAGE_KEY, (old) => ({
          plan_active: true,
          ...(old ?? {}),
          ...err.usage!,
        }));
      }
      if (err instanceof AiAssistantError && err.code === "upgrade_required") {
        queryClient.invalidateQueries({ queryKey: ["restaurants"] });
      }
      toast({
        title: "AI Assistant",
        description: err instanceof Error ? err.message : "Something went wrong. Please try again.",
        variant: "destructive",
      });
    },
  });
}

function ResultBox({ result, loading, copyable }: { result?: AiResponse; loading: boolean; copyable?: boolean }) {
  const { toast } = useToast();
  if (loading) {
    return (
      <div className="flex items-center gap-2 text-sm text-muted-foreground py-6 justify-center">
        <Loader2 className="h-4 w-4 animate-spin" />
        Thinking… this can take up to 20 seconds
      </div>
    );
  }
  if (!result) return null;
  return (
    <div className="relative rounded-xl border bg-secondary/30 p-4">
      {copyable && (
        <Button
          variant="ghost"
          size="sm"
          className="absolute top-2 right-2 h-8"
          onClick={() => {
            navigator.clipboard?.writeText(result.text).then(
              () => toast({ title: "Copied", description: "Paste it into your menu item description." }),
              () => toast({ title: "Copy failed", variant: "destructive" }),
            );
          }}
        >
          <Copy className="h-3.5 w-3.5 mr-1" />
          Copy
        </Button>
      )}
      <AiText text={result.text} />
    </div>
  );
}

function SectionCard({
  icon,
  title,
  description,
  children,
}: {
  icon: ReactNode;
  title: string;
  description: string;
  children: ReactNode;
}) {
  return (
    <Card className="flex flex-col">
      <CardHeader className="pb-3">
        <CardTitle className="text-base md:text-lg flex items-center gap-2">
          <span className="h-8 w-8 rounded-lg bg-amber-100 text-amber-700 flex items-center justify-center">{icon}</span>
          {title}
        </CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4 flex-1">{children}</CardContent>
    </Card>
  );
}

// ---------------------------------------------------------------------------
// Sections
// ---------------------------------------------------------------------------
function DailyBriefSection({ disabled }: { disabled: boolean }) {
  const m = useAiAction<void>(() => getDailyBrief());
  return (
    <SectionCard
      icon={<Sun className="h-4 w-4" />}
      title="Daily brief"
      description="Yesterday and today in one minute: orders, money, best sellers, and 3 things to do today."
    >
      <Button onClick={() => m.mutate()} disabled={disabled || m.isPending} className="w-full sm:w-auto">
        {m.isPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Sun className="mr-2 h-4 w-4" />}
        {m.data ? "Refresh brief" : "Get today's brief"}
      </Button>
      <ResultBox result={m.data} loading={m.isPending} />
    </SectionCard>
  );
}

function MenuInsightsSection({ disabled }: { disabled: boolean }) {
  const m = useAiAction<void>(() => getMenuInsights());
  return (
    <SectionCard
      icon={<UtensilsCrossed className="h-4 w-4" />}
      title="Menu insights"
      description="Which items to promote, check the price of, or remove – based on your last 30 days of orders."
    >
      <Button onClick={() => m.mutate()} disabled={disabled || m.isPending} className="w-full sm:w-auto">
        {m.isPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <UtensilsCrossed className="mr-2 h-4 w-4" />}
        {m.data ? "Check again" : "Analyse my menu"}
      </Button>
      <ResultBox result={m.data} loading={m.isPending} />
    </SectionCard>
  );
}

function DescriptionSection({ disabled }: { disabled: boolean }) {
  const [itemName, setItemName] = useState("");
  const [notes, setNotes] = useState("");
  const [language, setLanguage] = useState<DescriptionLanguage>("en");
  const m = useAiAction<{ itemName: string; notes: string; language: DescriptionLanguage }>(writeDescription);
  const languages: { value: DescriptionLanguage; label: string }[] = [
    { value: "en", label: "English" },
    { value: "hi", label: "+ Hindi" },
    { value: "bn", label: "+ Bengali" },
  ];
  return (
    <SectionCard
      icon={<PenLine className="h-4 w-4" />}
      title="Description writer"
      description="Write a short, tasty description for a menu item."
    >
      <form
        className="space-y-3"
        onSubmit={(e) => {
          e.preventDefault();
          if (itemName.trim()) m.mutate({ itemName: itemName.trim(), notes: notes.trim(), language });
        }}
      >
        <div className="space-y-1.5">
          <Label htmlFor="ai-item-name">Item name</Label>
          <Input
            id="ai-item-name"
            placeholder="e.g. Kolkata Chicken Roll"
            value={itemName}
            maxLength={80}
            onChange={(e) => setItemName(e.target.value)}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="ai-item-notes">Notes (optional)</Label>
          <Textarea
            id="ai-item-notes"
            placeholder="e.g. egg paratha, spicy, served with onion and green chutney"
            value={notes}
            maxLength={300}
            rows={2}
            onChange={(e) => setNotes(e.target.value)}
          />
        </div>
        <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Language">
          {languages.map((l) => (
            <button
              key={l.value}
              type="button"
              role="radio"
              aria-checked={language === l.value}
              onClick={() => setLanguage(l.value)}
              className={`px-3 py-1.5 rounded-full text-sm border transition-colors ${
                language === l.value
                  ? "bg-amber-600 text-white border-amber-600"
                  : "bg-background hover:bg-secondary border-border"
              }`}
            >
              {l.label}
            </button>
          ))}
        </div>
        <Button type="submit" disabled={disabled || m.isPending || !itemName.trim()} className="w-full sm:w-auto">
          {m.isPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <PenLine className="mr-2 h-4 w-4" />}
          Write description
        </Button>
      </form>
      <ResultBox result={m.data} loading={m.isPending} copyable />
    </SectionCard>
  );
}

function AskSection({ disabled }: { disabled: boolean }) {
  const [question, setQuestion] = useState("");
  const [asked, setAsked] = useState("");
  const m = useAiAction<string>(askAssistant);
  const submit = (q: string) => {
    const trimmed = q.trim();
    if (trimmed.length < 3) return;
    setAsked(trimmed);
    m.mutate(trimmed);
  };
  return (
    <SectionCard
      icon={<MessageCircleQuestion className="h-4 w-4" />}
      title="Ask about your business"
      description="Ask a question in plain words. Answers come only from your own orders, menu and scans."
    >
      <form
        className="space-y-3"
        onSubmit={(e) => {
          e.preventDefault();
          submit(question);
        }}
      >
        <Textarea
          placeholder="e.g. Which items sell best in the evening?"
          value={question}
          maxLength={500}
          rows={3}
          onChange={(e) => setQuestion(e.target.value)}
        />
        <div className="flex flex-wrap gap-2">
          {EXAMPLE_QUESTIONS.map((q) => (
            <button
              key={q}
              type="button"
              onClick={() => {
                setQuestion(q);
                if (!disabled) submit(q);
              }}
              disabled={disabled || m.isPending}
              className="px-3 py-1.5 rounded-full text-xs border bg-background hover:bg-secondary disabled:opacity-50"
            >
              {q}
            </button>
          ))}
        </div>
        <Button type="submit" disabled={disabled || m.isPending || question.trim().length < 3} className="w-full sm:w-auto">
          {m.isPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Bot className="mr-2 h-4 w-4" />}
          Ask
        </Button>
      </form>
      {asked && (m.isPending || m.data) && <p className="text-xs text-muted-foreground">You asked: “{asked}”</p>}
      <ResultBox result={m.data} loading={m.isPending} />
    </SectionCard>
  );
}

function UsageMeter({ usage, loading }: { usage?: AiUsageStatus; loading: boolean }) {
  if (loading || !usage) {
    return <div className="h-16 rounded-xl bg-secondary/50 animate-pulse" />;
  }
  const pct = usage.cap > 0 ? Math.min(100, Math.round((usage.used / usage.cap) * 100)) : 0;
  const left = Math.max(0, usage.cap - usage.used);
  return (
    <Card>
      <CardContent className="py-4 space-y-2">
        <div className="flex items-center justify-between text-sm">
          <span className="font-medium">AI requests in {monthLabel(usage.month)}</span>
          <span className={left === 0 ? "text-destructive font-medium" : "text-muted-foreground"}>
            {usage.used} of {usage.cap} used · {left} left
          </span>
        </div>
        <Progress value={pct} className="h-2 bg-amber-100 [&>div]:bg-amber-600" />
        <p className="text-xs text-muted-foreground">Each brief, analysis, description or answer uses 1 request. Resets on the 1st of every month.</p>
      </CardContent>
    </Card>
  );
}

function UpgradePrompt({ planType }: { planType?: string | null }) {
  return (
    <Card className="max-w-2xl border-amber-300 overflow-hidden">
      <div className="bg-gradient-to-r from-amber-500/15 to-orange-500/5 px-6 py-5 border-b border-amber-200 flex items-center gap-3">
        <div className="h-11 w-11 rounded-xl bg-amber-600 text-white flex items-center justify-center">
          <Crown className="h-5 w-5" />
        </div>
        <div>
          <h2 className="text-lg font-semibold">AI Assistant is part of Ultra Pro</h2>
          <p className="text-sm text-muted-foreground">
            {planType === "pro"
              ? "Your Ultra Pro plan has expired. Renew to keep using the AI Assistant."
              : `Upgrade for ₹${ULTRA_PRO_MONTHLY_PRICE.toLocaleString("en-IN")}/month (or ₹99,999/year) to get an AI helper for daily decisions.`}
          </p>
        </div>
      </div>
      <CardContent className="pt-6 space-y-5">
        <ul className="space-y-2">
          {ULTRA_PRO_FEATURES.map((f) => (
            <li key={f} className="flex items-start gap-2 text-sm">
              <CheckCircle2 className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
              <span>{f}</span>
            </li>
          ))}
        </ul>
        <Link href="/dashboard/subscription">
          <Button className="w-full h-12 bg-gradient-to-r from-amber-600 to-orange-500 hover:from-amber-700 hover:to-orange-600 text-white">
            See Ultra Pro plan
            <ArrowRight className="ml-2 h-4 w-4" />
          </Button>
        </Link>
      </CardContent>
    </Card>
  );
}

// ---------------------------------------------------------------------------
// Page
// ---------------------------------------------------------------------------
export default function AiAssistantPage() {
  const { isUltraPro, isLoading, restaurant } = useSubscription();

  const usageQuery = useQuery({
    queryKey: USAGE_KEY,
    queryFn: getAiUsage,
    enabled: isUltraPro,
    staleTime: 60_000,
    retry: 1,
  });

  const limitReached = !!usageQuery.data && usageQuery.data.used >= usageQuery.data.cap;

  return (
    <DashboardLayout title="AI Assistant" description="Simple answers from your own sales data">
      {isLoading ? (
        <div className="flex items-center justify-center py-20">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      ) : !isUltraPro ? (
        <UpgradePrompt planType={restaurant?.plan_type} />
      ) : (
        <div className="space-y-4 md:space-y-6">
          <UsageMeter usage={usageQuery.data} loading={usageQuery.isLoading} />
          {limitReached && (
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">
              You've used all your AI requests for this month. They reset on the 1st.
            </div>
          )}
          <div className="grid gap-4 md:gap-6 lg:grid-cols-2">
            <DailyBriefSection disabled={limitReached} />
            <MenuInsightsSection disabled={limitReached} />
            <AskSection disabled={limitReached} />
            <DescriptionSection disabled={limitReached} />
          </div>
          <p className="flex items-start gap-2 text-xs text-muted-foreground">
            <Info className="h-3.5 w-3.5 shrink-0 mt-0.5" />
            The assistant only sees orders placed through your QR menu, your menu items and menu scans – not cash sales
            taken at the counter outside the app. AI can make mistakes, so double-check before big decisions.
          </p>
        </div>
      )}
    </DashboardLayout>
  );
}
