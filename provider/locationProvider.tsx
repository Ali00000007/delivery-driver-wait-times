import * as Location from "expo-location";
import React, { createContext, useContext, useEffect, useState } from "react";

type LocationContextType = {
  location: Location.LocationObject | null;
};

const LocationContext = createContext<LocationContextType>({ location: null });

export const LocationProvider = ({ children }: { children: React.ReactNode }) => {
  const [location, setLocation] = useState<Location.LocationObject | null>(null);

  useEffect(() => {
    let subscription: Location.LocationSubscription;

    (async () => {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== "granted") {
        console.log("Permission to access location was denied");
        return;
      }

      subscription = await Location.watchPositionAsync(
        {
          accuracy: Location.Accuracy.High,
          timeInterval: 5000,  // update every 5 seconds
          distanceInterval: 0,
        },
        (newLocation) => {
          setLocation(newLocation);
        }
      );
    })();

    return () => {
      subscription?.remove();
    };
  }, []);

  return (
    <LocationContext.Provider value={{ location }}>
      {children}
    </LocationContext.Provider>
  );
};

export const useLocation = () => useContext(LocationContext);