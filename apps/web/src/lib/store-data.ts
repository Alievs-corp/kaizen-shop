import type { ActivityEventDetail, Branch, StoreSettings } from "@/lib/api/types";
import { siteUrl } from "@/lib/env";
import { pageUrl } from "@/lib/seo";

const organizationId = `${siteUrl}/#organization`;

export function socialProfiles(settings: StoreSettings): string[] {
  return [
    settings.instagramUrl,
    settings.tiktokUrl,
    settings.youtubeUrl,
    settings.telegramUrl,
    settings.whatsappUrl,
  ].filter(Boolean);
}

function organization(settings: StoreSettings) {
  const profiles = socialProfiles(settings);
  return {
    "@type": "Organization",
    "@id": organizationId,
    name: "Kaizen Shop",
    url: pageUrl("az", "/"),
    logo: new URL("/icon.svg", siteUrl).href,
    ...(settings.phone && { telephone: settings.phone }),
    ...(settings.email && { email: settings.email }),
    ...(settings.address && { address: settings.address }),
    ...(profiles.length > 0 && { sameAs: profiles }),
  };
}

export function siteJsonLd(settings: StoreSettings, locale: string) {
  return {
    "@context": "https://schema.org",
    "@graph": [
      organization(settings),
      {
        "@type": "WebSite",
        "@id": `${siteUrl}/#website`,
        name: "Kaizen Shop",
        url: pageUrl(locale, "/"),
        inLanguage: locale,
        publisher: { "@id": organizationId },
      },
    ],
  };
}

export function branchesJsonLd(branches: readonly Branch[], settings: StoreSettings, locale: string) {
  return {
    "@context": "https://schema.org",
    "@graph": [
      organization(settings),
      ...branches.map((branch) => ({
        "@type": "Store",
        "@id": `${siteUrl}/#branch-${branch.id}`,
        name: branch.name,
        url: pageUrl(locale, "/branches"),
        parentOrganization: { "@id": organizationId },
        address: {
          "@type": "PostalAddress",
          ...(branch.address && { streetAddress: branch.address }),
          addressLocality: branch.city,
          addressCountry: "AZ",
        },
        geo: { "@type": "GeoCoordinates", latitude: branch.latitude, longitude: branch.longitude },
        ...(branch.phone && { telephone: branch.phone }),
      })),
    ],
  };
}

export function eventJsonLd({ event, description }: ActivityEventDetail, locale: string) {
  const about = event.summary || description;
  return {
    "@context": "https://schema.org",
    "@type": "Event",
    name: event.title,
    url: pageUrl(locale, `/activity/events/${event.slug}`),
    startDate: event.startsAt,
    endDate: event.endsAt,
    eventStatus: `https://schema.org/${event.registration === "CANCELLED" ? "EventCancelled" : "EventScheduled"}`,
    location: { "@type": "Place", name: event.place, address: event.place },
    organizer: { "@type": "Organization", "@id": organizationId, name: "Kaizen Shop", url: pageUrl("az", "/") },
    ...(about && { description: about }),
    ...(event.imageUrl && { image: new URL(event.imageUrl, siteUrl).href }),
    ...(event.capacity !== null && { maximumAttendeeCapacity: event.capacity }),
    ...(event.remaining !== null && { remainingAttendeeCapacity: event.remaining }),
  };
}

export function directionsUrl(branch: Pick<Branch, "latitude" | "longitude">): string {
  return `https://www.google.com/maps/dir/?api=1&destination=${branch.latitude},${branch.longitude}`;
}

export function branchAddress(branch: Pick<Branch, "address" | "city">): string {
  return [branch.address, branch.city].filter(Boolean).join(", ");
}
