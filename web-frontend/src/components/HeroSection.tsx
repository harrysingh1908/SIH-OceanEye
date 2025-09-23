import { Button } from "@/components/ui/button";
import { useEffect, useRef } from "react";
import AnimatedWaves from "@/components/AnimatedWaves";

const HeroSection = () => {
  const heroRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('animate');
          }
        });
      },
      { threshold: 0.1 }
    );

    const elements = document.querySelectorAll('.fade-in-up');
    elements.forEach((el) => observer.observe(el));

    return () => observer.disconnect();
  }, []);

  return (
    <section className="relative min-h-screen flex items-center justify-center overflow-hidden" ref={heroRef}>
      {/* Gradient backdrop */}
      <div className="absolute inset-0 bg-gradient-hero" />

      {/* Floating Particles */}
      <div className="absolute inset-0">
        {[...Array(20)].map((_, i) => (
          <div
            key={i}
            className="absolute w-1 h-1 bg-primary/20 rounded-full animate-pulse"
            style={{
              left: `${Math.random() * 100}%`,
              top: `${Math.random() * 100}%`,
              animationDelay: `${Math.random() * 3}s`,
              animationDuration: `${2 + Math.random() * 2}s`,
            }}
          />
        ))}
      </div>

      {/* Content */}
      <div className="relative z-10 container mx-auto px-4 text-center pt-24">
        <div className="max-w-4xl mx-auto">
          <div className="fade-in-up">
            <h1 className="text-6xl md:text-7xl font-bold text-foreground mb-6 leading-tight tracking-tight">
              oceaneye <span role="img" aria-label="wave">🌊</span>
            </h1>
            <h2 className="text-2xl md:text-3xl text-foreground/90 mb-6 tracking-tight">
              Crowdsourcing Safety, Protecting Oceans
            </h2>
          </div>
          
          <div className="fade-in-up" style={{ animationDelay: '0.15s' }}>
            <p className="text-lg md:text-xl text-muted-foreground mb-10 mx-auto leading-relaxed font-light">
              A minimal, futuristic showcase of community-powered ocean hazard reporting.
              Join officials and citizens working together to keep our coasts safe.
            </p>
          </div>

          <div className="fade-in-up" style={{ animationDelay: '0.3s' }}>
            <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
              <a href="#reports">
                <Button size="lg" variant="apple" className="text-lg px-10 py-7 font-medium">
                  Get Started
                </Button>
              </a>
              <a href="/admin/ocean-analysis">
                <Button size="lg" variant="outline" className="text-lg px-10 py-7 font-medium">
                  Ocean Analysis
                </Button>
              </a>
            </div>
          </div>
        </div>
      </div>

      {/* Animated waves overlay at the bottom of hero */}
      <AnimatedWaves />
    </section>
  );
};

export default HeroSection;