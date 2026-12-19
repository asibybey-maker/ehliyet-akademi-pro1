// KARA-MOD lisans yapılandırması.
// Sunucu adresi: Google Apps Script web uygulaması (ücretsiz).
// Adres düz metin olarak yazılmaz; Base64 ile kodlanır ve dört parçaya bölünür.
// Not: Base64 gizleme (obfuscation) sağlar, gerçek şifreleme değildir.
const LICENSE_SERVER_B64_PARTS = [
  'aHR0cHM6Ly9zY3JpcHQuZ29vZ2xlLmNvbS9tYW',
  'Nyb3Mvcy9BS2Z5Y2J6ZjF4cGVIbUh6bjZZS2lU',
  'dklLVHNYakhPNllFRWtNbTZVZ0NCNVBROXB3ck',
  'Y1TURxWnJOTDlYZjhtWFZtanRMOVdady9leGVj',
];
function decodeLicenseServer() {
  try {
    const bin = atob(LICENSE_SERVER_B64_PARTS.join(''));
    return bin.startsWith('https://') ? bin : '';
  } catch { return ''; }
}
export const LICENSE_SERVER = decodeLicenseServer();

// Sunucunun lisans belgelerini imzaladığı RSA-2048 açık anahtarı.
// Gizli anahtar burada YOKTUR; yalnızca sunucuda (Apps Script) bulunur.
export const LICENSE_PUBLIC_KEY_PEM = `-----BEGIN PUBLIC KEY-----
MIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8AMIIBCgKCAQEArcrVFoV7sRN0qqiVMUk6
ErNPE8Z4uHRgyPuxz6UNBFOSjOtuCrQvyxQkWyUmRBH2+/Y/P/q9Ug35llyXpWMk
4QAoPhLqzfkNdkzONHq7fzlvAkm1kF5SN3O9P/AuYOkreFv0r4nMTl3wSUyOhZFh
BhT636rliJmFX+fvjEKHpjaP8PzDDR9d1untSRFpjY30GAGRSBiaSe8jiKZ0YZ6f
DQPn9Z7uKAJxcPQVOBFdzbYSdm1pIrVuAKyTCrMYiqNpSZXGpCVH2md5aQDVtT4Z
41o1vhrUpAJLpNzgVQ/dyhwsKc9qAk9t7d/oECpnN5euiACQw/WJaO5kiQb9pszh
iQIDAQAB
-----END PUBLIC KEY-----`;

// Saat geri alma toleransı (ms). Telefon saati bu kadar geri alınırsa normal sayılır.
export const CLOCK_TOLERANCE_MS = 5 * 60 * 1000;

// Sunucuya otomatik durum sorma aralığı (ms).
export const ONLINE_CHECK_INTERVAL_MS = 6 * 60 * 60 * 1000;

export const LICENSE_CONTACT_EMAIL = 'asibybey@gmail.com';
