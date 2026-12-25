import { describe, expect, it, vi } from "vitest";
import {
  formatIndianPhone,
  loadUserProfile,
  normalizeIndianPhone,
  profileFormSchema,
  saveUserProfile,
  type ProfileDbClient,
} from "./profile";

describe("customer profile helpers", () => {
  it("normalizes and formats Indian mobile numbers", () => {
    expect(normalizeIndianPhone("+91 98765 43210")).toBe("9876543210");
    expect(normalizeIndianPhone("09876543210")).toBe("9876543210");
    expect(normalizeIndianPhone("98765-43210")).toBe("9876543210");
    expect(formatIndianPhone("9876543210")).toBe("+91 98765 43210");
  });

  it("validates Indian phone and PIN code rules with optional blanks", () => {
    const valid = profileFormSchema.safeParse({
      fullName: "Aditi Rao",
      phone: "+91 98765 43210",
      addressLine1: "12 MG Road",
      addressLine2: "",
      city: "Ahmedabad",
      state: "Gujarat",
      pinCode: "380001",
    });
    expect(valid.success).toBe(true);
    if (valid.success) {
      expect(valid.data.phone).toBe("9876543210");
      expect(valid.data.addressLine2).toBeNull();
      expect(valid.data.pinCode).toBe("380001");
    }

    const blankOptional = profileFormSchema.safeParse({
      fullName: "Aditi Rao",
      phone: "",
      addressLine1: "",
      addressLine2: "",
      city: "",
      state: "",
      pinCode: "",
    });
    expect(blankOptional.success).toBe(true);

    expect(
      profileFormSchema.safeParse({
        fullName: "Aditi Rao",
        phone: "5123456789",
        addressLine1: "",
        addressLine2: "",
        city: "",
        state: "",
        pinCode: "",
      }).success,
    ).toBe(false);

    expect(
      profileFormSchema.safeParse({
        fullName: "Aditi Rao",
        phone: "",
        addressLine1: "",
        addressLine2: "",
        city: "",
        state: "",
        pinCode: "012345",
      }).success,
    ).toBe(false);
  });

  it("prefills name from Google/sign-up metadata when profile row does not exist yet", async () => {
    const client: ProfileDbClient = {
      from: () => ({
        select: () => ({
          eq: () => ({
            maybeSingle: async () => ({ data: null, error: null }),
          }),
        }),
        upsert: async () => ({ error: null }),
      }),
    };

    const profile = await loadUserProfile(client, "user-1", "Google Name");
    expect(profile.fullName).toBe("Google Name");
    expect(profile.phone).toBeNull();
    expect(profile.pinCode).toBeNull();
  });

  it("upserts profile bound strictly to the authenticated user_id", async () => {
    const upsertSpy = vi.fn(async () => ({ error: null }));
    const client: ProfileDbClient = {
      from: () => ({
        select: () => ({
          eq: () => ({
            maybeSingle: async () => ({ data: null, error: null }),
          }),
        }),
        upsert: upsertSpy,
      }),
    };

    await saveUserProfile(client, "auth-uid-1", {
      fullName: "Aditi Rao",
      phone: "9876543210",
      addressLine1: "12 MG Road",
      addressLine2: null,
      city: "Ahmedabad",
      state: "Gujarat",
      pinCode: "380001",
    });

    expect(upsertSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        user_id: "auth-uid-1",
        full_name: "Aditi Rao",
        phone: "9876543210",
        pin_code: "380001",
      }),
      { onConflict: "user_id" },
    );
  });
});
