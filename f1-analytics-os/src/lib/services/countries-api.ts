// ============================================
// F1 ANALYTICS OS — REST COUNTRIES API
// ============================================
// Enriches fan geography with
// real country data: flags, population, region.

import { z } from "zod";

const BASE_URL = "https://api.restcountries.com/countries/v5";
const FIELDS = "names.common,codes.alpha_2,flag.emoji,flag.svg,population,region,subregion,capitals,currencies,languages";
const countryResponse = z.object({
  data: z.object({
    objects: z.array(z.object({
      names: z.object({ common: z.string() }),
      codes: z.object({ alpha_2: z.string() }),
      flag: z.object({ emoji: z.string().optional(), svg: z.string().optional() }).optional(),
      population: z.number().nullish(),
      region: z.string().nullish(),
      subregion: z.string().nullish(),
      capitals: z.array(z.string()).nullish(),
      currencies: z.record(z.string(), z.unknown()).nullish(),
      languages: z.array(z.object({ name: z.string().optional() })).nullish(),
    })),
    meta: z.object({ more: z.boolean() }),
  }),
});

export interface CountryData {
  name: string;
  code: string;
  flag: string;
  flagEmoji: string;
  population: number;
  region: string;
  subregion: string;
  capital: string;
  currencies: string[];
  languages: string[];
  source?: "rest-countries" | "reference";
}

// Countries with significant F1 fan bases
const F1_COUNTRIES = [
  "United Kingdom", "Italy", "Germany", "France", "Spain",
  "Netherlands", "Brazil", "United States", "Japan", "Australia",
  "Mexico", "Canada", "India", "China", "Saudi Arabia",
  "United Arab Emirates", "Singapore", "Austria", "Belgium",
  "Hungary", "Monaco", "Qatar", "Bahrain", "Argentina",
];

async function fetchCountries(key: string, offset = 0, name?: string) {
  const query = new URLSearchParams({ response_fields: FIELDS, limit: "100", offset: String(offset) });
  const path = name ? "/names.common" : "";
  if (name) query.set("q", name);

  const response = await fetch(`${BASE_URL}${path}?${query}`, {
    headers: { Authorization: `Bearer ${key}` },
    signal: AbortSignal.timeout(6000),
    next: { revalidate: 604800 },
  });
  if (!response.ok) throw new Error(`REST Countries returned HTTP ${response.status}`);

  const { data } = countryResponse.parse(await response.json());
  const countries: CountryData[] = data.objects.map((country) => ({
    name: country.names.common,
    code: country.codes.alpha_2,
    flag: country.flag?.svg ?? "",
    flagEmoji: country.flag?.emoji ?? "",
    population: country.population ?? 0,
    region: country.region ?? "",
    subregion: country.subregion ?? "",
    capital: country.capitals?.[0] ?? "",
    currencies: Object.keys(country.currencies ?? {}),
    languages: country.languages?.flatMap((language) => language.name ? [language.name] : []) ?? [],
    source: "rest-countries",
  }));
  return { countries, more: data.meta.more };
}

export async function fetchF1CountryData(): Promise<CountryData[]> {
  const key = process.env.REST_COUNTRIES_API_KEY?.trim();
  if (!key) return getFallbackCountries();

  try {
    const markets = new Set(F1_COUNTRIES.map((name) => name.toLowerCase()));
    const countries: CountryData[] = [];
    for (let offset = 0; offset < 300; offset += 100) {
      const page = await fetchCountries(key, offset);
      countries.push(...page.countries.filter((country) => markets.has(country.name.toLowerCase())));
      if (!page.more) break;
    }
    return countries.length ? countries : getFallbackCountries();
  } catch {
    console.warn("REST Countries unavailable. Serving reference data.");
    return getFallbackCountries();
  }
}

export async function fetchCountryByName(name: string): Promise<CountryData | null> {
  const key = process.env.REST_COUNTRIES_API_KEY?.trim();
  if (key) {
    try {
      const { countries } = await fetchCountries(key, 0, name);
      if (countries.length) return countries[0];
    } catch {
      console.warn("REST Countries lookup unavailable.");
    }
  }
  return getFallbackCountries().find((country) => country.name.toLowerCase() === name.toLowerCase()) ?? null;
}

/**
 * Enrich fan geography data with real country info.
 */
export function enrichFanGeography(
  countries: CountryData[],
  fanGeo: Array<{ country: string; fans: number; growth: number }>
): Array<{ country: string; fans: number; growth: number; flag: string; population: number; region: string; fanPenetration: number }> {
  return fanGeo.map((fg) => {
    const countryData = countries.find((c) =>
      c.name.toLowerCase() === fg.country.toLowerCase() ||
      c.code.toLowerCase() === fg.country.toLowerCase()
    );
    const population = countryData?.population || 50_000_000;
    return {
      ...fg,
      flag: countryData?.flagEmoji || "🏁",
      population,
      region: countryData?.region || "Unknown",
      fanPenetration: parseFloat(((fg.fans / population) * 100).toFixed(3)),
    };
  });
}

function getFallbackCountries(): CountryData[] {
  const countries: CountryData[] = [
    { name: "United Kingdom", code: "GB", flag: "", flagEmoji: "🇬🇧", population: 67_886_011, region: "Europe", subregion: "Northern Europe", capital: "London", currencies: ["GBP"], languages: ["English"] },
    { name: "Italy", code: "IT", flag: "", flagEmoji: "🇮🇹", population: 60_461_826, region: "Europe", subregion: "Southern Europe", capital: "Rome", currencies: ["EUR"], languages: ["Italian"] },
    { name: "United States", code: "US", flag: "", flagEmoji: "🇺🇸", population: 331_002_651, region: "Americas", subregion: "North America", capital: "Washington, D.C.", currencies: ["USD"], languages: ["English"] },
    { name: "Brazil", code: "BR", flag: "", flagEmoji: "🇧🇷", population: 212_559_417, region: "Americas", subregion: "South America", capital: "Brasília", currencies: ["BRL"], languages: ["Portuguese"] },
    { name: "Japan", code: "JP", flag: "", flagEmoji: "🇯🇵", population: 126_476_461, region: "Asia", subregion: "Eastern Asia", capital: "Tokyo", currencies: ["JPY"], languages: ["Japanese"] },
    { name: "India", code: "IN", flag: "", flagEmoji: "🇮🇳", population: 1_380_004_385, region: "Asia", subregion: "Southern Asia", capital: "New Delhi", currencies: ["INR"], languages: ["Hindi", "English"] },
    { name: "Australia", code: "AU", flag: "", flagEmoji: "🇦🇺", population: 25_499_884, region: "Oceania", subregion: "Australia and New Zealand", capital: "Canberra", currencies: ["AUD"], languages: ["English"] },
    { name: "Netherlands", code: "NL", flag: "", flagEmoji: "🇳🇱", population: 17_134_872, region: "Europe", subregion: "Western Europe", capital: "Amsterdam", currencies: ["EUR"], languages: ["Dutch"] },
    { name: "Mexico", code: "MX", flag: "", flagEmoji: "🇲🇽", population: 128_932_753, region: "Americas", subregion: "North America", capital: "Mexico City", currencies: ["MXN"], languages: ["Spanish"] },
    { name: "Germany", code: "DE", flag: "", flagEmoji: "🇩🇪", population: 83_783_942, region: "Europe", subregion: "Western Europe", capital: "Berlin", currencies: ["EUR"], languages: ["German"] },
  ];
  return countries.map((country) => ({ ...country, source: "reference" }));
}
