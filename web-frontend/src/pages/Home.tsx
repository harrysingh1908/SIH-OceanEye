import Navigation from "@/components/Navigation";
import HeroSection from "@/components/HeroSection";
import UserDashboard from "@/components/UserDashboard";
import ReportSubmission from "@/components/ReportSubmission";
import LiveMap from "@/components/LiveMap";

const Home = () => {
  return (
    <div className="min-h-screen bg-background relative overflow-hidden">
      <Navigation />
      <HeroSection />
      {/* User Dashboard with Safety Rating, Threat Feed, and Community Impact */}
      <UserDashboard />
      {/* Submit a Hazard Report section under the main text */}
      <ReportSubmission />
      {/* Live Hazard Map under the report submission */}
      <section id="map">
        <LiveMap />
      </section>
    </div>
  );
};

export default Home;