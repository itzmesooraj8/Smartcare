import { Link, useLocation } from "react-router-dom";
import { useEffect } from "react";
import MiniNavbar from "@/components/ui/mini-navbar";
import Footer from "@/components/layout/Footer";
import { Button } from "@/components/ui/button";

const NotFound = () => {
  const location = useLocation();

  useEffect(() => {
    console.error("404 Error: User attempted to access non-existent route:", location.pathname);
  }, [location.pathname]);

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <MiniNavbar />
      <main className="flex-grow flex items-center justify-center px-4 pt-32 pb-16">
        <div className="text-center max-w-md">
          <h1 className="mb-4 text-4xl font-bold text-foreground">404</h1>
          <p className="mb-2 text-xl text-muted-foreground">Page not found</p>
          <p className="mb-6 text-sm text-muted-foreground">The link may be old, or the page does not exist in this demo.</p>
          <div className="flex flex-wrap justify-center gap-3">
            <Button asChild className="rounded-full">
              <Link to="/">Go to home</Link>
            </Button>
            <Button variant="outline" asChild className="rounded-full">
              <Link to="/doctors">Browse sample doctors</Link>
            </Button>
            <Button variant="outline" asChild className="rounded-full">
              <Link to="/sitemap">Open sitemap</Link>
            </Button>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
};

export default NotFound;
