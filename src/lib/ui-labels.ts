import type { Dict } from "./i18n/de";
import type { SearchBarLabels } from "@/components/search-bar";

export function searchLabels(t: Dict): SearchBarLabels {
  const s = t.search;
  return {
    place: s.place,
    placeAll: s.placeAll,
    radius: s.radius,
    date: s.date,
    category: s.category,
    allCategories: s.allCategories,
    guests: s.guests,
    price: s.price,
    priceAll: s.priceAll,
    priceFree: s.priceFree,
    pricePaid: s.pricePaid,
    submit: s.submit,
    useLocation: s.useLocation,
    locating: s.locating,
    locationDenied: s.locationDenied,
    myLocation: s.myLocation,
  };
}
