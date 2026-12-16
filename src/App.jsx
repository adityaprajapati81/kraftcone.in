import { lazy, Suspense, useEffect } from "react";
import { Navbar } from "./components/Navbar";
import { SubNav } from "./components/SubNav";
import { Hero } from "./components/Hero";
import { Ticker } from "./components/Ticker";
import { AboutProcess } from "./components/AboutProcess";
import { Services } from "./components/Services";
import { Portfolio } from "./components/Portfolio";
import { Blogs } from "./components/Blogs";
import { Contact } from "./components/Contact";
import { Footer } from "./components/Footer";
import { DustCursor } from "./components/DustCursor";
import { DigitalMarketing } from "./pages/DigitalMarketing";
import { ContactUs, CONTACT_PAGE } from "./pages/ContactUs";
import { DIGITAL_MARKETING_DATA } from "./data/siteData";
import { usePath } from "./router";
import { BASE_PATH as WORK_SCHEDULER_PATH } from "./work-scheduler/config";

// The Work Scheduler is loaded only when someone opens /work-scheduler,
// so the rest of the website stays just as fast.
const WorkSchedulerApp = lazy(() => import("./work-scheduler/WorkSchedulerApp"));
const WORK_SCHEDULER_TITLE = "Work Scheduler · Kraftcone";

function isWorkSchedulerPath(path) {
  return path === WORK_SCHEDULER_PATH || path.startsWith(WORK_SCHEDULER_PATH + "/");
}

const DM_SUBNAV_IDS = DIGITAL_MARKETING_DATA.subNav.map((link) => link.id);
const CU_SUBNAV_IDS = CONTACT_PAGE.subNav.map((link) => link.id);
const HOME_TITLE = "Kraftcone · Digital Solutions";

function HomePage() {
  return (
    <main>
      <Hero />
      <Ticker />
      <AboutProcess />
      <Services />
      <Portfolio />
      <Blogs />
      <Contact />
    </main>
  );
}

export function App() {
  const path = usePath();
  const isWorkScheduler = isWorkSchedulerPath(path);
  const isDigitalMarketing = path === DIGITAL_MARKETING_DATA.path;
  const isContact = path === CONTACT_PAGE.path || path === "/contact";
  const isHome = !isDigitalMarketing && !isContact;
  const page = isContact ? CONTACT_PAGE : isDigitalMarketing ? DIGITAL_MARKETING_DATA : null;

  useEffect(() => {
    document.title = isWorkScheduler ? WORK_SCHEDULER_TITLE : page ? page.pageTitle : HOME_TITLE;
  }, [page, isWorkScheduler]);

  // Work Scheduler: its own pages, with its own sidebar (no website header and footer)
  if (isWorkScheduler) {
    return (
      <Suspense fallback={null}>
        <WorkSchedulerApp />
      </Suspense>
    );
  }

  return (
    <>
      {/* key forces a fresh header (scroll observers) when the page changes */}
      <Navbar key={path} isHome={isHome} progressStartId={isHome ? "about" : page.subNavRevealId} />
      {isHome ? (
        <SubNav key="home-subnav" />
      ) : (
        <SubNav
          key={`${page.path}-subnav`}
          links={page.subNav}
          ids={isContact ? CU_SUBNAV_IDS : DM_SUBNAV_IDS}
          revealId={page.subNavRevealId}
        />
      )}

      {isContact ? <ContactUs /> : isDigitalMarketing ? <DigitalMarketing /> : <HomePage />}

      <Footer isHome={isHome} />
      <DustCursor />
    </>
  );
}

export default App;
