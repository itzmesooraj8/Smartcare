import React, { useState } from "react";
import { Link } from "react-router-dom";
import MiniNavbar from "@/components/ui/mini-navbar";
import Footer from "@/components/layout/Footer";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Info, Github, Mail, MessageSquare, Send } from "lucide-react";

const ContactPage: React.FC = () => {
  const [formData, setFormData] = useState({ name: "", email: "", subject: "", message: "" });
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState("");

  const handleInputChange = (field: string, value: string) => setFormData((prev) => ({ ...prev, [field]: value }));

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name || !formData.email || !formData.message) {
      setError("Please fill the required fields.");
      return;
    }
    setError("");
    // This demo has no mail server. Nothing is sent and nothing is stored.
    setSubmitted(true);
    setFormData({ name: "", email: "", subject: "", message: "" });
  };

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <MiniNavbar />
      <section className="py-20 lg:py-28 bg-gradient-to-r from-primary/5 to-secondary/5">
        <div className="container mx-auto px-4 text-center">
          <h1 className="text-4xl md:text-5xl font-bold mb-4">Contact <span className="text-primary">SmartCare</span></h1>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto">This is a portfolio demo, not a clinic. Use the project link or the sample form below.</p>
        </div>
      </section>

      <main className="flex-grow container mx-auto px-4 py-12">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 max-w-5xl mx-auto">
          <div className="space-y-6">
            <Card>
              <CardHeader><CardTitle className="flex items-center gap-3"><Info className="w-5 h-5" /> Demo notice</CardTitle></CardHeader>
              <CardContent className="text-sm text-muted-foreground space-y-2">
                <p>There is no real clinic address, phone number or support inbox. SmartCare cannot provide medical help.</p>
                <p>For an emergency, call your local emergency number.</p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader><CardTitle className="flex items-center gap-3"><Github className="w-5 h-5" /> Project contact</CardTitle></CardHeader>
              <CardContent className="text-sm space-y-3">
                <p className="text-muted-foreground">The creator's contact link lives on the project repository.</p>
                <a href="https://github.com/itzmesooraj8/Smartcare" target="_blank" rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 text-primary hover:underline break-all">
                  <Mail className="w-4 h-4 shrink-0" /> github.com/itzmesooraj8/Smartcare
                </a>
              </CardContent>
            </Card>
          </div>

          <div className="bg-card border rounded-xl p-6 shadow-sm">
            <h2 className="text-xl font-semibold mb-2 flex items-center gap-2"><MessageSquare className="w-5 h-5" /> Sample message form</h2>
            <p className="text-sm text-muted-foreground mb-4">This form is only a visual sample. It does not send or store anything. Do not enter real personal or medical data.</p>
            {submitted && (
              <div role="status" className="mb-4 rounded-lg border border-amber-300 bg-amber-50 dark:bg-amber-500/10 p-3 text-sm text-amber-900 dark:text-amber-200">
                <strong>Not sent.</strong> This demo has no mail server. Your message was not sent or saved.
              </div>
            )}
            {error && <p role="alert" className="mb-3 text-sm text-rose-600">{error}</p>}
            <form onSubmit={handleSubmit} noValidate className="space-y-4">
              <div><Label htmlFor="contact-name">Name</Label><Input id="contact-name" value={formData.name} onChange={(e) => handleInputChange("name", e.target.value)} placeholder="Sample name" /></div>
              <div><Label htmlFor="contact-email">Email</Label><Input id="contact-email" type="email" value={formData.email} onChange={(e) => handleInputChange("email", e.target.value)} placeholder="sample@example.com" /></div>
              <div><Label htmlFor="contact-subject">Subject</Label><Input id="contact-subject" value={formData.subject} onChange={(e) => handleInputChange("subject", e.target.value)} placeholder="Subject" /></div>
              <div><Label htmlFor="contact-message">Message</Label><Textarea id="contact-message" value={formData.message} onChange={(e) => handleInputChange("message", e.target.value)} placeholder="How can we help?" className="min-h-[120px]" /></div>
              <Button type="submit" className="w-full">Show demo confirmation <Send className="ml-2 w-4 h-4" /></Button>
              <p className="text-xs text-muted-foreground text-center">Looking for the demo? <Link to="/login" className="text-primary hover:underline">Try the workflow here</Link>.</p>
            </form>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
};

export default ContactPage;
