import React from "react";
import Link from "next/link";
import { ShieldAlert } from "lucide-react";
import { getSessionUser } from "@/lib/auth/session";
import { getStore } from "@/lib/database/localStore";
import { AdminClient } from "@/components/admin/AdminClient";
import { Button } from "@/components/ui/Button";
import { Card, CardContent } from "@/components/ui/Card";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const user = await getSessionUser();
  if (!user || user.role !== "ADMIN") {
    return (
      <div className="mx-auto max-w-xl px-4 py-16">
        <Card className="surface-elevated">
          <CardContent className="p-8 text-center space-y-4">
            <ShieldAlert className="h-12 w-12 text-[#EF4444] mx-auto" />
            <h1 className="font-display text-3xl font-extrabold uppercase">
              Administrator Access Required
            </h1>
            <p className="text-sm text-[#A9B8D0]">
              This control room is restricted to the tournament Commissioner (
              <code className="text-white">ADMIN</code> role).
            </p>
            <Link href="/login">
              <Button variant="gold">Sign In as Commissioner</Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    );
  }

  const store = getStore();
  return (
    <AdminClient
      initialTournament={store.getTournament()}
      franchises={store.listFranchises()}
      users={store.listUsers()}
      initialInvitations={store.listInvitations()}
      auditLogs={store.listAuditLogs(60)}
    />
  );
}
