// types.ts
export interface UserCreateDTO {
  firstName: string;
  lastName: string;
  email: string;
  phone?: string | null;
  is_super_user: boolean;
}

export interface MerchantRegistrationPayload extends UserCreateDTO {
  companyName: string;
  businessEmail: string;
  category: string;
  otherPlatforms: boolean;
}

export interface UserResponseDTO {
  id: string;
  user_uuid: string;
  firstName: string;
  lastName?: string;
  email: string;
  phone: string | null;
  is_super_user: boolean;
  ip?: string | null;
}

export interface Setting {
  extra_guest_threshold: number;
  extra_adult_rate: string;
  extra_child_rate: string;
  child_age_limit: number;
  stay_discount_enabled: boolean;
  stay_discount_min_nights: number;
  stay_discount_percentage: string;
  promotions_enabled: boolean;
  seasonal_rate_enabled: boolean;
  currency: string;
}
