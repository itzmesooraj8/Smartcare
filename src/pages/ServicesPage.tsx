import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { MiniNavbar } from '@/components/ui/mini-navbar';
import Footer from '@/components/layout/Footer';
import { Heart, Bone, Eye, Stethoscope, Baby, Brain, ArrowRight, Info } from 'lucide-react';

const services = [
  { icon: Heart, specialty: 'Cardiology', name: 'Cardiology (sample)', description: 'Sample heart health visits with the demo cardiologist.', links: ['Follow-up visits', 'Heart rhythm review', 'Preventive advice (sample)'] },
  { icon: Stethoscope, specialty: 'General Medicine', name: 'General Medicine (sample)', description: 'Sample check-ups and common health questions.', links: ['Check-ups', 'Follow-up visits', 'Medicine review (sample)'] },
  { icon: Baby, specialty: 'Pediatrics', name: 'Pediatrics (sample)', description: 'Sample care visits for children.', links: ['Child check-ups', 'Growth review', 'Allergy questions (sample)'] },
  { icon: Bone, specialty: 'Orthopedics', name: 'Orthopedics (sample)', description: 'Sample bone and joint reviews.', links: ['Joint health', 'Injury review', 'Mobility questions (sample)'] },
  { icon: Eye, specialty: 'Dermatology', name: 'Dermatology (sample)', description: 'Sample skin checks and reviews.', links: ['Skin checks', 'Skin health review', 'Care plan (sample)'] },
  { icon: Brain, specialty: 'Dermatology', name: 'Wellbeing resources (sample)', description: 'Sample education pages. Not therapy and not crisis support.', links: ['Self-care guides', 'General reading', 'When to seek help'] },
];

const ServicesPage = () => {
  const navigate = useNavigate();
  return (
    <div className="min-h-screen bg-background">
      <MiniNavbar />
      <section className="py-20 lg:py-28 bg-gradient-to-r from-primary/5 to-secondary/5">
        <div className="container mx-auto px-4">
          <div className="max-w-4xl mx-auto text-center">
            <h1 className="text-4xl md:text-6xl font-bold mb-6 text-foreground">Sample <span className="text-primary">Services</span></h1>
            <p className="text-xl md:text-2xl text-muted-foreground mb-6 leading-relaxed">
              Care areas used in this demo. Open one to see the sample doctors for that specialty.
            </p>
            <div className="inline-flex items-start gap-2 max-w-2xl text-left rounded-2xl bg-white/70 dark:bg-white/5 border border-blue-200 dark:border-white/10 p-4 text-sm text-slate-700 dark:text-slate-200">
              <Info className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
              <span>This is not a clinic. The demo has no emergency service, no real doctors, no insurance or payments, and gives no medical advice. For an emergency, call your local emergency number.</span>
            </div>
          </div>
        </div>
      </section>

      <section className="py-20">
        <div className="container mx-auto px-4">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {services.map((service) => (
              <Card key={service.name} className="shadow-card hover:shadow-hover transition-smooth flex flex-col">
                <CardHeader>
                  <div className="flex items-center space-x-4 mb-4">
                    <div className="w-12 h-12 medical-gradient rounded-lg flex items-center justify-center"><service.icon className="w-6 h-6 text-white" /></div>
                    <CardTitle>{service.name}</CardTitle>
                  </div>
                  <CardDescription className="text-base leading-relaxed">{service.description}</CardDescription>
                </CardHeader>
                <CardContent className="flex-1 flex flex-col justify-between gap-4">
                  <ul className="space-y-1">
                    {service.links.map((f) => (
                      <li key={f} className="text-sm text-muted-foreground flex items-center"><span className="w-1.5 h-1.5 bg-primary rounded-full mr-2 flex-shrink-0" />{f}</li>
                    ))}
                  </ul>
                  <Button className="bg-blue-500 hover:bg-blue-600 text-white w-full" onClick={() => navigate(`/doctors?specialty=${encodeURIComponent(service.specialty)}`)}>
                    See sample doctors <ArrowRight className="ml-2 h-4 w-4" />
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      <section className="py-20 medical-gradient text-white">
        <div className="container mx-auto px-4 text-center">
          <h2 className="text-3xl md:text-4xl font-bold mb-4">Try the sample booking flow</h2>
          <p className="text-xl mb-8 text-white max-w-2xl mx-auto">One click enters the demo as a patient, doctor or admin.</p>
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

export default ServicesPage;
