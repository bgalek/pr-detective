export function soundEnabledForPreference(savedPreference: string | null): boolean {
  return savedPreference !== "false";
}
