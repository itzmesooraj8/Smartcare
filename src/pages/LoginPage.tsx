import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import LoadingSpinner from '@/components/LoadingSpinner';
import Logo from '@/components/Logo';
import { DEMO_MODE } from '@/lib/demo';
import { Eye, EyeOff, UserRound, Stethoscope, Settings2, Info } from 'lucide-react';

const LoginPage = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [busyRole, setBusyRole] = useState<string | null>(null);
  const { login, loginAsDemo, isLoading } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from?.pathname || '/dashboard';

  const goToRole = (role: string) => {
    if (role === 'admin') navigate('/admin/dashboard', { replace: true });
    else if (role === 'doctor') navigate('/doctor/dashboard', { replace: true });
    else if (role === 'patient') navigate('/patient/dashboard', { replace: true });
    else navigate(from, { replace: true });
  };

  const enterAs = async (role: 'patient' | 'doctor' | 'admin') => {
    setBusyRole(role);
    try {
      await loginAsDemo(role);
      toast({ title: 'Demo access granted', description: 'You are now in the sample workspace. All data is fictional.' });
      goToRole(role);
    } catch (err: any) {
      toast({ title: 'Demo entry failed', description: err?.message || 'Please try again.', variant: 'destructive' } as any);
    } finally {
      setBusyRole(null);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) {
      toast({ title: 'Missing information', description: 'Please fill in all fields.', variant: 'destructive' });
      return;
    }
    try {
      await login(email, password, null);
      toast({ title: 'Signed in', description: 'This is a local demo. All data is fictional.' });
      const { default: api } = await import('@/lib/api');
      const res: any = await api.get('/auth/me').catch(() => null);
      const role = res?.data?.user?.role || 'patient';
      goToRole(role);
    } catch (error: any) {
      toast({
        title: 'Login failed',
        description: error?.response?.data?.detail || error?.message || 'Invalid credentials. Please try again.',
        variant: 'destructive',
      });
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-background to-muted/30 p-4">
      <div className="w-full max-w-md space-y-6">
        <div className="flex justify-center mb-4">
          <Logo />
        </div>

        <Card className="shadow-card">
          <CardHeader className="space-y-1">
            <CardTitle className="text-2xl font-bold text-center">Welcome to the SmartCare demo</CardTitle>
            <CardDescription className="text-center">
              Choose a role to enter at once. No sign-up and no personal information needed.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {DEMO_MODE && (
              <div className="space-y-3 mb-6">
                <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">One-click demo entry</p>
                <Button type="button" onClick={() => void enterAs('patient')} disabled={busyRole !== null}
                  className="w-full h-12 rounded-full bg-blue-600 hover:bg-blue-700 text-white">
                  <UserRound className="mr-2 h-4 w-4" /> {busyRole === 'patient' ? 'Entering...' : 'Enter as Patient'}
                </Button>
                <Button type="button" onClick={() => void enterAs('doctor')} disabled={busyRole !== null}
                  variant="outline" className="w-full h-12 rounded-full border-blue-300 text-blue-700 dark:text-blue-300 hover:bg-blue-50 dark:hover:bg-blue-500/10">
                  <Stethoscope className="mr-2 h-4 w-4" /> {busyRole === 'doctor' ? 'Entering...' : 'Enter as Doctor'}
                </Button>
                <Button type="button" onClick={() => void enterAs('admin')} disabled={busyRole !== null}
                  variant="outline" className="w-full h-12 rounded-full border-violet-300 text-violet-700 dark:text-violet-300 hover:bg-violet-50 dark:hover:bg-violet-500/10">
                  <Settings2 className="mr-2 h-4 w-4" /> {busyRole === 'admin' ? 'Entering...' : 'Enter as Admin'}
                </Button>
                <div className="flex items-start gap-2 rounded-xl bg-blue-50/70 dark:bg-blue-950/20 border border-blue-200 dark:border-blue-900/40 p-3 text-xs text-blue-900 dark:text-blue-200">
                  <Info className="w-4 h-4 shrink-0 mt-0.5" />
                  <p>All names, records and chats are fictional samples. Data stays in this browser. This is not a real clinic and cannot handle emergencies.</p>
                </div>
              </div>
            )}

            <details className="group">
              <summary className="cursor-pointer text-sm text-muted-foreground hover:text-primary list-none flex items-center gap-2">
                <span className="group-open:hidden">▸</span><span className="hidden group-open:inline">▾</span>
                Sign in with a demo account
              </summary>
              <form onSubmit={handleSubmit} className="space-y-4 mt-4">
                <div className="space-y-2">
                  <Label htmlFor="email">Email address</Label>
                  <Input id="email" type="email" placeholder="demo.patient@smartcare.local" value={email}
                    onChange={(e) => setEmail(e.target.value)} autoComplete="email" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="password">Password</Label>
                  <div className="relative">
                    <Input id="password" type={showPassword ? 'text' : 'password'} placeholder="Enter your password"
                      value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" />
                    <Button type="button" variant="ghost" size="sm" aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent" onClick={() => setShowPassword(!showPassword)}>
                      {showPassword ? <EyeOff className="h-4 w-4 text-muted-foreground" /> : <Eye className="h-4 w-4 text-muted-foreground" />}
                    </Button>
                  </div>
                </div>
                <div className="flex items-center justify-between">
                  <Link to="/forgot-password" className="text-sm text-primary hover:underline">Forgot password?</Link>
                </div>
                <Button type="submit" className="w-full rounded-full" disabled={isLoading}>
                  {isLoading ? <LoadingSpinner size="sm" text="" /> : 'Sign In (demo)'}
                </Button>
                <p className="text-xs text-muted-foreground">
                  Demo accounts: demo.patient@smartcare.local, demo.doctor@smartcare.local, demo.admin@smartcare.local. Password: DemoPass123!
                </p>
              </form>
            </details>

            <div className="mt-6 text-center">
              <span className="text-sm text-muted-foreground">
                Want a sample account? <Link to="/register" className="text-primary hover:underline font-medium">Create one</Link>
              </span>
            </div>
          </CardContent>
        </Card>

        <div className="text-center space-y-3">
          <nav aria-label="Public pages" className="flex flex-wrap justify-center gap-x-4 gap-y-2 text-sm text-muted-foreground">
            <Link to="/" className="hover:text-primary">Home</Link>
            <Link to="/services" className="hover:text-primary">Services</Link>
            <Link to="/doctors" className="hover:text-primary">Doctors</Link>
            <Link to="/about" className="hover:text-primary">About</Link>
            <Link to="/contact" className="hover:text-primary">Contact</Link>
            <Link to="/sitemap" className="hover:text-primary">Sitemap</Link>
          </nav>
          <Link to="/" className="inline-block text-sm text-muted-foreground hover:text-primary transition-smooth">← Back to Homepage</Link>
        </div>
      </div>
    </div>
  );
};

export default LoginPage;
