import { LoyaltyCard } from "@/components/storefront/loyalty-card";
import { getCurrentUser } from "@/lib/auth";
import type { Locale } from "@/lib/dictionary";
import {
  buildLoyaltyView,
  getLoyaltySettings,
  getOrCreateCustomerLoyaltyCard
} from "@/lib/loyalty";

export async function LoyaltySection({ locale }: { locale: Locale }) {
  const [settings, user] = await Promise.all([getLoyaltySettings(), getCurrentUser()]);
  if (!settings.enabled) return null;

  const isArabic = locale === "ar";
  const card = user
    ? await getOrCreateCustomerLoyaltyCard(user.id, settings)
    : buildLoyaltyView(null, settings);

  return (
    <section
      id="loyalty"
      className="bg-[#F7F4EE] px-4 py-10 sm:px-6 sm:py-12 lg:px-12"
      aria-labelledby="loyalty-section-heading"
    >
      <div className="mx-auto max-w-2xl">
        <div className="mb-5 text-center">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#B85A2D]">
            {isArabic ? "نادي وهج" : "WAHAJ LOYALTY"}
          </p>
          <h2
            id="loyalty-section-heading"
            className="font-editorial mt-1.5 text-2xl sm:text-3xl font-black text-[#1C1917]"
          >
            {isArabic ? "كارتك الخاص مع وهج" : "Your Wahaj Loyalty Card"}
          </h2>
        </div>

        <LoyaltyCard
          locale={locale}
          settings={settings}
          card={card}
          isGuest={!user}
          customerName={user?.name}
          compact
        />
      </div>
    </section>
  );
}
