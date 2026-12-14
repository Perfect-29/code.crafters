"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { X } from "lucide-react";

const SESSION_KEY = "code-crafters-welcome-seen";

export default function WelcomeIntro({ replayKey }: { replayKey: number }) {
  const [visible, setVisible] = useState(false);
  const previousOverflow = useRef("");

  useEffect(() => {
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let alreadySeen = false;
    try {
      alreadySeen = sessionStorage.getItem(SESSION_KEY) === "true";
    } catch {
      alreadySeen = false;
    }

    if (replayKey === 0 && alreadySeen) return;

    try {
      sessionStorage.setItem(SESSION_KEY, "true");
    } catch {
      // The intro remains dismissible if browser storage is unavailable.
    }

    previousOverflow.current = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const activation = window.setTimeout(() => setVisible(true), 0);
    const timer = window.setTimeout(() => {
      document.body.style.overflow = previousOverflow.current;
      setVisible(false);
    }, reducedMotion ? 700 : 2100);

    return () => {
      window.clearTimeout(activation);
      window.clearTimeout(timer);
      document.body.style.overflow = previousOverflow.current;
    };
  }, [replayKey]);

  function skip() {
    document.body.style.overflow = previousOverflow.current;
    setVisible(false);
  }

  if (!visible) return null;

  return (
    <div className="welcome-intro" role="dialog" aria-modal="true" aria-label="Welcome to Code Crafters">
      <div className="intro-light-trail" />
      <div className="intro-reflection" />
      <div className="intro-content">
        <div className="intro-logo-shell">
          <Image
            className="intro-logo"
            src="/images/code-crafters-intro-logo.png"
            alt="CODE.CRAFTERS"
            width={2048}
            height={682}
            sizes="(max-width: 700px) 92vw, min(1180px, 82vw)"
            priority
          />
          <span className="intro-logo-sweep" />
        </div>
      </div>
      <button className="intro-skip" type="button" onClick={skip}>
        Skip intro <X size={12} />
      </button>
    </div>
  );
}
