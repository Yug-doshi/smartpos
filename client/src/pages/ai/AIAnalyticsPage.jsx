import { useEffect, useState } from 'react';
import { FiCpu, FiRefreshCw, FiSend } from 'react-icons/fi';
import toast from 'react-hot-toast';

import PageHeader from '../../components/common/PageHeader';
import aiService from '../../services/aiService';
import { AI_STARTER_QUESTIONS } from '../../lib/constants';

const renderAnalysis = (content) => {
  if (!content) {
    return <p className="text-sm text-surface-500 dark:text-surface-400">No analysis yet.</p>;
  }

  return (
    <div className="whitespace-pre-wrap text-sm leading-7 text-surface-700 dark:text-surface-300">
      {content}
    </div>
  );
};

export default function AIAnalyticsPage() {
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [question, setQuestion] = useState(AI_STARTER_QUESTIONS[0]);
  const [customAnalysis, setCustomAnalysis] = useState('');
  const [salesAnalysis, setSalesAnalysis] = useState('');
  const [restockAnalysis, setRestockAnalysis] = useState('');
  const [forecastAnalysis, setForecastAnalysis] = useState('');

  const loadInsights = async () => {
    try {
      setLoading(true);
      const [sales, restock, forecast] = await Promise.all([
        aiService.analyzeSales(),
        aiService.getRestockRecommendations(),
        aiService.predictSales(),
      ]);

      setSalesAnalysis(sales.data?.data?.analysis || '');
      setRestockAnalysis(restock.data?.data?.analysis || '');
      setForecastAnalysis(forecast.data?.data?.analysis || '');
    } catch (error) {
      toast.error(error.response?.data?.message || 'Unable to load AI analytics.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadInsights();
  }, []);

  const handleAnalyze = async () => {
    if (!question.trim()) {
      toast.error('Ask a business question first.');
      return;
    }

    try {
      setSubmitting(true);
      const response = await aiService.analyzeQuery(question);
      setCustomAnalysis(response.data?.data?.analysis || '');
      toast.success('AI analysis ready.');
    } catch (error) {
      toast.error(error.response?.data?.message || 'Unable to run AI analysis.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="AI Analytics"
        subtitle="Use Gemini-powered retail insights to understand sales shifts, restocking needs, and short-term demand."
      >
        <button className="btn-primary" onClick={loadInsights} type="button">
          <FiRefreshCw className="h-4 w-4" />
          Refresh insights
        </button>
      </PageHeader>

      <section className="card p-6">
        <div className="grid gap-4 lg:grid-cols-[1.3fr_0.7fr]">
          <div>
            <label className="mb-2 block text-sm font-medium text-surface-700 dark:text-surface-300">
              Ask the AI analyst
            </label>
            <textarea
              className="input min-h-[140px]"
              value={question}
              onChange={(event) => setQuestion(event.target.value)}
            />
            <div className="mt-4 flex flex-wrap gap-2">
              {AI_STARTER_QUESTIONS.map((prompt) => (
                <button
                  key={prompt}
                  className="rounded-full border border-surface-200 px-3 py-1.5 text-xs font-medium text-surface-600 transition hover:border-primary-300 hover:text-primary-600 dark:border-surface-700 dark:text-surface-300 dark:hover:border-primary-500 dark:hover:text-primary-300"
                  onClick={() => setQuestion(prompt)}
                  type="button"
                >
                  {prompt}
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-3xl bg-surface-50 p-5 dark:bg-surface-800/60">
            <div className="flex items-center gap-3">
              <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary-50 text-primary-600 dark:bg-primary-900/20 dark:text-primary-300">
                <FiCpu className="h-5 w-5" />
              </span>
              <div>
                <p className="text-sm text-surface-500 dark:text-surface-400">What it can do</p>
                <p className="font-medium text-surface-900 dark:text-white">
                  Trends, restock logic, and demand forecasting
                </p>
              </div>
            </div>
            <button className="btn-primary mt-5 w-full" disabled={submitting} onClick={handleAnalyze} type="button">
              <FiSend className="h-4 w-4" />
              {submitting ? 'Analyzing...' : 'Run analysis'}
            </button>
          </div>
        </div>

        <div className="mt-6 rounded-3xl border border-surface-200 p-5 dark:border-surface-700">
          <h2 className="text-lg font-semibold text-surface-900 dark:text-white">Custom answer</h2>
          <div className="mt-4">{renderAnalysis(customAnalysis)}</div>
        </div>
      </section>

      <section className="grid gap-5 xl:grid-cols-3">
        <article className="card p-6">
          <h2 className="text-lg font-semibold text-surface-900 dark:text-white">
            Sales performance analysis
          </h2>
          <p className="mt-2 text-sm text-surface-500 dark:text-surface-400">
            Understand recent movement and likely reasons behind it.
          </p>
          <div className="mt-4">
            {loading ? (
              <p className="text-sm text-surface-500 dark:text-surface-400">Loading AI response...</p>
            ) : (
              renderAnalysis(salesAnalysis)
            )}
          </div>
        </article>

        <article className="card p-6">
          <h2 className="text-lg font-semibold text-surface-900 dark:text-white">
            Restock recommendations
          </h2>
          <p className="mt-2 text-sm text-surface-500 dark:text-surface-400">
            Prioritized suggestions using stock position and sales velocity.
          </p>
          <div className="mt-4">
            {loading ? (
              <p className="text-sm text-surface-500 dark:text-surface-400">Loading AI response...</p>
            ) : (
              renderAnalysis(restockAnalysis)
            )}
          </div>
        </article>

        <article className="card p-6">
          <h2 className="text-lg font-semibold text-surface-900 dark:text-white">
            Next-week forecast
          </h2>
          <p className="mt-2 text-sm text-surface-500 dark:text-surface-400">
            A demand view to help staffing and replenishment planning.
          </p>
          <div className="mt-4">
            {loading ? (
              <p className="text-sm text-surface-500 dark:text-surface-400">Loading AI response...</p>
            ) : (
              renderAnalysis(forecastAnalysis)
            )}
          </div>
        </article>
      </section>
    </div>
  );
}
