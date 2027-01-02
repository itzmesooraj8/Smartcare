import React from 'react';
import { Link } from 'react-router-dom';
import { Github } from 'lucide-react';
import Logo from '@/components/Logo';

const Footer = () => {
  const year = new Date().getFullYear();
  return (
    <footer className="bg-muted/30 border-t">
      <div className="container mx-auto px-4 py-12">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
          <div className="space-y-4">
            <Logo />
            <p className="text-muted-foreground text-sm leading-relaxed">
              An interactive frontend demo of a telehealth workflow: appointment booking,
              clinician confirmation, a simulated consultation and sample visit summaries.
              All people and data are fictional. There is no real healthcare backend.
            </p>
            <div className="flex space-x-3">
              <a
                href="https://github.com/itzmesooraj8/Smartcare"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="SmartCare project on GitHub"
                className="text-muted-foreground hover:text-primary transition-smooth"
              >
                <Github className="h-5 w-5" />
              </a>
            </div>
          </div>

          <div className="space-y-4">
            <h3 className="font-semibold text-foreground">Quick Links</h3>
            <ul className="space-y-2">
              {[
                { name: 'Home', href: '/' },
                { name: 'Services', href: '/services' },
                { name: 'Doctors', href: '/doctors' },
                { name: 'About the demo', href: '/about' },
                { name: 'Contact', href: '/contact' },
              ].map((link) => (
                <li key={link.name}>
                  <Link to={link.href} className="text-muted-foreground hover:text-primary transition-smooth text-sm">
                    {link.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div className="space-y-4">
            <h3 className="font-semibold text-foreground">Demo flows</h3>
            <ul className="space-y-2">
              {[
                { name: 'Try the demo', href: '/login' },
                { name: 'Find a sample doctor', href: '/doctors' },
                { name: 'Sitemap', href: '/sitemap' },
              ].map((link) => (
                <li key={link.name}>
                  <Link to={link.href} className="text-muted-foreground hover:text-primary transition-smooth text-sm">
                    {link.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div className="space-y-4">
            <h3 className="font-semibold text-foreground">Demo notice</h3>
            <p className="text-muted-foreground text-sm leading-relaxed">
              SmartCare is a portfolio project, not a clinic. It does not give medical advice and
              cannot handle emergencies. For an emergency, call your local emergency number.
              Data stays in this browser only.
            </p>
          </div>
        </div>

        <div className="border-t mt-12 pt-8">
          <div className="flex flex-col md:flex-row justify-between items-center space-y-4 md:space-y-0">
            <p className="text-muted-foreground text-sm">
              © {year} SmartCare demo project. All people, clinics and records are fictional samples.
            </p>
            <div className="flex space-x-6">
              <Link to="/privacy" className="text-muted-foreground hover:text-primary transition-smooth text-sm">
                Demo privacy statement
              </Link>
              <Link to="/terms" className="text-muted-foreground hover:text-primary transition-smooth text-sm">
                Demo terms
              </Link>
              <Link to="/sitemap" className="text-muted-foreground hover:text-primary transition-smooth text-sm">
                Sitemap
              </Link>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
