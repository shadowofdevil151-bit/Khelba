 "use client ";
import { useEffect, useState, Suspense } from  "react ";
import Sidebar from  "./Sidebar ";
import MobileNav from  "./MobileNav ";
// REMOVED: import Protected from  "./Protected ";
import { NotificationProvider } from  "@/contexts/NotificationProvider ";
import { AnalyticsProvider } from  "@/contexts/AnalyticsProvider ";
import RouteProgressBar from  "./RouteProgressBar ";
import AuthGateModal from  "./AuthGateModal "; // NEW

export default function AppShell({ children }) {
  const [sidebarExpanded, setSidebarExpanded] = useState(false);
  
  useEffect(() = > {
    if (typeof window ===  "undefined ") return undefined;
    const mq = window.matchMedia( "(min-width: 1024px) ");
    const sync = () = > {
      if (!mq.matches) setSidebarExpanded(false);
    };
    sync();
    if (mq.addEventListener) mq.addEventListener( "change ", sync);
    else mq.addListener(sync);
    return () = > {
      if (mq.removeEventListener) mq.removeEventListener( "change ", sync);
      else mq.removeListener(sync);
    };
  }, []);

  return (
    // REMOVED  <Protected > WRAPPER
    <NotificationProvider >
      <AnalyticsProvider >
        {/* ✅ FIX: Wrap RouteProgressBar in Suspense to handle useSearchParams() safely */}
        <Suspense fallback={null}>
          <RouteProgressBar />
        </Suspense>
        
        <MobileNav / >
        <Sidebar
          expanded={sidebarExpanded}
          onExpandedChange={setSidebarExpanded}
        / >
        <main
          className={`app-main min-h-screen transition-[padding] duration-300 ${sidebarExpanded ?  "md:pl-[320px] " :  "md:pl-[135px] "}`}
        >
          <div className= "mx-auto px-4 py-6 sm:px-6 lg:px-8 " >
            {children}
          </div >
        </main >
        
        {/* NEW: Global Auth Gate Modal */}
        <AuthGateModal / >
      </AnalyticsProvider >
    </NotificationProvider >
  );
}