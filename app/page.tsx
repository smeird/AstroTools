import { HomeInstrumentPanel } from "@/features/home/components/home-instrument-panel";

export default function HomePage() {
  return (
    <main id="main-content" tabIndex={-1} className="dashboard">
      <HomeInstrumentPanel />
    </main>
  );
}
