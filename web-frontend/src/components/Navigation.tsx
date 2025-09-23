import { useState, useEffect } from "react";
import { Menu, X, Waves } from "lucide-react";

const Navigation = () => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 20);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  return (
    <nav className={`fixed top-4 left-1/2 transform -translate-x-1/2 z-50 transition-all duration-500 ${
      scrolled ? 'w-[90%] max-w-[1200px]' : 'w-[92%] max-w-[1280px]'
    }`}>
      <div className={`glass-strong rounded-2xl px-6 py-2.5 transition-all duration-500 ${
        scrolled ? 'shadow-glass' : 'shadow-elevated'
      }`}>
        <div className="flex items-center justify-between gap-4">
          {/* Logo */}
          <a href="/" className="flex items-center space-x-3">
            <div className="bg-gradient-ocean p-2 rounded-xl shadow-glow">
              <Waves className="h-5 w-5 text-primary-foreground" />
            </div>
            <span className="text-xl font-bold text-foreground tracking-tight">oceaneye</span>
          </a>

        {/* Desktop Navigation */}
          <div className="hidden md:flex items-center space-x-8">
            <a href="/" className="text-muted-foreground hover:text-foreground transition-all duration-300 hover:scale-105 relative group">
              Home
              <div className="absolute -bottom-1 left-0 w-0 h-0.5 bg-primary transition-all duration-300 group-hover:w-full"></div>
            </a>
            <a href="#reports" className="text-muted-foreground hover:text-foreground transition-all duration-300 hover:scale-105 relative group">
              Submit Report
              <div className="absolute -bottom-1 left-0 w-0 h-0.5 bg-primary transition-all duration-300 group-hover:w-full"></div>
            </a>
            <a href="#map" className="text-muted-foreground hover:text-foreground transition-all duration-300 hover:scale-105 relative group">
              Live Map
              <div className="absolute -bottom-1 left-0 w-0 h-0.5 bg-primary transition-all duration-300 group-hover:w-full"></div>
            </a>
          </div>

          {/* Desktop Action Buttons */}
          <div className="hidden md:flex items-center space-x-3">
            <a
              href="/admin"
              className="inline-flex items-center px-4 py-2 rounded-xl glass hover:bg-accent/20 transition"
            >
              <svg viewBox="0 0 24 24" className="h-4 w-4 mr-2" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/>
                <circle cx="9" cy="7" r="4"/>
                <path d="m22 21-3-3m0 0a5 5 0 1 0-7-7 5 5 0 0 0 7 7z"/>
              </svg>
              Admin Access
            </a>
          </div>

          {/* Mobile Menu Button */}
          <button
            onClick={() => setIsMenuOpen(!isMenuOpen)}
            className="md:hidden p-2 rounded-xl glass hover:bg-accent/20 transition-all duration-300 hover:scale-105"
          >
            {isMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        {/* Mobile Menu */}
        {isMenuOpen && (
          <div className="md:hidden mt-6 pt-6 border-t border-glass-border">
            <div className="flex flex-col space-y-4">
              <a href="/" className="text-muted-foreground hover:text-foreground transition-all duration-300 py-2">Home</a>
              <a href="#reports" className="text-muted-foreground hover:text-foreground transition-all duration-300 py-2">Submit Report</a>
              <a href="#map" className="text-muted-foreground hover:text-foreground transition-all duration-300 py-2">Live Map</a>
              <a href="/admin" className="text-muted-foreground hover:text-foreground transition-all duration-300 py-2">Admin Access</a>
            </div>
          </div>
        )}
      </div>
    </nav>
  );
};

export default Navigation;