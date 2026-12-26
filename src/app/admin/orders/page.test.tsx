import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { OrderDetailManager } from "@/components/admin/order-detail-manager";
import { OrdersList } from "@/components/admin/orders-list";
import { expectBasicA11y } from "@/test/a11y";
import { metadata as detailMeta } from "./[id]/page";
import { metadata as listMeta } from "./page";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: vi.fn(), push: vi.fn() }),
}));

vi.mock("@/lib/admin/order-actions", () => ({
  transitionOrderStatusAction: vi.fn(async () => ({ ok: true, message: "Updated" })),
  setOrderPaymentStatusAction: vi.fn(async () => ({ ok: true, message: "Updated" })),
  resendOrderInvoiceAction: vi.fn(async () => ({ ok: true, message: "Sent" })),
  resendCancellationEmailAction: vi.fn(async () => ({ ok: true, message: "Sent" })),
}));

describe("admin orders pages", () => {
  it("exports noindex metadata on list and detail routes", () => {
    expect(listMeta.robots).toEqual({ index: false, follow: false });
    expect(detailMeta.robots).toEqual({ index: false, follow: false });
  });

  it("renders OrdersList and OrderDetailManager accessibly with WhatsApp, payment, and allowed transitions", () => {
    const list = render(
      <OrdersList
        initialQuery=""
        initialStatus="all"
        orders={[
          {
            id: "11111111-1111-4111-8111-111111111111",
            orderNumber: "GTW-AAA11111",
            status: "pending",
            paymentStatus: "unpaid",
            contactName: "Aditi Rao",
            contactEmail: "aditi@example.com",
            contactPhone: "9876543210",
            city: "Ahmedabad",
            state: "Gujarat",
            subtotalPaise: 50000,
            shippingPaise: 9900,
            totalPaise: 59900,
            createdAt: "2026-12-25T10:00:00.000Z",
          },
        ]}
      />,
    );
    expect(screen.getByText("GTW-AAA11111")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /WhatsApp Aditi Rao/i })).toHaveAttribute(
      "href",
      expect.stringContaining("https://wa.me/919876543210"),
    );
    expectBasicA11y(list.container);
    list.unmount();

    const detail = render(
      <OrderDetailManager
        order={{
          id: "11111111-1111-4111-8111-111111111111",
          orderNumber: "GTW-AAA11111",
          status: "confirmed",
          paymentStatus: "unpaid",
          stockDeducted: true,
          stockRestored: false,
          contactName: "Aditi Rao",
          contactEmail: "aditi@example.com",
          contactPhone: "9876543210",
          addressLine1: "12 MG Road",
          addressLine2: null,
          city: "Ahmedabad",
          state: "Gujarat",
          pinCode: "380001",
          subtotalPaise: 50000,
          shippingPaise: 9900,
          totalPaise: 59900,
          createdAt: "2026-12-25T10:00:00.000Z",
          items: [
            {
              id: "item-1",
              productName: "Royal X bag",
              productSlug: "royal-x-bag",
              variantLabel: "Green",
              sku: "RX-1",
              unitPricePaise: 50000,
              quantity: 1,
              lineTotalPaise: 50000,
            },
          ],
          history: [
            {
              id: "h-1",
              fromStatus: "pending",
              toStatus: "confirmed",
              note: "Confirmed over WhatsApp",
              createdAt: "2026-12-25T10:30:00.000Z",
            },
          ],
        }}
      />,
    );
    expect(screen.getByRole("button", { name: "Mark paid" })).toBeEnabled();
    expect(screen.getByRole("button", { name: "Mark Shipped" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Mark Cancelled" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Mark Delivered" })).not.toBeInTheDocument();
    expect(screen.getByText("Confirmed over WhatsApp")).toBeInTheDocument();
    expectBasicA11y(detail.container);
  });

  it("opens cancel dialog with separate customer message, limit, preview, and paid refund note", () => {
    render(
      <OrderDetailManager
        order={{
          id: "11111111-1111-4111-8111-111111111111",
          orderNumber: "GTW-PAID1234",
          status: "confirmed",
          paymentStatus: "paid",
          stockDeducted: true,
          stockRestored: false,
          contactName: "Aditi Rao",
          contactEmail: "aditi@example.com",
          contactPhone: "9876543210",
          addressLine1: "12 MG Road",
          addressLine2: null,
          city: "Ahmedabad",
          state: "Gujarat",
          pinCode: "380001",
          subtotalPaise: 50000,
          shippingPaise: 9900,
          totalPaise: 59900,
          createdAt: "2026-12-25T10:00:00.000Z",
          invoice: {
            id: "inv-1",
            invoiceNumber: "GTW-INV-00001",
            gstBlocked: false,
            emailedAt: "2026-12-25T10:35:00.000Z",
          },
          items: [],
          history: [],
        }}
      />,
    );

    fireEvent.change(screen.getByLabelText(/Internal note/i), {
      target: { value: "SECRET-INTERNAL-NOTE" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Mark Cancelled" }));

    const msgBox = screen.getByLabelText(/Message to customer/i);
    expect(msgBox).toHaveAttribute("maxlength", "500");
    fireEvent.change(msgBox, { target: { value: "Out of stock right now" } });

    const preview = screen.getByText("Customer email preview").parentElement as HTMLElement;
    expect(preview).toBeInTheDocument();
    expect(within(preview).getByText("Out of stock right now")).toBeInTheDocument();
    expect(within(preview).getByText(/contact you regarding the refund/i)).toBeInTheDocument();
    expect(within(preview).getByText(/GTW-INV-00001/i)).toBeInTheDocument();
    expect(within(preview).queryByText("SECRET-INTERNAL-NOTE")).not.toBeInTheDocument();
  });

  it("shows cancellation email failure status, resend button, and cancelled invoice badge", () => {
    const view = render(
      <OrderDetailManager
        order={{
          id: "11111111-1111-4111-8111-111111111111",
          orderNumber: "GTW-CANC1234",
          status: "cancelled",
          paymentStatus: "unpaid",
          stockDeducted: true,
          stockRestored: true,
          cancellationMessage: "Requested by customer",
          cancellationEmailStatus: "failed",
          cancellationEmailSentAt: null,
          cancellationEmailError: "Resend responded with status 502",
          cancellationEmailAttempts: 1,
          contactName: "Aditi Rao",
          contactEmail: "aditi@example.com",
          contactPhone: "9876543210",
          addressLine1: "12 MG Road",
          addressLine2: null,
          city: "Ahmedabad",
          state: "Gujarat",
          pinCode: "380001",
          subtotalPaise: 50000,
          shippingPaise: 9900,
          totalPaise: 59900,
          createdAt: "2026-12-25T10:00:00.000Z",
          invoice: {
            id: "inv-1",
            invoiceNumber: "GTW-INV-00001",
            gstBlocked: false,
            emailedAt: "2026-12-25T10:35:00.000Z",
            cancelledAt: "2026-12-26T08:00:00.000Z",
          },
          items: [],
          history: [],
        }}
      />,
    );

    expect(screen.getByText("Failed")).toBeInTheDocument();
    expect(screen.getByText("Resend responded with status 502")).toBeInTheDocument();
    expect(screen.getByText("Requested by customer")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Send cancellation email" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Download cancelled PDF" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Resend invoice/i })).not.toBeInTheDocument();
    expectBasicA11y(view.container);
  });
});
