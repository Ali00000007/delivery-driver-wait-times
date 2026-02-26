export type Restaurant = {
  id: number;
  name: string;
  address: string;
  image: string | null;
  created_at: string;
};

export type DriverCheckIn = {
  id: number;
  user_id: string;
  restaurant_id: number;
  checked_in_at: string;
  checked_out_at: string | null;
};

export type Profile = {
  id: string;
  group: string;
};

export type DriverStatus = 'checked_in' | 'checked_out';
