import React, { useMemo, useState } from 'react';
import {
  BookOpen, Clock, Search, ArrowUpRight, HeartPulse, Activity, Dumbbell,
  Sparkles, X, ExternalLink,
} from 'lucide-react';
import PatientShell from '@/components/layout/PatientShell';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';

type Article = {
  id: string;
  title: string;
  category: string;
  icon: any;
  tone: string;
  minutes: number;
  summary: string;
  intro: string[];
  points?: string[];
  askTitle?: string;
  ask?: string[];
  tipsTitle?: string;
  tips?: string[];
  note?: string;
  links: Array<{ label: string; url: string }>;
};

const ARTICLES: Article[] = [
  {
    id: 'cancer',
    title: 'AI in cancer care: what patients should know',
    category: 'Cancer care',
    icon: Sparkles,
    tone: 'from-amber-400 to-orange-500',
    minutes: 5,
    summary: 'How AI helps doctors detect, diagnose and plan treatment for cancer.',
    intro: [
      'Artificial intelligence (AI) now helps doctors read medical images more precisely, plan radiation doses and suggest personal treatment options.',
      'Some AI tools also study genomic data to find which drugs a tumor may respond to best.',
    ],
    points: [
      'Faster and more accurate diagnosis',
      'More tailored treatment plans',
      'Fewer side effects by avoiding treatments that may not work',
    ],
    askTitle: 'What to ask your oncologist',
    ask: [
      'Does the team use AI or machine learning to plan my treatment?',
      'Are there genomic or molecular tests for my tumor?',
    ],
    note: 'AI supports doctors. It does not replace them. Always talk about new technology with your care team.',
    links: [
      { label: 'Cancer Research Institute blog', url: 'https://www.cancerresearch.org/blog' },
      { label: 'Cancerwise by MD Anderson', url: 'https://www.mdanderson.org/cancerwise.html' },
      { label: 'Cancer Currents (NCI)', url: 'https://www.cancer.gov/news-events/cancer-currents-blog' },
      { label: 'Mayo Clinic Cancer Blog', url: 'https://cancerblog.mayoclinic.org/' },
    ],
  },
  {
    id: 'women',
    title: 'Diabetes in women: unique challenges and tips',
    category: 'Women’s health',
    icon: HeartPulse,
    tone: 'from-pink-400 to-rose-500',
    minutes: 4,
    summary: 'How hormones, pregnancy and menopause change blood sugar control.',
    intro: [
      'Diabetes does not affect all people in the same way. Hormone changes, menopause, pregnancy and PCOS can all change blood sugar control in women.',
    ],
    points: [
      'Insulin sensitivity can change during the menstrual cycle.',
      'After menopause, lower estrogen and changes in body fat can increase insulin resistance.',
      'Women with diabetes have a higher risk of heart and kidney disease than men with diabetes.',
    ],
    tipsTitle: 'Tips to manage diabetes as a woman',
    tips: [
      'Check your blood sugar more often during hormone changes.',
      'Work with an endocrinologist and a gynecologist together.',
      'Keep a balanced diet, move often, manage stress and sleep well.',
    ],
    links: [
      { label: 'Sex matters: diabetes in women', url: 'https://diabetesonthenet.com/journal-diabetes-primary-care/sex-matters-unravelling-the-unique-impact-of-diabetes-on-women' },
      { label: 'Herkare: Diabetes in Women', url: 'https://www.herkare.com/blog/diabetes-in-women/' },
      { label: 'American Diabetes Association — Women’s Health', url: 'https://diabetes.org/diabetes/diabetes-in-women' },
    ],
  },
  {
    id: 'diabetes',
    title: 'Five daily habits that help control diabetes',
    category: 'Diabetes care',
    icon: Activity,
    tone: 'from-violet-500 to-purple-600',
    minutes: 3,
    summary: 'Small, steady changes in food, movement, sleep and stress.',
    intro: [
      'Good daily habits can lower blood sugar and keep it steady. You do not need big changes. Start small and stay consistent.',
    ],
    points: [
      'Eat balanced meals. Meal timing matters.',
      'Move often, especially after meals.',
      'Watch portion sizes and choose better carbohydrates.',
      'Manage stress and get enough sleep.',
      'Stay consistent and track your trends.',
    ],
    links: [
      { label: 'Harvard Health: healthy lifestyle and diabetes', url: 'https://www.health.harvard.edu/blog/healthy-lifestyle-can-prevent-diabetes-and-even-reverse-it-2020031819196' },
      { label: 'Harvard Health Blog', url: 'https://www.health.harvard.edu/blog' },
      { label: 'CentraCare: diabetes prevention', url: 'https://www.centracare.com/blog/2022/june/better-health-through-diabetes-prevention/' },
    ],
  },
  {
    id: 'rehab',
    title: 'Why rehabilitation matters after illness or injury',
    category: 'Rehabilitation',
    icon: Dumbbell,
    tone: 'from-emerald-400 to-teal-600',
    minutes: 4,
    summary: 'How rehab restores strength, movement and daily skills.',
    intro: [
      'Rehabilitation helps you return to daily life after a serious illness or injury. It works on the body and on the skills you use each day.',
    ],
    points: [
      'Builds muscle and joint function',
      'Improves mobility, balance and coordination',
      'Re-teaches daily skills like dressing, eating and walking',
      'Speech therapy helps with talking and swallowing after a stroke or injury',
    ],
    tipsTitle: 'Tips for patients and families',
    tips: [
      'Set realistic, measurable goals, for example: walk 100 m in 4 weeks.',
      'Stay consistent. Progress takes time.',
      'Use home exercises and aids as your therapist guides.',
      'Track improvements, such as distance walked or tasks done.',
    ],
    links: [
      { label: 'Mayo Clinic: rehabilitation', url: 'https://www.mayoclinic.org/departments-centers/physical-medicine-rehabilitation/overview' },
      { label: 'Cleveland Clinic: rehabilitation', url: 'https://my.clevelandclinic.org/departments/rehabilitation' },
    ],
  },
];

