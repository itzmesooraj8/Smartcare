import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import LoadingSpinner from '@/components/LoadingSpinner';
import Logo from '@/components/Logo';
import { Eye, EyeOff, Info } from 'lucide-react';

type UserRole = 'patient' | 'doctor' | 'admin';

const RegisterPage = () => {
  const [formData, setFormData] = useState({
    name: '', email: '', password: '', confirmPassword: '',
    role: 'patient' as UserRole, acceptTerms: false,
  });
  const [showPassword, setShowPassword] = useState(false);
  const { register, login, isLoading } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();

  const setField = (field: string, value: string | boolean) => setFormData((prev) => ({ ...prev, [field]: value }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim() || !formData.email.trim() || !formData.password || !formData.confirmPassword) {
      toast({ title: 'Missing information', description: 'Please fill in all required fields.', variant: 'destructive' });
      return;
    }
    if (formData.password !== formData.confirmPassword) {
      toast({ title: 'Passwords do not match', variant: 'destructive' });
      return;
    }
    if (formData.password.length < 8) {
      toast({ title: 'Password too short', description: 'Use at least 8 characters.', variant: 'destructive' });
      return;
    }
    if (!formData.acceptTerms) {
      toast({ title: 'Terms required', description: 'Please accept the demo terms to continue.', variant: 'destructive' });
      return;
    }
    try {
      await register({ email: formData.email.trim(), password: formData.password, full_name: formData.name.trim(), role: formData.role });
      await login(formData.email.trim(), formData.password, null);
      toast({ title: 'Sample account created', description: 'This account is saved in this browser only. Do not use a real password.' });
      if (formData.role === 'patient') navigate('/patient/dashboard');
      else if (formData.role === 'doctor') navigate('/doctor/dashboard');
      else navigate('/admin/dashboard');
    } catch (error: any) {
      const status = error?.response?.status;
      toast({
        title: status === 409 ? 'Account already exists' : 'Registration failed',
        description: error?.response?.data?.detail || 'Please try again.',
        variant: 'destructive',
      });
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-background to-muted/30 p-4">
      <div className="w-full max-w-md space-y-6">
        <div className="flex justify-center mb-4"><Logo /></div>

        <Card className="shadow-card">
          <CardHeader className="space-y-1">
            <CardTitle className="text-2xl font-bold text-center">Create a sample account</CardTitle>
            <CardDescription className="text-center">For the local demo only. Prefer one-click demo entry on the sign-in page.</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex items-start gap-2 rounded-xl bg-blue-50/70 dark:bg-blue-950/20 border border-blue-200 dark:border-blue-900/40 p-3 text-xs text-blue-900 dark:text-blue-200 mb-4">
              <Info className="w-4 h-4 shrink-0 mt-0.5" />
              <p>Not a real service. Do not enter real personal data or a password you use elsewhere. Data stays in this browser.</p>
            </div>
            <form onSubmit={handleSubmit} className="space-y-4" noValidate>
              <div className="space-y-2">
                <Label htmlFor="name">Display name (sample)</Label>
                <Input id="name" value={formData.name} onChange={(e) => setField('name', e.target.value)} placeholder="Sample name" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="email">Email (sample)</Label>
                <Input id="email" type="email" value={formData.email} onChange={(e) => setField('email', e.target.value)} placeholder="sample@example.com" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="role">Account type</Label>
                <Select value={formData.role} onValueChange={(v: UserRole) => setField('role', v)}>
                  <SelectTrigger id="role"><SelectValue placeholder="Select role" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="patient">Patient</SelectItem>
                    <SelectItem value="doctor">Doctor (marked pending review)</SelectItem>
                    <SelectItem value="admin">Administrator</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="password">Password (8+ characters)</Label>
                <div className="relative">
                  <Input id="password" type={showPassword ? 'text' : 'password'} value={formData.password} onChange={(e) => setField('password', e.target.value)} autoComplete="new-password" />
                  <Button type="button" variant="ghost" size="sm" aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent" onClick={() => setShowPassword(!showPassword)}>
                    {showPassword ? <EyeOff className="h-4 w-4 text-muted-foreground" /> : <Eye className="h-4 w-4 text-muted-foreground" />}
                  </Button>
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="confirmPassword">Confirm password</Label>
                <Input id="confirmPassword" type={showPassword ? 'text' : 'password'} value={formData.confirmPassword} onChange={(e) => setField('confirmPassword', e.target.value)} autoComplete="new-password" />
              </div>
              <div className="flex items-center space-x-2">
                <Checkbox id="terms" checked={formData.acceptTerms} onCheckedChange={(c) => setField('acceptTerms', c as boolean)} />
                <label htmlFor="terms" className="text-sm font-medium leading-none">
                  I agree to the <Link to="/terms" className="text-primary hover:underline">demo terms</Link> and <Link to="/privacy" className="text-primary hover:underline">demo privacy statement</Link>
                </label>
              </div>
              <Button type="submit" className="w-full rounded-full" disabled={isLoading}>
                {isLoading ? <LoadingSpinner size="sm" text="" /> : 'Create sample account'}
              </Button>
            </form>
            <div className="mt-6 text-center">
              <span className="text-sm text-muted-foreground">
                Already have a sample account? <Link to="/login" className="text-primary hover:underline font-medium">Sign in here</Link>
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

export default RegisterPage;
