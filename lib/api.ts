import Constants from "expo-constants";

export function getServerBaseUrl(): string {
  if (process.env.EXPO_PUBLIC_SERVER_URL) {
    return process.env.EXPO_PUBLIC_SERVER_URL;
  }

  const constantsAny = Constants as any;
  const hostUri: string | undefined =
    Constants.expoConfig?.hostUri ||
    constantsAny?.manifest2?.extra?.expoGo?.debuggerHost ||
    constantsAny?.manifest?.debuggerHost;

  if (hostUri) {
    const host = hostUri.split(":")[0];
    return `http://${host}:3000`;
  }

  return "http://localhost:3000";
}
