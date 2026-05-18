import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getApiEmployeeContext } from "@/lib/api/authz";
import { calculateSubtotal, calculateTotal } from "@/lib/domain/billing";
import { createClient } from "@/lib/supabase/server";

const generateBillSchema = z.object({
  orderId: z.string().uuid(),
  taxAmount: z.number().nonnegative().default(0),
  discountAmount: z.number().nonnegative().default(0)
});

const paymentSchema = z.object({
  billId: z.string().uuid(),
  method: z.enum(["cash", "check", "card"]),
  amount: z.number().nonnegative(),
  referenceNo: z.string().optional().default("")
});

export async function POST(request: NextRequest) {
  const auth = await getApiEmployeeContext(["manager", "waiter"]);
  if (auth.response) return auth.response;
  const body = await request.json();

  if (body.mode === "generate_bill") {
    const parsed = generateBillSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
    }

    const supabase = await createClient();
    const { data: mealItems, error: itemsError } = await supabase
      .from("meal_items")
      .select("id, item_name, quantity, unit_price, meal:meals(order_id)")
      .eq("meal.order_id", parsed.data.orderId);

    if (itemsError) return NextResponse.json({ error: itemsError.message }, { status: 400 });

    const lines = mealItems.map((item) => ({
      quantity: item.quantity,
      unitPrice: Number(item.unit_price)
    }));
    const subtotal = Number(calculateSubtotal(lines).toFixed(2));
    const total = Number(
      calculateTotal(subtotal, parsed.data.taxAmount, parsed.data.discountAmount).toFixed(2)
    );

    const { data: bill, error: billError } = await supabase
      .from("bills")
      .upsert(
        {
          order_id: parsed.data.orderId,
          branch_id: auth.context.branchId,
          subtotal,
          tax_amount: parsed.data.taxAmount,
          discount_amount: parsed.data.discountAmount,
          total_amount: total,
          status: "pending"
        },
        { onConflict: "order_id" }
      )
      .select("id")
      .single();
    if (billError) return NextResponse.json({ error: billError.message }, { status: 400 });

    await supabase.from("bill_items").delete().eq("bill_id", bill.id);
    const billItems = mealItems.map((item) => ({
      bill_id: bill.id,
      meal_item_id: item.id,
      item_name: item.item_name,
      quantity: item.quantity,
      unit_price: item.unit_price,
      line_total: Number((item.quantity * Number(item.unit_price)).toFixed(2))
    }));
    if (billItems.length > 0) {
      const { error: billItemsError } = await supabase.from("bill_items").insert(billItems);
      if (billItemsError) {
        return NextResponse.json({ error: billItemsError.message }, { status: 400 });
      }
    }

    return NextResponse.json({ billId: bill.id, subtotal, total });
  }

  const paymentParsed = paymentSchema.safeParse(body);
  if (!paymentParsed.success) {
    return NextResponse.json({ error: paymentParsed.error.flatten() }, { status: 400 });
  }

  const supabase = await createClient();
  const { error: paymentError } = await supabase.from("payments").insert({
    bill_id: paymentParsed.data.billId,
    method: paymentParsed.data.method,
    amount: paymentParsed.data.amount,
    reference_no: paymentParsed.data.referenceNo,
    status: "paid"
  });
  if (paymentError) return NextResponse.json({ error: paymentError.message }, { status: 400 });

  const { error: billError } = await supabase
    .from("bills")
    .update({ status: "paid" })
    .eq("id", paymentParsed.data.billId);
  if (billError) return NextResponse.json({ error: billError.message }, { status: 400 });

  return NextResponse.json({ ok: true });
}
