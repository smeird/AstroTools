import { OfflineDownload } from "./offline-download";
export const metadata = { title: "Offline access" };
export default function OfflinePage() {
  return (
    <main id="main-content" tabIndex={-1} style={{ maxWidth: "56rem" }}>
      <h1>Offline access</h1>
      <p className="lede">
        Before heading out, download the calculators, equipment presets and
        target catalogue to this device.
      </p>
      <OfflineDownload />
      <h2>Install Astrotools</h2>
      <p>
        Use the install option in your browser menu, or Share and Add to Home
        Screen in Safari. Open the installed app and check the download on this
        page before going offline.
      </p>
      <h2>What stays on this device</h2>
      <p>
        Rigs, targets, sites and sessions stay in this browser. The offline
        download contains the public workspace and its assets. It excludes
        personalised links, location coordinates and uploaded images. Removing
        the download keeps your saved setups.
      </p>
      <p>
        Refresh while connected for the latest tools and presets. Clearing site
        data removes both the download and your local saves. Browsers can also
        reclaim storage when space runs low.
      </p>
    </main>
  );
}
