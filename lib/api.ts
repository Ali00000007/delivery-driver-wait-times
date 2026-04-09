import Constants from "expo-constants";

type ExpoConstantsFallback = {
  manifest2?: {
    extra?: {
      expoGo?: {
        debuggerHost?: string;
      };
    };
  };
  manifest?: {
    debuggerHost?: string;
  };
};

export function getServerBaseUrl(): string {
  if (process.env.EXPO_PUBLIC_SERVER_URL) {
    return process.env.EXPO_PUBLIC_SERVER_URL;
  }

  const constantsFallback = Constants as unknown as ExpoConstantsFallback;
  const hostUri: string | undefined =
    Constants.expoConfig?.hostUri ||
    constantsFallback?.manifest2?.extra?.expoGo?.debuggerHost ||
    constantsFallback?.manifest?.debuggerHost;

  if (hostUri) {
    const host = hostUri.split(":")[0];
    return `http://${host}:3000`;
  }

  return "http://localhost:3000";
}
