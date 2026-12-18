import { beforeEach, describe, expect, it, vi } from "vitest";
import { sendReportEmail } from "../src/email.js";

const send = vi.hoisted(() => vi.fn());

vi.mock("resend", () => ({
  Resend: class {
    emails = { send };
  },
}));

vi.mock("../src/config.js", () => ({
  config: { emailTransport: "resend", resendApiKey: "test-key", emailFrom: "Calibarate <reports@example.com>", gmailAddress: "", gmailAppPassword: "" },
}));

const url = "https://api.example.com/report/example";

describe("transactional report email", () => {
  beforeEach(() => {
    send.mockReset();
  });

  it("reports acceptance and includes the canonical report link", async () => {
    send.mockResolvedValue({ data: { id: "message-id" }, error: null });

    await expect(sendReportEmail("reader@example.com", url, 42)).resolves.toEqual({ sent: true });
    expect(send).toHaveBeenCalledWith(expect.objectContaining({
      from: "Calibarate <reports@example.com>",
      to: "reader@example.com",
      text: expect.stringContaining(url),
      html: expect.stringContaining(url),
    }));
  });

  it("reports a resolved provider rejection as a failure without exposing its details", async () => {
    send.mockResolvedValue({ data: null, error: { name: "validation_error", message: "Unverified sender" } });

    await expect(sendReportEmail("reader@example.com", url, 42)).resolves.toEqual({
      sent: false,
      reason: "Email delivery is unavailable. You can copy your report link below.",
    });
  });

  it("handles a rejected network request", async () => {
    send.mockRejectedValue(new Error("Network unavailable"));

    await expect(sendReportEmail("reader@example.com", url, 42)).resolves.toMatchObject({ sent: false });
  });
});