const CATEGORIES = ['All', ...Array.from(new Set(ARTICLES.map((a) => a.category)))];

const ResourcesCenter: React.FC = () => {
  const [category, setCategory] = useState('All');
  const [search, setSearch] = useState('');
  const [openArticle, setOpenArticle] = useState<Article | null>(null);

  const list = useMemo(() => {
    const q = search.trim().toLowerCase();
    return ARTICLES
      .filter((a) => category === 'All' || a.category === category)
      .filter((a) => !q || a.title.toLowerCase().includes(q) || a.summary.toLowerCase().includes(q) || a.category.toLowerCase().includes(q));
  }, [category, search]);

  return (
    <PatientShell
      title="Patient education"
      subtitle="Clear, trusted health guides written for you."
      backTo="/patient/dashboard"
      backLabel="Back to dashboard"
    >
      {/* Search + categories */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {CATEGORIES.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setCategory(c)}
              className={`px-4 h-10 rounded-full text-sm font-medium border transition-colors ${category === c ? 'bg-indigo-600 text-white border-indigo-600 shadow-lg shadow-indigo-500/20' : 'bg-white dark:bg-zinc-900/70 border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-300 hover:border-indigo-400'}`}
            >
              {c}
            </button>
          ))}
        </div>
        <div className="relative w-full lg:w-72">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search articles..."
            className="pl-10 rounded-full border-slate-200 dark:border-white/10 bg-white dark:bg-zinc-900/70"
          />
        </div>
      </div>

      {/* Featured */}
      {category === 'All' && !search && (
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-indigo-600 to-violet-700 text-white p-6 sm:p-8 shadow-lg shadow-indigo-500/20">
          <div className="absolute -right-10 -top-10 w-48 h-48 rounded-full bg-white/10 blur-2xl" />
          <div className="relative max-w-2xl">
            <Badge className="bg-white/20 text-white border-none hover:bg-white/20 mb-3">Recommended for you</Badge>
            <h2 className="text-2xl sm:text-3xl font-bold leading-tight">Small daily habits can lower your blood sugar</h2>
            <p className="text-indigo-100 mt-2">Read five simple changes in food, movement, sleep and stress that really help.</p>
            <Button onClick={() => setOpenArticle(ARTICLES[2])} className="mt-5 rounded-full bg-white text-indigo-700 hover:bg-indigo-50 font-semibold">
              Read the guide <ArrowUpRight className="w-4 h-4 ml-2" />
            </Button>
          </div>
        </div>
      )}

      {/* Article grid */}
      {list.length === 0 ? (
        <div className="bg-white dark:bg-zinc-900/70 border border-dashed border-slate-300 dark:border-white/10 rounded-3xl py-16 text-center">
          <BookOpen className="w-10 h-10 text-slate-300 mx-auto mb-3" />
          <p className="text-slate-500">No articles found for your search.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {list.map((a) => (
            <button
              key={a.id}
              type="button"
              onClick={() => setOpenArticle(a)}
              className="group text-left bg-white dark:bg-zinc-900/70 border border-slate-200/70 dark:border-white/10 rounded-3xl overflow-hidden shadow-sm hover:shadow-md hover:border-indigo-400/50 transition-all"
            >
              <div className={`h-24 bg-gradient-to-br ${a.tone} p-5 flex items-start justify-between`}>
                <div className="w-11 h-11 rounded-2xl bg-white/20 backdrop-blur-sm flex items-center justify-center text-white">
                  <a.icon className="w-5 h-5" />
                </div>
                <span className="text-xs font-semibold text-white/90 bg-black/15 rounded-full px-3 py-1">{a.category}</span>
              </div>
              <div className="p-5">
                <h3 className="text-lg font-bold text-slate-900 dark:text-white leading-snug group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">{a.title}</h3>
                <p className="text-sm text-slate-500 dark:text-slate-400 mt-2">{a.summary}</p>
                <div className="flex items-center justify-between mt-4 pt-4 border-t border-slate-100 dark:border-white/5">
                  <span className="inline-flex items-center gap-1.5 text-xs text-slate-400"><Clock className="w-3.5 h-3.5" /> {a.minutes} min read</span>
                  <span className="inline-flex items-center gap-1 text-sm font-semibold text-indigo-600 dark:text-indigo-400">
                    Read article <ArrowUpRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                  </span>
                </div>
              </div>
            </button>
          ))}
        </div>
      )}

      {/* Article dialog */}
      <Dialog open={!!openArticle} onOpenChange={(o) => !o && setOpenArticle(null)}>
        <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto rounded-3xl p-0 gap-0">
          {openArticle && (
            <>
              <div className={`bg-gradient-to-br ${openArticle.tone} p-6 sm:p-7 text-white relative`}>
                <button
                  type="button"
                  onClick={() => setOpenArticle(null)}
                  className="absolute top-4 right-4 w-9 h-9 rounded-full bg-black/15 hover:bg-black/25 flex items-center justify-center transition-colors"
                  aria-label="Close article"
                >
                  <X className="w-4 h-4" />
                </button>
                <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-white/85 mb-3">
                  <openArticle.icon className="w-4 h-4" /> {openArticle.category}
                </div>
                <DialogHeader className="text-left space-y-2">
                  <DialogTitle className="text-2xl sm:text-3xl font-bold text-white leading-tight">{openArticle.title}</DialogTitle>
                  <DialogDescription className="text-white/85 text-sm inline-flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5" /> {openArticle.minutes} min read
                  </DialogDescription>
                </DialogHeader>
              </div>

              <div className="p-6 sm:p-7 space-y-5 text-slate-700 dark:text-slate-300">
                {openArticle.intro.map((p, i) => <p key={i} className="leading-relaxed">{p}</p>)}

                {openArticle.points && (
                  <ul className="space-y-2.5">
                    {openArticle.points.map((p, i) => (
                      <li key={i} className="flex items-start gap-3">
                        <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-indigo-500 shrink-0" />
                        <span className="leading-relaxed">{p}</span>
                      </li>
                    ))}
                  </ul>
                )}

                {openArticle.ask && (
                  <div className="rounded-2xl bg-indigo-50 dark:bg-indigo-500/10 border border-indigo-100 dark:border-indigo-500/20 p-5">
                    <h4 className="font-semibold text-slate-900 dark:text-white mb-2">{openArticle.askTitle}</h4>
                    <ul className="space-y-2">
                      {openArticle.ask.map((q, i) => (
                        <li key={i} className="flex items-start gap-2.5 text-sm"><span className="text-indigo-500 font-bold">?</span><span>{q}</span></li>
                      ))}
                    </ul>
                  </div>
                )}

                {openArticle.tips && (
                  <div>
                    <h4 className="font-semibold text-slate-900 dark:text-white mb-2">{openArticle.tipsTitle}</h4>
                    <ul className="space-y-2.5">
                      {openArticle.tips.map((t, i) => (
                        <li key={i} className="flex items-start gap-3">
                          <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0" />
                          <span className="leading-relaxed">{t}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {openArticle.note && (
                  <p className="text-sm italic text-slate-500 dark:text-slate-400 border-l-2 border-indigo-300 dark:border-indigo-500/40 pl-4">{openArticle.note}</p>
                )}

                <div className="pt-5 border-t border-slate-100 dark:border-white/10">
                  <h4 className="font-semibold text-slate-900 dark:text-white mb-3 text-sm">Trusted sources</h4>
                  <div className="flex flex-wrap gap-2">
                    {openArticle.links.map((l) => (
                      <a
                        key={l.url}
                        href={l.url}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 text-sm font-medium px-3.5 py-2 rounded-full border border-slate-200 dark:border-white/10 text-slate-700 dark:text-slate-200 hover:border-indigo-400 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors"
                      >
                        {l.label} <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    ))}
                  </div>
                </div>

                <p className="text-xs text-slate-400">
                  This information is for education only. It is not a substitute for advice from your doctor.
                </p>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </PatientShell>
  );
};

export default ResourcesCenter;
