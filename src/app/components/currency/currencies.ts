// ISO 4217 codes of the currencies in use (2026), each with its icon in public/currencies
const CODES = `
  AED AFN ALL AMD AOA ARS AUD AWG AZN BAM BBD BDT BHD BIF BMD BND BOB BRL BSD BTN BWP BYN
  BZD CAD CDF CHF CLP CNY COP CRC CUP CVE CZK DJF DKK DOP DZD EGP ERN ETB EUR FJD FKP GBP
  GEL GHS GIP GMD GNF GTQ GYD HKD HNL HTG HUF IDR ILS INR IQD IRR ISK JMD JOD JPY KES KGS
  KHR KMF KPW KRW KWD KYD KZT LAK LBP LKR LRD LSL LYD MAD MDL MGA MKD MMK MNT MOP MRU MUR
  MVR MWK MXN MYR MZN NAD NGN NIO NOK NPR NZD OMR PAB PEN PGK PHP PKR PLN PYG QAR RON RSD
  RUB RWF SAR SBD SCR SDG SEK SGD SHP SLE SOS SRD SSP STN SVC SYP SZL THB TJS TMT TND TOP
  TRY TTD TWD TZS UAH UGX USD UYU UZS VED VES VND VUV WST XAF XCD XCG XOF XPF YER ZAR ZMW
  ZWG
`;

const readCodes = () => CODES.trim().split(/\s+/);

// PURE: left out of the apps that don't use it
export const CURRENCY_CODES: readonly string[] = /* @__PURE__ */ readCodes();

// Recent currencies that some browsers don't know yet
const RECENT: Record<string, { en: string; fr: string }> = {
  SLE: { en: 'Sierra Leonean leone', fr: 'Leone sierra-léonais' },
  VED: { en: 'Venezuelan digital bolívar', fr: 'Bolivar numérique vénézuélien' },
  XCG: { en: 'Caribbean guilder', fr: 'Florin caribéen' },
  ZWG: { en: 'Zimbabwean gold', fr: 'Or zimbabwéen' },
};

// Name of a currency in a language: currencyName('tnd', 'fr') is "Dinar tunisien". Unknown
// codes are returned in capitals
export function currencyName(code: string, language: string): string {
  const currency = code.toUpperCase();
  if (!/^[A-Z]{3}$/.test(currency)) return currency;
  const name = new Intl.DisplayNames([language], { type: 'currency' }).of(currency) ?? currency;
  if (name === currency) return RECENT[currency]?.[language === 'fr' ? 'fr' : 'en'] ?? currency;
  return name[0].toLocaleUpperCase(language) + name.slice(1);
}

// Every currency with its name, sorted by name: options of a select.
// label: what a search looks into, the name and the code
export function currencyOptions(language: string): { code: string; name: string; label: string }[] {
  return CURRENCY_CODES.map((code) => {
    const name = currencyName(code, language);
    return { code, name, label: `${name} ${code}` };
  }).sort((a, b) => a.name.localeCompare(b.name, language));
}
