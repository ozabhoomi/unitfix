const KEY = "unitfix-flash";

export function flashNotice(text: string) {
  try {
    sessionStorage.setItem(KEY, JSON.stringify(text));
  } catch {
    // storage unavailable; the notice is simply not shown
  }
}

export function takeFlash(): string | null {
  try {
    const value = sessionStorage.getItem(KEY);
    if (!value) return null;
    sessionStorage.removeItem(KEY);
    return JSON.parse(value) as string;
  } catch {
    return null;
  }
}
