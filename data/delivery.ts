/**
 * Delivery zones. Hyderabad: 500001–500100 plus `extraHyderabadPincodes`.
 * Nizamabad pincodes are served only by the Nizamabad branch.
 * `pincodeBranch` maps a pincode to a branch id when coordinates are not set.
 */

export const hyderabadRange = { from: 500001, to: 500100 };

/** Extra Hyderabad-area pincodes outside 500001–500100. */
export const extraHyderabadPincodes: string[] = [];

export const nizamabadPincodes: string[] = [
  "503001", "503002", "503003", "503175", "503185", "503186", "503187", "503188",
];

/** Pincode → branch id. Anything not listed falls back to `defaultHyderabadBranch`. */
export const pincodeBranch: Record<string, string> = {
  // Barkas / Chandrayangutta / Falaknuma
  "500005": "barkas",
  "500053": "barkas",
  "500002": "barkas",
  // Santoshnagar / Champapet / Saidabad
  "500059": "santoshnagar",
  "500079": "santoshnagar",
  "500060": "santoshnagar",
  "500036": "santoshnagar",
  // Moinbagh / Yakutpura
  "500023": "moinbagh",
  "500024": "moinbagh",
  // Tappachabutra / Asif Nagar / Mehdipatnam
  "500028": "tappachabutra",
  "500006": "tappachabutra",
  "500067": "tappachabutra",
  "500012": "tappachabutra",
  // Attapur / Rajendranagar / Tolichowki
  "500048": "attapur",
  "500030": "attapur",
  "500008": "attapur",
  "500052": "attapur",
  // Mumtazbagh / Old city central
  "500064": "mumtazbagh",
  "500065": "mumtazbagh",
};

export const defaultHyderabadBranch = "barkas";
export const nizamabadBranch = "nizamabad";
