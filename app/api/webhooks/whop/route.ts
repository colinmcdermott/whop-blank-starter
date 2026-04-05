import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { createWebhookHandler } from "whop-kit/webhooks";
import { createSubscriptionHelpers } from "whop-kit/subscriptions";
import { prismaDbAdapter } from "@/lib/adapters/prisma";
import { prisma } from "@/db";

const subs = createSubscriptionHelpers(prismaDbAdapter(prisma), "free", ["free"]);

export async function POST(request: NextRequest) {
  const webhookSecret = process.env.WHOP_WEBHOOK_SECRET;
  if (!webhookSecret) {
    return NextResponse.json({ error: "Webhook secret not configured" }, { status: 500 });
  }

  const handle = createWebhookHandler({
    secret: webhookSecret,
    on: {
      membership_activated: async (data) => {
        const userId = data.user_id as string | undefined;
        if (!userId) return;
        // Map plan_id to your plan key here
        await subs.activateMembership(userId, "free", (data.id as string) ?? null);
        console.log(`[Webhook] User ${userId} membership activated`);
      },

      membership_deactivated: async (data) => {
        const userId = data.user_id as string | undefined;
        if (!userId) return;
        await subs.deactivateMembership(userId);
        console.log(`[Webhook] User ${userId} membership deactivated`);
      },

      membership_cancel_at_period_end_changed: async (data) => {
        const userId = data.user_id as string | undefined;
        if (!userId) return;
        await subs.updateCancelAtPeriodEnd(userId, (data.cancel_at_period_end as boolean) ?? false);
      },
    },
  });

  const body = await request.text();
  const contentLength = parseInt(request.headers.get("content-length") ?? "0", 10);

  const result = await handle(
    body,
    {
      "webhook-id": request.headers.get("webhook-id"),
      "webhook-signature": request.headers.get("webhook-signature"),
      "webhook-timestamp": request.headers.get("webhook-timestamp"),
    },
    contentLength,
  );

  return NextResponse.json(result.body, { status: result.status });
}
