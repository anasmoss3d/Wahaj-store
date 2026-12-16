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
      className="border-b border-[#E8E2D8] bg-[#F7F4EE] px-4 py-6 sm:px-6 sm:py-8 lg:px-12"
      aria-label={isArabic ? "كارت ولاء وهج" : "Wahaj Loyalty Card"}
    >
      <div className="mx-auto max-w-2xl">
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
