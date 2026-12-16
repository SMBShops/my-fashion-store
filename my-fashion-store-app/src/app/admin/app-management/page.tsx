"use client";

import { useEffect, useState } from "react";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{
    outcome: "accepted" | "dismissed";
    platform: string;
  }>;
}

export default function AppManagementPage() {
  const [installEvent, setInstallEvent] =
    useState<BeforeInstallPromptEvent | null>(null);

  const [isInstalled, setIsInstalled] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    const checkInstalled = () => {
      const standalone =
        window.matchMedia("(display-mode: standalone)").matches ||
        (window.navigator as Navigator & { standalone?: boolean })
          .standalone === true;

      setIsInstalled(standalone);
    };

    checkInstalled();

    const handleBeforeInstall = (event: Event) => {
      event.preventDefault();
      setInstallEvent(event as BeforeInstallPromptEvent);
    };

    const handleInstalled = () => {
      setIsInstalled(true);
      setInstallEvent(null);
      setMessage("SMB Shops সফলভাবে Install হয়েছে!");
    };

    window.addEventListener("beforeinstallprompt", handleBeforeInstall);
    window.addEventListener("appinstalled", handleInstalled);

    return () => {
      window.removeEventListener("beforeinstallprompt", handleBeforeInstall);
      window.removeEventListener("appinstalled", handleInstalled);
    };
  }, []);

  async function installApp() {
    if (isInstalled) {
      setMessage("SMB Shops ইতোমধ্যে Installed Mode-এ চালু আছে।");
      return;
    }

    if (!installEvent) {
      setMessage(
        "Chrome Menu (⋮) থেকে Install page as app নির্বাচন করো। Android-এ Install app অথবা Add to Home Screen নির্বাচন করো।"
      );
      return;
    }

    try {
      await installEvent.prompt();
      const choice = await installEvent.userChoice;

      setMessage(
        choice.outcome === "accepted"
          ? "Install করার অনুরোধ গ্রহণ করা হয়েছে।"
          : "Install বাতিল করা হয়েছে।"
      );

      setInstallEvent(null);
    } catch {
      setMessage("Install করা যায়নি। Browser Menu থেকে চেষ্টা করো।");
    }
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-[#49382c]">
          App Management
        </h1>
        <p className="mt-1 text-sm text-gray-600">
          SMB Shops App Install এবং পরিচালনা করো।
        </p>
      </div>

      <div className="rounded-2xl border border-[#eadbc9] bg-white p-6 shadow-sm">
        <div className="flex flex-col items-center text-center">
          <div className="flex h-24 w-24 items-center justify-center rounded-3xl bg-[#f8f0e7] text-5xl">
            🛍️
          </div>

          <h2 className="mt-4 text-2xl font-extrabold text-[#49382c]">
            SMB Shops
          </h2>

          <p className="mt-2 text-sm text-gray-500">
            Your Style, Your Choice.
          </p>

          <div className="mt-5">
            {isInstalled ? (
              <span className="rounded-full bg-green-100 px-5 py-2 text-sm font-bold text-green-700">
                ✓ App Running in Installed Mode
              </span>
            ) : (
              <span className="rounded-full bg-orange-100 px-5 py-2 text-sm font-bold text-orange-700">
                Ready to Install
              </span>
            )}
          </div>

          <button
            onClick={installApp}
            disabled={isInstalled}
            className="mt-6 w-full max-w-sm rounded-xl bg-[#49382c] px-6 py-4 text-base font-bold text-white shadow-md transition hover:bg-[#75553e] disabled:cursor-not-allowed disabled:bg-green-700"
          >
            {isInstalled
              ? "✓ SMB Shops Running"
              : "📲 Install SMB Shops App"}
          </button>

          {message && (
            <p className="mt-4 max-w-lg rounded-lg bg-blue-50 p-3 text-sm text-blue-800">
              {message}
            </p>
          )}
        </div>
      </div>

      <div className="rounded-2xl border border-[#eadbc9] bg-white p-5 shadow-sm">
        <h3 className="text-lg font-bold text-[#49382c]">
          Installation Guide
        </h3>

        <div className="mt-4 space-y-5 text-sm text-gray-600">
          <div>
            <p className="font-bold text-[#49382c]">
              💻 Windows / Desktop
            </p>
            <p className="mt-1">
              Chrome Menu (⋮) থেকে Cast, save and share অথবা
              Install page as app নির্বাচন করে Install করো।
            </p>
          </div>

          <div>
            <p className="font-bold text-[#49382c]">
              📱 Android Mobile
            </p>
            <p className="mt-1">
              Chrome-এ SMB Shops Website খুলে Menu (⋮) থেকে
              Install app অথবা Add to Home Screen নির্বাচন করো।
            </p>
          </div>

          <div>
            <p className="font-bold text-[#49382c]">
              🍎 iPhone / iPad
            </p>
            <p className="mt-1">
              Safari-তে SMB Shops Website খুলে Share বাটন থেকে
              Add to Home Screen নির্বাচন করো।
            </p>
          </div>
        </div>
      </div>

      <div className="rounded-xl bg-[#f1e5d7] p-4 text-sm text-[#49382c]">
        <strong>Note:</strong> SMB Shops একটি Progressive Web App (PWA)।
        Install করার জন্য HTTPS Live Website অথবা Localhost ব্যবহার করতে হবে।
        মোবাইলে Install করার জন্য Live Website প্রয়োজন।
      </div>
    </div>
  );
}