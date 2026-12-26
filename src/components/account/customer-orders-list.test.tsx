import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { expectBasicA11y } from "@/test/a11y";
import { CustomerOrdersList } from "./customer-orders-list";

describe("CustomerOrdersList", () => {
  it("shows cancellation message, paid refund notice, and cancelled invoice badge on /account", () => {
    const view = render(
      <CustomerOrdersList
        orders={[
          {
            id: "ord-1",
            orderNumber: "GTW-CANC1001",
            status: "cancelled",
            paymentStatus: "paid",
            subtotalPaise: 50000,
            shippingPaise: 9900,
            totalPaise: 59900,
            createdAt: "2026-12-25T10:00:00.000Z",
            cancellationMessage: "Fabric ran out of stock.",
            items: [],
            invoice: {
              id: "inv-1",
              invoiceNumber: "GTW-INV-00001",
              gstBlocked: false,
              emailedAt: "2026-12-25T11:00:00.000Z",
              cancelledAt: "2026-12-26T08:00:00.000Z",
            },
          },
        ]}
      />,
    );

    expect(screen.getByText("Message from Gatistwam")).toBeInTheDocument();
    expect(screen.getByText("Fabric ran out of stock.")).toBeInTheDocument();
    expect(screen.getByText(/contact you regarding the refund/i)).toBeInTheDocument();
    expect(screen.getByText("Invoice cancelled")).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: /Download cancelled invoice \(GTW-INV-00001\)/i }),
    ).toHaveAttribute("href", "/api/invoices/ord-1");
    expectBasicA11y(view.container);
  });

  it("does not show refund wording for cancelled unpaid orders with no message", () => {
    render(
      <CustomerOrdersList
        orders={[
          {
            id: "ord-2",
            orderNumber: "GTW-CANC1002",
            status: "cancelled",
            paymentStatus: "unpaid",
            subtotalPaise: 50000,
            shippingPaise: 0,
            totalPaise: 50000,
            createdAt: "2026-12-25T10:00:00.000Z",
            cancellationMessage: null,
            items: [],
            invoice: null,
          },
        ]}
      />,
    );

    expect(screen.queryByText(/refund/i)).not.toBeInTheDocument();
    expect(screen.queryByText("Message from Gatistwam")).not.toBeInTheDocument();
  });
});
