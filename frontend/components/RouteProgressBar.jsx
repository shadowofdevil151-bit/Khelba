"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";

export default function RouteProgressBar() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const barRef = useRef(null);
  const animationRef = useRef(null);
  const isNavigatingRef = useRef(false);
  const previousPathRef = useRef(pathname);
  const previousSearchRef = useRef(searchParams.toString());

  useEffect(() => {
    const currentFull = `${pathname}?${searchParams.toString()}`;
    const previousFull = `${previousPathRef.current}?${previousSearchRef.current}`;
    
    // Route actually changed — complete the bar
    if (currentFull !== previousFull && isNavigatingRef.current) {
      if (barRef.current) {
        barRef.current.style.width = "100%";
        barRef.current.style.opacity = "1";
      }
      
      const timeout = setTimeout(() => {
        if (barRef.current) {
          barRef.current.style.opacity = "0";
          setTimeout(() => {
            if (barRef.current) {
              barRef.current.style.width = "0%";
            }
            isNavigatingRef.current = false;
          }, 200);
        }
      }, 150);
      
      previousPathRef.current = pathname;
      previousSearchRef.current = searchParams.toString();
      return () => clearTimeout(timeout);
    }
    
    previousPathRef.current = pathname;
    previousSearchRef.current = searchParams.toString();
  }, [pathname, searchParams]);

  useEffect(() => {
    const handleClick = (event) => {
      const target = event.target;
      const anchor = target.closest("a");
      
      if (!anchor) return;
      
      const href = anchor.getAttribute("href");
      if (!href || href.startsWith("http") || href.startsWith("mailto:") || href.startsWith("#")) {
        return;
      }
      
      // 🔥 KEY FIX: Check if clicking the SAME page
      const currentPath = window.location.pathname;
      const targetPath = href.split("?")[0]; // Remove query params
      
      if (targetPath === currentPath) {
        return; // Don't show bar for same page
      }
      
      // Different page — start the bar
      if (barRef.current && !isNavigatingRef.current) {
        isNavigatingRef.current = true;
        barRef.current.style.width = "0%";
        barRef.current.style.opacity = "1";
        
        if (animationRef.current) cancelAnimationFrame(animationRef.current);
        
        const startTime = performance.now();
        const duration = 400;
        
        const animate = (currentTime) => {
          const elapsed = currentTime - startTime;
          const progress = Math.min(elapsed / duration, 1);
          const eased = 1 - Math.pow(1 - progress, 3);
          const width = eased * 85;
          
          if (barRef.current && isNavigatingRef.current) {
            barRef.current.style.width = `${width}%`;
          }
          
          if (progress < 1 && isNavigatingRef.current) {
            animationRef.current = requestAnimationFrame(animate);
          }
        };
        
        animationRef.current = requestAnimationFrame(animate);
      }
    };
    
    document.addEventListener("click", handleClick, { capture: true });
    
    return () => {
      document.removeEventListener("click", handleClick, { capture: true });
      if (animationRef.current) cancelAnimationFrame(animationRef.current);
    };
  }, []);

  return (
    <div 
      className="fixed left-0 top-0 z-[200] h-[3px] w-full pointer-events-none"
      aria-hidden="true"
    >
      <div 
        ref={barRef}
        className="h-full bg-gradient-to-r from-sky-400 via-indigo-500 to-violet-500 shadow-[0_0_12px_rgba(99,102,241,0.6)] transition-[opacity] duration-200 ease-out"
        style={{ width: "0%", opacity: 0 }}
      />
    </div>
  );
}