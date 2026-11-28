import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  exchangeCodeForSession: vi.fn(),
  verifyOtp: vi.fn(),
}));

vi.mock("@/lib/supabase/server", () => ({
  createClient: vi.fn(async () => ({
    auth: {
      exchangeCodeForSession: mocks.exchangeCodeForSession,
      verifyOtp: mocks.verifyOtp,
    },
  })),
}));

vi.mock("next/server", () => ({
  NextResponse: {
    redirect: (url: string | URL) => ({ url: String(url) }),
  },
}));

import { GET } from "@/app/auth/confirm/route";

function confirmRequest(query: string) {
  return {
    nextUrl: new URL(`http://localhost:3000/auth/confirm?${query}`),
  } as Parameters<typeof GET>[0];
}

describe("auth/confirm", () => {
  beforeEach(() => {
    mocks.exchangeCodeForSession.mockReset();
    mocks.verifyOtp.mockReset();
  });

  it("intercambia el code de un enlace de confirmación", async () => {
    mocks.exchangeCodeForSession.mockResolvedValue({ error: null });

    const response = await GET(confirmRequest("code=abc123"));

    expect(mocks.exchangeCodeForSession).toHaveBeenCalledWith("abc123");
    expect(response.url).toContain("/focus");
  });

  it("verifica el token_hash del flujo explícito", async () => {
    mocks.verifyOtp.mockResolvedValue({ error: null });

    const response = await GET(confirmRequest("token_hash=hash123&type=signup"));

    expect(mocks.verifyOtp).toHaveBeenCalledWith(
      expect.objectContaining({ token_hash: "hash123", type: "signup" }),
    );
    expect(response.url).toContain("/focus");
  });
});
