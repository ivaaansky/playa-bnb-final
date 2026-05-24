import Navbar from "@/components/Navbar";
import HeroSection from "@/components/HeroSection";
import PropertyGrid from "@/components/PropertyGrid";
import WorkWithUs from "@/components/WorkWithUs";

export default function Index() {
  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <main id="contenido-principal">
        <HeroSection />
        <PropertyGrid />
        <WorkWithUs />
      </main>
      <footer className="border-t border-border bg-card py-8">
        <div className="container mx-auto px-4 text-center text-sm text-muted-foreground">
          <p>© 2026 PlayasManabí — Alquiler vacacional en las mejores playas de Manabí, Ecuador 🇪🇨</p>
        </div>
      </footer>
    </div>
  );
}
