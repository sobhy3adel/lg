export interface TeacherProfile {
  id: string;
  fullName: string;
  username: string;
  expiresAt: number;
}

export interface TeacherSession {
  token: string;
  teacher: TeacherProfile;
}

export interface OfflineLicensePayload {
  bundleId: string;
  username: string;
  fullName: string;
  issuedAt: number;
  expiresAt: number;
  durationDays: number;
  appLogoSrc?: string;
  pptLogoSrc?: string;
}

export interface OfflinePassBridge {
  license: OfflineLicensePayload;
  actKey: string;
}

declare global {
  interface Window {
    __PPT_OFFLINE_PASS__?: OfflinePassBridge;
  }
}
