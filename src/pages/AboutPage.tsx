import React from "react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import MiniNavbar from "@/components/ui/mini-navbar";
import Footer from "@/components/layout/Footer";
import { ArrowRight, Calendar, Stethoscope, Video, FileText, ShieldAlert, Database, Users } from "lucide-react";

const AboutPage: React.FC = () => {
  const flows = [
    { icon: Calendar, title: "Patient flow", text: "Choose a sample doctor and an open slot. Review the request, then confirm. Cancel or reschedule keeps the same visit ID." },
    { icon: Stethoscope, title: "Doctor flow", text: "See only your own visits. Confirm requests, start the simulated consultation, complete the visit and sign a sample summary." },
    { icon: Video, title: "Consultation room", text: "A local camera preview with pre-call, joined and ended states. No real connection is made to another person." },
    { icon: FileText, title: "Visit summaries", text: "Signed sample summaries appear for the patient. Admin analytics count the same shared demo data." },
  ];

  const limits = [
    { icon: ShieldAlert, title: "Not real healthcare", text: "No diagnoses, prescriptions, emergency help, real payments or real video calls. None of the sample content is medical advice." },
    { icon: Database, title: "Browser-only data", text: "All sample records, chats and bookings stay in this browser's localStorage. Clearing site data resets the demo." },
    { icon: ShieldAlert, title: "No real security", text: "Role checks run in the demo UI only. That is not real access control, authentication or encryption." },
    { icon: Users, title: "Fictional people", text: "Clinicians, patients, ratings, reviews and certifications are sample values and are not verified." },
  ];

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <MiniNavbar />
      <section className="py-20 lg:py-28 bg-gradient-to-r from-primary/5 to-secondary/5">
        <div className="container mx-auto px-4">
          <div className="max-w-4xl mx-auto text-center">
            <h1 className="text-4xl md:text-6xl font-bold mb-6 text-foreground">About <span className="text-primary">SmartCare</span></h1>
            <p className="text-xl md:text-2xl text-muted-foreground mb-8 leading-relaxed">
              An interactive React and TypeScript frontend demo of a telehealth workflow.
              It shows how booking, confirmation, consultation and visit summaries connect across three roles.
            </p>
            <Button size="lg" asChild className="bg-blue-500 hover:bg-blue-600 text-white">
              <Link to="/login">Try the demo <ArrowRight className="ml-2 h-5 w-5" /></Link>
            </Button>
          </div>
        </div>
      </section>

      <section className="py-20">
        <div className="container mx-auto px-4 max-w-3xl">
          <h2 className="text-3xl md:text-4xl font-bold mb-6 text-foreground">The problem this demo explores</h2>
          <p className="text-lg text-muted-foreground leading-relaxed mb-4">
            Healthcare portals often show different data to different roles. In a real product, a booking, a confirmation, a visit and a summary must all describe the same event.
          </p>
          <p className="text-lg text-muted-foreground leading-relaxed">
            This demo uses one typed sample data store for all screens. A booking made as the demo patient shows up for the assigned demo doctor and in the admin view with the same ID, time, name, status and reason. There is no real healthcare backend: all data stays in this browser.
          </p>
        </div>
      </section>

      <section className="py-20 bg-muted/30">
        <div className="container mx-auto px-4">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-bold mb-4 text-foreground">Role flows</h2>
            <p className="text-lg text-muted-foreground max-w-2xl mx-auto">Each role sees its own sample data. Switch roles from the sign-in page to compare.</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 max-w-4xl mx-auto">
            {flows.map((flow, index) => (
              <Card key={index} className="shadow-card hover:shadow-hover transition-smooth">
                <CardHeader>
                  <div className="flex items-center space-x-4">
                    <div className="w-12 h-12 medical-gradient rounded-lg flex items-center justify-center"><flow.icon className="w-6 h-6 text-white" /></div>
                    <CardTitle className="text-xl">{flow.title}</CardTitle>
                  </div>
                </CardHeader>
                <CardContent><CardDescription className="text-base leading-relaxed">{flow.text}</CardDescription></CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      <section className="py-20">
        <div className="container mx-auto px-4">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-bold mb-4 text-foreground">Demo limitations</h2>
            <p className="text-lg text-muted-foreground max-w-2xl mx-auto">What this project does not do. Please read this before you use the demo.</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 max-w-4xl mx-auto">
            {limits.map((limit, index) => (
              <Card key={index} className="shadow-card border-amber-200 dark:border-amber-500/20">
                <CardHeader>
                  <div className="flex items-center space-x-4">
                    <div className="w-12 h-12 rounded-lg bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300 flex items-center justify-center"><limit.icon className="w-6 h-6" /></div>
                    <CardTitle className="text-xl">{limit.title}</CardTitle>
                  </div>
                </CardHeader>
                <CardContent><CardDescription className="text-base leading-relaxed">{limit.text}</CardDescription></CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      <section className="py-20 medical-gradient text-white">
        <div className="container mx-auto px-4 text-center">
          <h2 className="text-3xl md:text-4xl font-bold mb-4">See the workflow for yourself</h2>
          <p className="text-xl mb-8 text-white max-w-2xl mx-auto">One click enters the demo as a patient, doctor or admin. No real account is needed.</p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Button size="lg" asChild className="bg-white text-primary hover:bg-blue-50 font-semibold"><Link to="/login">Try the demo</Link></Button>
            <Button size="lg" variant="outline" asChild className="bg-transparent text-white border-white hover:bg-white/15 hover:text-white"><Link to="/doctors">Browse sample doctors</Link></Button>
          </div>
        </div>
      </section>
      <Footer />
    </div>
  );
};

export default AboutPage;
