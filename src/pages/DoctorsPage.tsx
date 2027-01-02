import React, { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { MiniNavbar } from '@/components/ui/mini-navbar';
import Footer from '@/components/layout/Footer';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Search, MapPin, Clock, Star, Calendar, ArrowRight, Stethoscope, Award, Users, Info } from 'lucide-react';
import apiFetch from '@/lib/api';

const DoctorsPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedSpecialty, setSelectedSpecialty] = useState(searchParams.get('specialty') || 'all');
  const [selectedLocation, setSelectedLocation] = useState('all');
  const [doctors, setDoctors] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = () => {
    setLoading(true);
    setError(null);
    apiFetch.get('/doctors')
      .then((res: any) => setDoctors(Array.isArray(res.data) ? res.data : []))
      .catch(() => setError('Could not load the sample doctors.'))
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, []);

  useEffect(() => {
    const s = searchParams.get('specialty');
    if (s) setSelectedSpecialty(s);
  }, [searchParams]);

  const specialties = useMemo(
    () => Array.from(new Set(doctors.map((d) => d.specialty || d.specialization || 'General'))).sort(),
    [doctors],
  );
  const locations = useMemo(
    () => Array.from(new Set(doctors.map((d) => d.location).filter(Boolean))).sort(),
    [doctors],
  );

  const filteredDoctors = doctors.filter((doctor) => {
    const name = String(doctor.full_name || doctor.name || '').toLowerCase();
    const spec = String(doctor.specialty || doctor.specialization || '');
    const q = searchTerm.trim().toLowerCase();
    const matchesSearch = !q || name.includes(q) || spec.toLowerCase().includes(q);
    const matchesSpecialty = selectedSpecialty === 'all' || spec === selectedSpecialty;
    const matchesLocation = selectedLocation === 'all' || doctor.location === selectedLocation;
    return matchesSearch && matchesSpecialty && matchesLocation;
  });

  return (
    <div className="min-h-screen bg-background">
      <MiniNavbar />

      <section className="py-20 lg:py-28 bg-gradient-to-r from-primary/5 to-secondary/5">
        <div className="container mx-auto px-4">
          <div className="max-w-4xl mx-auto text-center">
            <h1 className="text-4xl md:text-6xl font-bold mb-6 text-foreground">
              Sample <span className="text-primary">Doctors</span>
            </h1>
            <p className="text-xl md:text-2xl text-muted-foreground mb-6 leading-relaxed">
              Browse the fictional clinicians used in this demo. Ratings, reviews and clinics are sample values.
            </p>
            <div className="inline-flex items-start gap-2 max-w-2xl text-left rounded-2xl bg-white/70 dark:bg-white/5 border border-blue-200 dark:border-white/10 p-4 text-sm text-slate-700 dark:text-slate-200">
              <Info className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
              <span>No real healthcare backend. All people and records are fictional. This demo cannot give medical advice or handle emergencies.</span>
            </div>
          </div>
        </div>
      </section>

      <section className="py-8 bg-white dark:bg-zinc-950 border-b">
        <div className="container mx-auto px-4">
          <div className="flex flex-col md:flex-row gap-4 items-center">
            <div className="relative flex-1 w-full">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
              <Input placeholder="Search by doctor name or specialty..." value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)} className="pl-10" aria-label="Search doctors" />
            </div>
            <Select value={selectedSpecialty} onValueChange={setSelectedSpecialty}>
              <SelectTrigger className="w-full md:w-[200px]" aria-label="Filter by specialty"><SelectValue placeholder="All specialties" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All specialties</SelectItem>
                {specialties.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}
              </SelectContent>
            </Select>
            <Select value={selectedLocation} onValueChange={setSelectedLocation}>
              <SelectTrigger className="w-full md:w-[220px]" aria-label="Filter by clinic"><SelectValue placeholder="All clinics" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All sample clinics</SelectItem>
                {locations.map((l) => <SelectItem key={l} value={l}>{l}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
        </div>
      </section>

      <section className="py-12">
        <div className="container mx-auto px-4">
          <div className="mb-8">
            <h2 className="text-2xl font-bold text-foreground mb-2">Sample doctors ({filteredDoctors.length})</h2>
            <p className="text-muted-foreground">The directory and each profile show the same sample data.</p>
          </div>

          {loading ? (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {[0, 1, 2, 3].map((i) => <div key={i} className="h-64 rounded-xl bg-slate-100 dark:bg-zinc-800/50 animate-pulse" />)}
            </div>
          ) : error ? (
            <div className="p-6 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 flex items-center justify-between gap-3">
              <span>{error}</span>
              <Button variant="outline" size="sm" onClick={load}>Retry</Button>
            </div>
          ) : filteredDoctors.length === 0 ? (
            <div className="text-center py-12">
              <Stethoscope className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
              <h3 className="text-xl font-semibold text-foreground mb-2">No doctors found</h3>
              <p className="text-muted-foreground mb-4">Try a different search or clear the filters.</p>
              <Button className="bg-blue-500 hover:bg-blue-600 text-white" onClick={() => { setSearchTerm(''); setSelectedSpecialty('all'); setSelectedLocation('all'); }}>Clear Filters</Button>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {filteredDoctors.map((doctor) => {
                const name = doctor.full_name || doctor.name;
                const spec = doctor.specialty || doctor.specialization || 'General';
                const photo = doctor.avatar || doctor.image;
                return (
                  <Card key={doctor.id} className="group shadow-card hover:shadow-hover transition-smooth">
                    <CardHeader>
                      <div className="flex items-start space-x-4">
                        {photo ? (
                          <img src={photo} alt={`${name} sample photo`} className="w-20 h-20 rounded-full object-cover flex-shrink-0" />
                        ) : (
                          <div className="w-20 h-20 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center shrink-0"><Stethoscope className="w-8 h-8" /></div>
                        )}
                        <div className="flex-1 min-w-0">
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <CardTitle className="text-xl group-hover:text-primary transition-smooth truncate">{name}</CardTitle>
                              <CardDescription className="text-base">
                                <div className="font-semibold text-primary">{spec}</div>
                              </CardDescription>
                            </div>
                            <div className="flex items-center space-x-1 text-sm shrink-0" title="Sample rating">
                              <Star className="w-4 h-4 fill-yellow-400 text-yellow-400" />
                              <span className="font-medium">{doctor.rating ?? '—'}</span>
                              <span className="text-muted-foreground">({doctor.reviewCount ?? 0})</span>
                            </div>
                          </div>
                        </div>
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div className="grid grid-cols-2 gap-4 text-sm">
                        <div className="flex items-center space-x-2"><Award className="w-4 h-4 text-primary" /><span className="text-muted-foreground">{doctor.experience || 'Sample'} experience</span></div>
                        <div className="flex items-center space-x-2"><MapPin className="w-4 h-4 text-primary" /><span className="text-muted-foreground">{doctor.location || 'Sample clinic'}</span></div>
                        <div className="flex items-center space-x-2"><Clock className="w-4 h-4 text-primary" /><span className="text-muted-foreground">{doctor.consultationMinutes || 30} min sample visit</span></div>
                        <div className="flex items-center space-x-2"><Users className="w-4 h-4 text-primary" /><span className="text-muted-foreground">{(doctor.languages || ['English']).join(', ')}</span></div>
                      </div>
                      <div>
                        <h4 className="font-semibold text-foreground text-sm mb-2">Sample focus areas:</h4>
                        <div className="flex flex-wrap gap-1">
                          {(doctor.specializations || []).map((s: string, i: number) => (
                            <span key={i} className="px-2 py-1 bg-primary/10 text-primary text-xs rounded-full">{s}</span>
                          ))}
                        </div>
                      </div>
                      <p className="text-sm text-muted-foreground leading-relaxed">{doctor.bio || doctor.about}</p>
                      <div className="flex flex-col sm:flex-row gap-2 pt-2">
                        <Button className="flex-1 bg-blue-500 hover:bg-blue-600 text-white" asChild>
                          <Link to={`/doctors/${doctor.id}`}>View Profile <ArrowRight className="ml-2 h-4 w-4" /></Link>
                        </Button>
                        <Button className="flex-1 bg-blue-500 hover:bg-blue-600 text-white" asChild>
                          <Link to={`/book-appointment?doctor=${doctor.id}`}><Calendar className="mr-2 h-4 w-4" /> Book Appointment</Link>
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}
        </div>
      </section>

      <section className="py-20 medical-gradient text-white">
        <div className="container mx-auto px-4 text-center">
          <h2 className="text-3xl md:text-4xl font-bold mb-4">Try the booking flow</h2>
          <p className="text-xl mb-8 text-white/95 max-w-2xl mx-auto">
            Sign in with one click as the demo patient. Pick a sample doctor, review the visit, then confirm the request.
          </p>
          <Button size="lg" asChild className="bg-white text-primary hover:bg-blue-50 font-semibold">
            <Link to="/login">Try the demo</Link>
          </Button>
        </div>
      </section>

      <Footer />
    </div>
  );
};

export default DoctorsPage;
