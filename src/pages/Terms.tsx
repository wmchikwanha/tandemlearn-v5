import { Link } from "react-router-dom";
import { ArrowLeft, FileText, AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import Footer from "@/components/Footer";

const Terms = () => {
  const lastUpdated = "January 2026";

  return (
    <div className="min-h-screen bg-gradient-to-b from-background to-muted/20 py-8 px-4">
      <div className="max-w-4xl mx-auto">
        <div className="mb-6">
          <Link to="/">
            <Button variant="ghost" size="sm">
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back to Home
            </Button>
          </Link>
        </div>

        <Card className="mb-8">
          <CardHeader className="text-center border-b">
            <div className="flex items-center justify-center gap-2 mb-2">
              <FileText className="h-8 w-8 text-primary" />
            </div>
            <CardTitle className="text-3xl">Terms of Service</CardTitle>
            <p className="text-sm text-muted-foreground">
              TandemLearn™ — Last Updated: {lastUpdated}
            </p>
          </CardHeader>
          <CardContent className="pt-6 prose prose-sm dark:prose-invert max-w-none">
            <Alert className="mb-6 border-amber-500/50 bg-amber-500/10">
              <AlertTriangle className="h-4 w-4 text-amber-500" />
              <AlertDescription className="text-amber-700 dark:text-amber-400">
                <strong>DRAFT DOCUMENT</strong> — This document is pending legal review and is provided for informational purposes only. Final terms will be established upon formal legal counsel review.
              </AlertDescription>
            </Alert>

            <section className="mb-8">
              <h2 className="text-xl font-semibold mb-3">1. Acceptance of Terms</h2>
              <p className="text-muted-foreground leading-relaxed">
                By accessing or using TandemLearn™ ("the Service"), you agree to be bound by these Terms of Service. If you do not agree to these terms, please do not use the Service. These terms apply to all users, including teachers, students, administrators, and institutional representatives.
              </p>
            </section>

            <section className="mb-8">
              <h2 className="text-xl font-semibold mb-3">2. Service Description</h2>
              <p className="text-muted-foreground leading-relaxed">
                TandemLearn™ is an educational technology platform providing real-time speech-to-text transcription, live video streaming, and classroom management tools designed to enhance accessibility and inclusion in educational settings. The Service is intended for use in educational institutions, training organisations, and similar learning environments.
              </p>
            </section>

            <section className="mb-8">
              <h2 className="text-xl font-semibold mb-3">3. User Accounts and Responsibilities</h2>
              <div className="text-muted-foreground leading-relaxed space-y-3">
                <p>Users are responsible for:</p>
                <ul className="list-disc pl-6 space-y-2">
                  <li>Maintaining the confidentiality of account credentials</li>
                  <li>All activities that occur under their account</li>
                  <li>Providing accurate and current registration information</li>
                  <li>Notifying us immediately of any unauthorized use</li>
                  <li>Complying with all applicable laws and regulations</li>
                </ul>
              </div>
            </section>

            <section className="mb-8">
              <h2 className="text-xl font-semibold mb-3">4. Acceptable Use Policy</h2>
              <div className="text-muted-foreground leading-relaxed space-y-3">
                <p>Users agree NOT to:</p>
                <ul className="list-disc pl-6 space-y-2">
                  <li>Use the Service for any unlawful purpose</li>
                  <li>Transmit harmful, offensive, or inappropriate content</li>
                  <li>Attempt to gain unauthorized access to any part of the Service</li>
                  <li>Interfere with or disrupt the Service or servers</li>
                  <li>Record, share, or distribute content without appropriate consent</li>
                  <li>Use the Service to harass, bully, or intimidate others</li>
                  <li>Impersonate any person or entity</li>
                </ul>
              </div>
            </section>

            <section className="mb-8">
              <h2 className="text-xl font-semibold mb-3">5. Intellectual Property</h2>
              <p className="text-muted-foreground leading-relaxed">
                TandemLearn™, its logo, and all associated intellectual property are owned by the Joint Venture entity or its licensors. Users retain ownership of their own content but grant the Service a limited license to process, display, and store such content as necessary to provide the Service. Educational content created by teachers remains their intellectual property.
              </p>
            </section>

            <section className="mb-8">
              <h2 className="text-xl font-semibold mb-3">6. Data Protection and Privacy</h2>
              <p className="text-muted-foreground leading-relaxed">
                Your privacy is important to us. Please refer to our <Link to="/privacy" className="text-primary hover:underline">Privacy Policy</Link> for information about how we collect, use, and protect your personal data. We comply with applicable data protection laws including GDPR, POPIA, and other relevant regulations.
              </p>
            </section>

            <section className="mb-8">
              <h2 className="text-xl font-semibold mb-3">7. Educational Institution Licensing</h2>
              <div className="text-muted-foreground leading-relaxed space-y-3">
                <p>Institutional deployments are subject to separate licensing agreements that may include:</p>
                <ul className="list-disc pl-6 space-y-2">
                  <li>Custom deployment and configuration terms</li>
                  <li>Data residency and sovereignty requirements</li>
                  <li>Volume pricing and support arrangements</li>
                  <li>Integration with institutional systems</li>
                </ul>
              </div>
            </section>

            <section className="mb-8">
              <h2 className="text-xl font-semibold mb-3">8. Service Availability</h2>
              <p className="text-muted-foreground leading-relaxed">
                We strive to maintain high availability but do not guarantee uninterrupted access. The Service may be temporarily unavailable due to maintenance, updates, or circumstances beyond our control. We will endeavour to provide advance notice of planned maintenance where possible.
              </p>
            </section>

            <section className="mb-8">
              <h2 className="text-xl font-semibold mb-3">9. Limitation of Liability</h2>
              <p className="text-muted-foreground leading-relaxed">
                To the maximum extent permitted by law, the Service providers shall not be liable for any indirect, incidental, special, consequential, or punitive damages arising from your use of the Service. Our total liability shall not exceed the fees paid by you in the twelve months preceding the claim.
              </p>
            </section>

            <section className="mb-8">
              <h2 className="text-xl font-semibold mb-3">10. Termination</h2>
              <p className="text-muted-foreground leading-relaxed">
                We may suspend or terminate your access to the Service at any time for violation of these terms or for any other reason at our discretion. Upon termination, you must cease all use of the Service. Provisions that by their nature should survive termination shall remain in effect.
              </p>
            </section>

            <section className="mb-8">
              <h2 className="text-xl font-semibold mb-3">11. Modifications to Terms</h2>
              <p className="text-muted-foreground leading-relaxed">
                We reserve the right to modify these terms at any time. Material changes will be communicated via email or through the Service. Continued use after changes constitutes acceptance of the modified terms.
              </p>
            </section>

            <section className="mb-8">
              <h2 className="text-xl font-semibold mb-3">12. Governing Law</h2>
              <p className="text-muted-foreground leading-relaxed">
                These terms shall be governed by and construed in accordance with the laws of the jurisdiction in which the Service provider operates, without regard to conflict of law principles. Any disputes shall be resolved through good faith negotiation or, failing that, through binding arbitration.
              </p>
            </section>

            <section className="mb-8">
              <h2 className="text-xl font-semibold mb-3">13. Contact Information</h2>
              <p className="text-muted-foreground leading-relaxed">
                For questions about these Terms of Service, please contact us at:<br />
                <span className="font-medium">[Contact email to be provided]</span>
              </p>
            </section>

            <div className="border-t pt-6 mt-8">
              <p className="text-sm text-muted-foreground text-center">
                TandemLearn™ is a product of the Joint Venture. All rights reserved.
              </p>
            </div>
          </CardContent>
        </Card>

        <div className="flex justify-center gap-4 text-sm text-muted-foreground">
          <Link to="/privacy" className="hover:text-primary hover:underline">Privacy Policy</Link>
          <span>•</span>
          <Link to="/safeguarding" className="hover:text-primary hover:underline">Safeguarding Policy</Link>
          <span>•</span>
          <Link to="/accessibility" className="hover:text-primary hover:underline">Accessibility</Link>
        </div>
      </div>
      <Footer />
    </div>
  );
};

export default Terms;
