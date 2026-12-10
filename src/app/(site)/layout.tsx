import { Suspense } from "react";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { TabBar } from "@/components/tab-bar";
import { VisitBeacon } from "@/components/visit-beacon";
import { LegalUpdateNotice } from "@/components/legal-update-notice";
import { getDict } from "@/lib/i18n";

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const { t } = await getDict();
  return (
    <>
      <SiteHeader />
      <LegalUpdateNotice />
      <main id="inhalt" className="pb-20 lg:pb-0">
        {children}
      </main>
      <SiteFooter />
      <Suspense>
        <TabBar
          labels={{ discover: t.nav.mDiscover, calendar: t.nav.mCalendar, map: t.nav.mMap, reservations: t.nav.mReservations, profile: t.nav.mProfile }}
        />
      </Suspense>
      <VisitBeacon />
    </>
  );
}
