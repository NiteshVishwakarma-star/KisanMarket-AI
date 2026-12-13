'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { MessageSquarePlus, Star, CheckCircle2, WifiOff, Loader2 } from 'lucide-react';
import { useLanguage } from '@/contexts/LanguageContext';
import { saveData, getData } from '@/lib/indexedDB';

interface FeedbackSummary {
  totalResponses: number;
  avgSatisfaction: number | null;
  avgUsefulness: number | null;
  avgLanguageClarity: number | null;
}

interface FarmerFeedbackWidgetProps {
  feature: 'general' | 'crop-analysis' | 'market-prices' | 'weather' | 'voice-assistant' | 'schemes';
}

const OFFLINE_QUEUE_KEY = 'kisanai_offline_feedback_queue';

export default function FarmerFeedbackWidget({ feature }: FarmerFeedbackWidgetProps) {
  const { language } = useLanguage();
  const [satisfaction, setSatisfaction] = useState(5);
  const [adviceUsefulness, setAdviceUsefulness] = useState(5);
  const [languageClarity, setLanguageClarity] = useState(5);
  const [comments, setComments] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submittedMsg, setSubmittedMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [summary, setSummary] = useState<FeedbackSummary | null>(null);
  const [pendingOfflineCount, setPendingOfflineCount] = useState(0);

  const loadStats = useCallback(async () => {
    try {
      const queued = await getData(OFFLINE_QUEUE_KEY).catch(() => null);
      if (Array.isArray(queued)) {
        setPendingOfflineCount(queued.length);
      }
      const res = await fetch('/api/feedback');
      if (res.ok) {
        const json = await res.json();
        if (json?.summary) setSummary(json.summary);
      }
    } catch {
      // ignore offline stat load error
    }
  }, []);

  useEffect(() => {
    const id = setTimeout(() => {
      void loadStats();
    }, 0);
    return () => clearTimeout(id);
  }, [loadStats]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setSubmittedMsg(null);
    setErrorMsg(null);

    const payload = {
      feature,
      satisfaction,
      adviceUsefulness,
      languageClarity,
      language,
      comments: comments.trim(),
    };

    try {
      const res = await fetch('/api/feedback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const json = await res.json().catch(() => ({}));

      if (res.ok) {
        setSubmittedMsg('Thank you! Your feedback was recorded.');
        setComments('');
        await loadStats();
      } else if (json?.offlineSavedRecommended || res.status === 503) {
        const existing = (await getData(OFFLINE_QUEUE_KEY).catch(() => null)) || [];
        const updated = [...(Array.isArray(existing) ? existing : []), { ...payload, queuedAt: Date.now() }];
        await saveData(OFFLINE_QUEUE_KEY, updated, 7 * 24 * 60 * 60 * 1000);
        setPendingOfflineCount(updated.length);
        setSubmittedMsg('Feedback saved offline on this device (server storage currently unconfigured).');
        setComments('');
      } else {
        setErrorMsg(json?.error || 'Could not submit feedback. Please check ratings (1-5).');
      }
    } catch {
      try {
        const existing = (await getData(OFFLINE_QUEUE_KEY).catch(() => null)) || [];
        const updated = [...(Array.isArray(existing) ? existing : []), { ...payload, queuedAt: Date.now() }];
        await saveData(OFFLINE_QUEUE_KEY, updated, 7 * 24 * 60 * 60 * 1000);
        setPendingOfflineCount(updated.length);
        setSubmittedMsg('You appear offline — feedback saved locally in your browser.');
        setComments('');
      } catch {
        setErrorMsg('Unable to submit or save feedback locally.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const renderRatingRow = (
    label: string,
    value: number,
    onChange: (n: number) => void
  ) => (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
      <span className="text-sm font-medium text-foreground">{label}</span>
      <div className="flex items-center gap-1" role="group" aria-label={label}>
        {[1, 2, 3, 4, 5].map((score) => (
          <button
            key={score}
            type="button"
            onClick={() => onChange(score)}
            aria-label={`${label} ${score} out of 5`}
            className={`p-1.5 rounded-lg border transition-colors ${
              score <= value
                ? 'bg-amber-100 border-amber-400 text-amber-600 dark:bg-amber-900/40 dark:border-amber-600 dark:text-amber-300'
                : 'bg-background border-border text-muted-foreground hover:bg-muted'
            }`}
          >
            <Star className={`h-4 w-4 ${score <= value ? 'fill-current' : ''}`} />
          </button>
        ))}
      </div>
    </div>
  );

  return (
    <section className="rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-sm space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <MessageSquarePlus className="h-5 w-5 text-emerald-600" />
          <h3 className="text-base sm:text-lg font-bold text-foreground">
            {language === 'hi'
              ? 'किसान प्रतिक्रिया (Feedback)'
              : language === 'mr'
              ? 'शेतकरी अभिप्राय (Feedback)'
              : 'Farmer Feedback'}
          </h3>
        </div>
        {summary && summary.totalResponses > 0 && (
          <div className="text-xs text-muted-foreground">
            {summary.totalResponses} real farmer reviews • Avg {summary.avgSatisfaction}/5
          </div>
        )}
      </div>

      {pendingOfflineCount > 0 && (
        <div className="flex items-center gap-2 text-xs text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 rounded-lg px-3 py-2">
          <WifiOff className="h-3.5 w-3.5" />
          <span>{pendingOfflineCount} feedback item(s) saved locally on this device.</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-3">
        {renderRatingRow(
          language === 'hi' ? 'कुल संतुष्टि' : language === 'mr' ? 'एकूण समाधान' : 'Overall Satisfaction',
          satisfaction,
          setSatisfaction
        )}
        {renderRatingRow(
          language === 'hi' ? 'सलाह की उपयोगिता' : language === 'mr' ? 'सल्ल्याची उपयुक्तता' : 'Advice Usefulness',
          adviceUsefulness,
          setAdviceUsefulness
        )}
        {renderRatingRow(
          language === 'hi' ? 'भाषा की स्पष्टता' : language === 'mr' ? 'भाषेची स्पष्टता' : 'Language Clarity',
          languageClarity,
          setLanguageClarity
        )}

        <div>
          <label className="block text-xs font-medium text-muted-foreground mb-1">
            {language === 'hi'
              ? 'सुझाव या टिप्पणी (वैकल्पिक)'
              : language === 'mr'
              ? 'अभिप्राय किंवा सूचना (ऐच्छिक)'
              : 'Optional comments'}
          </label>
          <textarea
            value={comments}
            onChange={(e) => setComments(e.target.value)}
            maxLength={600}
            rows={2}
            placeholder={
              language === 'hi'
                ? 'यहाँ लिखें कि हम इसे और बेहतर कैसे बना सकते हैं...'
                : language === 'mr'
                ? 'ही सेवा अधिक उपयुक्त कशी करता येईल ते लिहा...'
                : 'Share how we can make this advice clearer or more useful...'
            }
            className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-emerald-500"
          />
        </div>

        {submittedMsg && (
          <div className="flex items-center gap-2 text-sm text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 rounded-xl px-3 py-2">
            <CheckCircle2 className="h-4 w-4 flex-shrink-0" />
            <span>{submittedMsg}</span>
          </div>
        )}

        {errorMsg && (
          <div className="text-sm text-red-700 dark:text-red-300 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 rounded-xl px-3 py-2">
            {errorMsg}
          </div>
        )}

        <button
          type="submit"
          disabled={submitting}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white text-sm font-semibold transition-colors"
        >
          {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
          {language === 'hi' ? 'प्रतिक्रिया भेजें' : language === 'mr' ? 'अभिप्राय नोंदवा' : 'Submit Feedback'}
        </button>
      </form>
    </section>
  );
}
