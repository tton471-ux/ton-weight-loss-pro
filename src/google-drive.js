// OAuth Client ID is public app configuration, not a secret.
const CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID || "731089900311-2o1uchfbra79o8oimoit3vu23ndslv5e.apps.googleusercontent.com";
const SCOPE = "openid email profile https://www.googleapis.com/auth/drive.appdata";
const FILE_NAME = "ton-weight-loss-pro-backup.json";
let tokenClient;
let accessToken = null;

function loadGis() {
  return new Promise((resolve, reject) => {
    if (window.google?.accounts?.oauth2) return resolve();
    const existing = document.querySelector('script[data-google-gis]');
    if (existing) {
      existing.addEventListener("load", resolve, { once: true });
      existing.addEventListener("error", reject, { once: true });
      return;
    }
    const script = document.createElement("script");
    script.src = "https://accounts.google.com/gsi/client";
    script.async = true;
    script.defer = true;
    script.dataset.googleGis = "true";
    script.onload = resolve;
    script.onerror = () => reject(new Error("โหลด Google Identity Services ไม่สำเร็จ"));
    document.head.appendChild(script);
  });
}
async function api(path, options = {}) {
  if (!accessToken) throw new Error("กรุณาเชื่อมต่อ Google ใหม่");
  const response = await fetch("https://www.googleapis.com/drive/v3/" + path, {
    ...options,
    headers: { Authorization: "Bearer " + accessToken, ...(options.headers || {}) }
  });
  if (!response.ok) {
    const body = await response.json().catch(() => ({}));
    throw new Error(body.error?.message || "Google Drive API error " + response.status);
  }
  if (response.status === 204) return null;
  return response.json();
}
async function findBackup() {
  const q = encodeURIComponent("name='" + FILE_NAME + "' and trashed=false");
  const result = await api("files?spaces=appDataFolder&fields=files(id,name,modifiedTime)&q=" + q);
  return result.files?.[0] || null;
}
export async function connectGoogleDrive() {
  if (!CLIENT_ID) throw new Error("ยังไม่ได้ตั้งค่า VITE_GOOGLE_CLIENT_ID");
  await loadGis();
  return new Promise((resolve, reject) => {
    tokenClient = window.google.accounts.oauth2.initTokenClient({
      client_id: CLIENT_ID,
      scope: SCOPE,
      include_granted_scopes: true,
      callback: async response => {
        if (response.error) return reject(new Error(response.error_description || response.error));
        accessToken = response.access_token;
        try {
          const user = await fetch("https://www.googleapis.com/oauth2/v3/userinfo", {
            headers: { Authorization: "Bearer " + accessToken }
          }).then(r => { if (!r.ok) throw new Error("อ่านบัญชี Google ไม่สำเร็จ"); return r.json(); });
          resolve({ email: user.email, name: user.name, picture: user.picture });
        } catch (error) { reject(error); }
      },
      error_callback: error => reject(new Error(error.message || "Google authorization failed"))
    });
    tokenClient.requestAccessToken({ prompt: "consent" });
  });
}
export function disconnectGoogleDrive() {
  if (accessToken && window.google?.accounts?.oauth2) {
    window.google.accounts.oauth2.revoke(accessToken, () => {});
  }
  accessToken = null;
}
export function hasGoogleDriveToken() { return Boolean(accessToken); }
export async function restoreGoogleDriveAccess() {
  if (!tokenClient || !CLIENT_ID) return false;
  return new Promise(resolve => {
    tokenClient.callback = response => {
      accessToken = response?.access_token || null;
      resolve(Boolean(accessToken));
    };
    tokenClient.requestAccessToken({ prompt: "" });
  });
}
export async function readGoogleBackup() {
  const file = await findBackup();
  if (!file) return null;
  const response = await fetch("https://www.googleapis.com/drive/v3/files/" + file.id + "?alt=media", {
    headers: { Authorization: "Bearer " + accessToken }
  });
  if (!response.ok) throw new Error("อ่านไฟล์สำรองจาก Google Drive ไม่สำเร็จ");
  return response.json();
}
export async function writeGoogleBackup(data) {
  const existing = await findBackup();
  const metadata = existing
    ? { name: FILE_NAME, mimeType: "application/json" }
    : { name: FILE_NAME, mimeType: "application/json", parents: ["appDataFolder"] };
  const boundary = "ton_wlp_" + Math.random().toString(36).slice(2);
  const body = "--" + boundary + "\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n" +
    JSON.stringify(metadata) + "\r\n--" + boundary +
    "\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n" +
    JSON.stringify({ version: 1, updatedAt: new Date().toISOString(), data }) +
    "\r\n--" + boundary + "--";
  const url = existing
    ? "https://www.googleapis.com/upload/drive/v3/files/" + existing.id + "?uploadType=multipart"
    : "https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart";
  const response = await fetch(url, {
    method: existing ? "PATCH" : "POST",
    headers: { Authorization: "Bearer " + accessToken, "Content-Type": "multipart/related; boundary=" + boundary },
    body
  });
  if (!response.ok) {
    const error = await response.json().catch(() => ({}));
    throw new Error(error.error?.message || "บันทึก Google Drive ไม่สำเร็จ");
  }
  return response.json();
}
