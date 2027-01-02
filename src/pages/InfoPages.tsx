import React from 'react';
import { Link } from 'react-router-dom';
import MiniNavbar from '@/components/ui/mini-navbar';
import Footer from '@/components/layout/Footer';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ArrowLeft, Home, Info } from 'lucide-react';

const Shell = ({ title, children }: { title: string; children: React.ReactNode }) => (
  <div className="min-h-screen flex flex-col bg-background">
    <MiniNavbar />
    <main className="flex-grow container mx-auto px-4 pt-32 pb-16 max-w-3xl">
      <Link to="/" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-primary mb-3">
        <ArrowLeft className="w-4 h-4" /> Home
      </Link>
      <h1 className="text-3xl md:text-4xl font-bold mb-6 text-foreground">{title}</h1>
      {children}
    </main>
    <Footer />
  </div>
);

const DemoNote = () => (
  <Card className="mb-6 border-blue-200 bg-blue-50/60 dark:bg-blue-950/20">
    <CardContent className="pt-5 flex items-start gap-3 text-sm text-slate-700 dark:text-slate-200">
      <Info className="w-5 h-5 text-blue-600 shrink-0 mt-0.5" />
      <p>This page explains how the SmartCare demo works. SmartCare is a frontend portfolio demo. It is not a real clinic and does not provide medical services.</p>
    </CardContent>
  </Card>
);

export const PrivacyPage = () => (
  <Shell title="Demo privacy statement">
    <DemoNote />
    <div className="space-y-4 text-slate-600 dark:text-slate-300 leading-relaxed">
      <h2 className="text-xl font-semibold text-foreground">Where the data lives</h2>
      <p>All names, appointments, records, messages, ratings and credentials are fictional samples. They are saved only in this browser (localStorage). Nothing is sent to a server or shared with other people.</p>
      <h2 className="text-xl font-semibold text-foreground">What you should not enter</h2>
      <p>Do not enter real medical information, real documents or real passwords. This demo does not provide real authentication or encryption.</p>
      <h2 className="text-xl font-semibold text-foreground">Remove your sample data</h2>
      <p>Sign in as the demo admin and use Settings → Reset demo data, or clear the site data in your browser.</p>
      <h2 className="text-xl font-semibold text-foreground">No medical advice</h2>
      <p>The demo does not give diagnoses, prescriptions or emergency help. For a real emergency, call your local emergency number.</p>
    </div>
    <div className="mt-8">
      <Link to="/"><Button variant="outline" className="rounded-full"><Home className="w-4 h-4 mr-2" /> Back to home</Button></Link>
    </div>
  </Shell>
);

export const TermsPage = () => (
  <Shell title="Demo terms of use">
    <DemoNote />
    <div className="space-y-4 text-slate-600 dark:text-slate-300 leading-relaxed">
      <h2 className="text-xl font-semibold text-foreground">A portfolio demo</h2>
      <p>SmartCare is a frontend demo built with React, TypeScript and Vite. It shows a telehealth workflow: booking, confirmation, a simulated consultation, visit summaries and role-specific administration.</p>
      <h2 className="text-xl font-semibold text-foreground">Sample data only</h2>
      <p>All clinicians, patients, clinics, reviews and medical notes are fictional. Ratings, experience and certifications are sample values and are not verified.</p>
      <h2 className="text-xl font-semibold text-foreground">No real service</h2>
      <p>The demo does not provide medical care, payments, insurance, prescriptions or real video calls. None of the output is medical advice.</p>
      <h2 className="text-xl font-semibold text-foreground">No warranty</h2>
      <p>The demo is provided as-is for learning and portfolio review, without warranties of any kind.</p>
    </div>
    <div className="mt-8">
      <Link to="/"><Button variant="outline" className="rounded-full"><Home className="w-4 h-4 mr-2" /> Back to home</Button></Link>
    </div>
  </Shell>
);

export const SitemapPage = () => {
  const groups: Array<{ title: string; links: Array<[string, string]> }> = [
    { title: 'Public pages', links: [['Home', '/'], ['Services', '/services'], ['Doctors', '/doctors'], ['About', '/about'], ['Contact', '/contact']] },
    { title: 'Demo entry', links: [['Sign in / try the demo', '/login'], ['Create a sample account', '/register'], ['Forgot password (demo)', '/forgot-password']] },
    { title: 'Patient demo pages (sign in as demo patient)', links: [['Dashboard', '/patient/dashboard'], ['Appointments', '/patient/appointments'], ['Book appointment', '/book-appointment'], ['Medical records', '/patient/medical-records'], ['Lab results', '/patient/lab-results'], ['Messages', '/patient/messages'], ['Notifications', '/patient/notifications'], ['Patient education', '/resources'], ['Profile', '/patient/profile'], ['Settings', '/patient/settings']] },
    { title: 'Doctor demo pages (sign in as demo doctor)', links: [['Dashboard', '/doctor/dashboard'], ['Appointments', '/doctor/appointments'], ['Patients', '/patients'], ['Messages', '/doctor/messages'], ['Visit notes', '/doctor/records'], ['Notifications', '/doctor/notifications'], ['Reports', '/reports-analytics'], ['Patient education', '/resources'], ['Profile & availability', '/doctor/profile'], ['Settings', '/doctor/settings']] },
    { title: 'Admin demo pages (sign in as demo admin)', links: [['Dashboard', '/admin/dashboard'], ['Users', '/admin/users'], ['Staff', '/admin/doctors'], ['Appointments', '/admin/appointments'], ['Analytics', '/admin/analytics'], ['Profile', '/admin/profile'], ['Settings', '/admin/settings']] },
    { title: 'Demo information', links: [['Privacy statement', '/privacy'], ['Terms of use', '/terms'], ['Sitemap', '/sitemap']] },
  ];
  return (
    <Shell title="Sitemap">
      <div className="grid gap-6 sm:grid-cols-2">
        {groups.map((g) => (
          <Card key={g.title}>
            <CardHeader><CardTitle className="text-lg">{g.title}</CardTitle></CardHeader>
            <CardContent>
              <ul className="space-y-2 text-sm">
                {g.links.map(([label, to]) => (
                  <li key={to}><Link to={to} className="text-primary hover:underline">{label}</Link></li>
                ))}
              </ul>
            </CardContent>
          </Card>
        ))}
      </div>
    </Shell>
  );
};

export const ForgotPasswordPage = () => (
  <Shell title="Password recovery">
    <DemoNote />
    <Card>
      <CardHeader><CardTitle className="text-lg">SmartCare demo has no password reset</CardTitle></CardHeader>
      <CardContent className="space-y-4 text-sm text-slate-600 dark:text-slate-300">
        <p>This demo does not use real accounts or email. To try the app, use one-click demo entry on the sign-in page. No email is sent and no password is changed.</p>
        <div className="flex flex-wrap gap-3">
          <Link to="/login"><Button className="rounded-full">Go to demo sign-in</Button></Link>
          <Link to="/"><Button variant="outline" className="rounded-full">Back to home</Button></Link>
        </div>
      </CardContent>
    </Card>
  </Shell>
);
