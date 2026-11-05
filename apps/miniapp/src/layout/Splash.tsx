import { shouldShowSplash, SPLASH_SESSION_KEY, type CityId } from "@vkidon/domain";
import { useEffect, useState } from "react";
import { cityLogos } from "../brand";
import { usePreferences } from "../preferences";

function reducedMotion(): boolean {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function splashSeen(): boolean {
  try {
    return sessionStorage.getItem(SPLASH_SESSION_KEY) === "1";
  } catch {
    return true;
  }
}

function markSplashSeen(): void {
  try {
    sessionStorage.setItem(SPLASH_SESSION_KEY, "1");
  } catch {
    /* session storage can be blocked; the splash still ends */
  }
}

export function Splash() {
  const cityId = usePreferences((state) => state.cityId);
  const [decision] = useState<"show" | "off">(() =>
    shouldShowSplash({ seen: splashSeen(), reducedMotion: reducedMotion() }) ? "show" : "off",
  );
  const [phase, setPhase] = useState<"show" | "leave" | "off">(decision);

  useEffect(() => {
    if (decision === "off") {
      document.documentElement.dataset.splash = "done";
      return;
    }
    markSplashSeen();
    const leaveTimer = window.setTimeout(() => setPhase("leave"), 980);
    const hideTimer = window.setTimeout(() => {
      setPhase("off");
      document.documentElement.dataset.splash = "done";
    }, 1220);
    return () => {
      window.clearTimeout(leaveTimer);
      window.clearTimeout(hideTimer);
    };
  }, [decision]);

  if (phase === "off") return null;
  return <SplashView cityId={cityId} leaving={phase === "leave"} />;
}

function SplashView({ cityId, leaving }: { cityId: CityId; leaving: boolean }) {
  return (
    <div className={leaving ? "vk-splash is-leave" : "vk-splash"} aria-hidden="true">
      <img className="vk-splash-mark" src={cityLogos[cityId]} alt="" width={112} height={112} />
      <div className="vk-splash-name">VKIDON</div>
    </div>
  );
}
