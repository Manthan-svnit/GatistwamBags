import { z } from "zod";

export const INDIAN_PHONE_REGEX = /^[6-9]\d{9}$/;
export const INDIAN_PIN_REGEX = /^[1-9]\d{5}$/;

export const INDIAN_STATES = [
  "Andhra Pradesh",
  "Arunachal Pradesh",
  "Assam",
  "Bihar",
  "Chhattisgarh",
  "Goa",
  "Gujarat",
  "Haryana",
  "Himachal Pradesh",
  "Jharkhand",
  "Karnataka",
  "Kerala",
  "Madhya Pradesh",
  "Maharashtra",
  "Manipur",
  "Meghalaya",
  "Mizoram",
  "Nagaland",
  "Odisha",
  "Punjab",
  "Rajasthan",
  "Sikkim",
  "Tamil Nadu",
  "Telangana",
  "Tripura",
  "Uttar Pradesh",
  "Uttarakhand",
  "West Bengal",
  "Andaman and Nicobar Islands",
  "Chandigarh",
  "Dadra and Nagar Haveli and Daman and Diu",
  "Delhi",
  "Jammu and Kashmir",
  "Ladakh",
  "Lakshadweep",
  "Puducherry",
] as const;

export function normalizeIndianPhone(raw: string): string {
  const digits = raw.replace(/\D/g, "");
  if (digits.length === 12 && digits.startsWith("91")) {
    return digits.slice(2);
  }
  if (digits.length === 11 && digits.startsWith("0")) {
    return digits.slice(1);
  }
  return digits;
}

export function formatIndianPhone(phone: string | null | undefined): string {
  if (!phone) return "";
  const normalized = normalizeIndianPhone(phone);
  if (!INDIAN_PHONE_REGEX.test(normalized)) return phone;
  return `+91 ${normalized.slice(0, 5)} ${normalized.slice(5)}`;
}

const optionalTrimmed = (max: number, label: string) =>
  z
    .string()
    .trim()
    .max(max, `${label} is too long.`)
    .transform((v) => (v === "" ? null : v));

export const profileFormSchema = z.object({
  fullName: z.string().trim().min(1, "Enter your name.").max(80, "Name is too long."),
  phone: z
    .string()
    .trim()
    .transform((v) => (v === "" ? null : normalizeIndianPhone(v)))
    .refine((v) => v === null || INDIAN_PHONE_REGEX.test(v), {
      message: "Enter a valid 10-digit Indian mobile number.",
    }),
  addressLine1: optionalTrimmed(160, "Address line 1"),
  addressLine2: optionalTrimmed(160, "Address line 2"),
  city: optionalTrimmed(80, "City"),
  state: optionalTrimmed(80, "State"),
  pinCode: z
    .string()
    .trim()
    .transform((v) => {
      const cleaned = v.replace(/\s+/g, "");
      return cleaned === "" ? null : cleaned;
    })
    .refine((v) => v === null || INDIAN_PIN_REGEX.test(v), {
      message: "Enter a valid 6-digit Indian PIN code.",
    }),
});

export type ProfileFormData = z.infer<typeof profileFormSchema>;

export interface CustomerProfile {
  fullName: string;
  phone: string | null;
  addressLine1: string | null;
  addressLine2: string | null;
  city: string | null;
  state: string | null;
  pinCode: string | null;
}

export interface ProfileDbClient {
  from(table: string): {
    select(columns: string): {
      eq(
        column: string,
        value: string,
      ): {
        maybeSingle(): PromiseLike<{
          data: {
            full_name: string | null;
            phone: string | null;
            address_line1: string | null;
            address_line2: string | null;
            city: string | null;
            state: string | null;
            pin_code: string | null;
          } | null;
          error: { message: string } | null;
        }>;
      };
    };
    upsert(
      values: Record<string, unknown>,
      opts?: { onConflict?: string },
    ): PromiseLike<{ error: { message: string } | null }>;
  };
}

export async function loadUserProfile(
  client: ProfileDbClient,
  userId: string,
  fallbackName: string | null = null,
): Promise<CustomerProfile> {
  const { data, error } = await client
    .from("profiles")
    .select("full_name, phone, address_line1, address_line2, city, state, pin_code")
    .eq("user_id", userId)
    .maybeSingle();

  if (error) {
    throw new Error(`Could not load profile: ${error.message}`);
  }

  return {
    fullName: data?.full_name?.trim() || fallbackName?.trim() || "",
    phone: data?.phone ?? null,
    addressLine1: data?.address_line1 ?? null,
    addressLine2: data?.address_line2 ?? null,
    city: data?.city ?? null,
    state: data?.state ?? null,
    pinCode: data?.pin_code ?? null,
  };
}

export async function saveUserProfile(
  client: ProfileDbClient,
  userId: string,
  data: ProfileFormData,
): Promise<{ error: { message: string } | null }> {
  return client.from("profiles").upsert(
    {
      user_id: userId,
      full_name: data.fullName,
      phone: data.phone,
      address_line1: data.addressLine1,
      address_line2: data.addressLine2,
      city: data.city,
      state: data.state,
      pin_code: data.pinCode,
    },
    { onConflict: "user_id" },
  );
}
