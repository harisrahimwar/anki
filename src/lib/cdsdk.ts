// CelcomDigi SDK (loaded by the <script> tag in index.html as window.cdsdk)
type CdsdkUserInfo = {
  idNumber?: string;
};

type Cdsdk = {
  getUserInfo?: () => Promise<CdsdkUserInfo>;
};

export type MsisdnStatus =
  | { state: "loading" }
  | { state: "captured"; msisdn: string }
  | { state: "unavailable"; reason: string };

// Asks the CDSDK for the signed-in customer's number (MSISDN).
// The SDK only exists inside the CelcomDigi app, so a normal browser gets "unavailable".
export async function captureMsisdn(): Promise<MsisdnStatus> {
  const getUserInfo = (window as Window & { cdsdk?: Cdsdk }).cdsdk?.getUserInfo;
  if (!getUserInfo) {
    return { state: "unavailable", reason: "CDSDK not found, open inside the CelcomDigi app" };
  }

  try {
    const info = await getUserInfo();
    console.info("[cdsdk] getUserInfo:", info);
    const msisdn = info?.idNumber?.trim();
    if (!msisdn) {
      return { state: "unavailable", reason: "getUserInfo returned no idNumber" };
    }
    return { state: "captured", msisdn };
  } catch (error) {
    console.error("[cdsdk] getUserInfo failed:", error);
    return {
      state: "unavailable",
      reason: error instanceof Error ? error.message : "getUserInfo failed",
    };
  }
}
