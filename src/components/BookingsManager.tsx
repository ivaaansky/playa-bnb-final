import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { format } from "date-fns";
import { es } from "date-fns/locale";
import { Loader2, MessageCircle, Check, X, Calendar as CalIcon } from "lucide-react";
import { Link } from "react-router-dom";
import { openWhatsApp } from "@/lib/whatsapp";

type Status = "pending" | "confirmed" | "cancelled";

interface Row {
  id: string;
  property_id: string;
  guest_id: string;
  check_in: string;
  check_out: string;
  guests: number;
  status: Status;
  created_at: string;
  property?: { title: string; owner_id: string };
  guestProfile?: { full_name: string; phone_whatsapp: string };
}

export default function BookingsManager() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [asOwner, setAsOwner] = useState<Row[]>([]);
  const [asGuest, setAsGuest] = useState<Row[]>([]);
  const [loading, setLoading] = useState(true);

  async function load() {
    if (!user) return;
    setLoading(true);

    // Bookings where I am the guest
    const { data: mine } = await supabase
      .from("bookings")
      .select("*")
      .eq("guest_id", user.id)
      .order("check_in", { ascending: false });

    // My properties
    const { data: myProps } = await supabase
      .from("properties")
      .select("id, title, owner_id")
      .eq("owner_id", user.id);
    const propIds = (myProps || []).map((p: any) => p.id);
    const propMap: Record<string, any> = {};
    (myProps || []).forEach((p: any) => (propMap[p.id] = p));

    let ownerBookings: any[] = [];
    if (propIds.length > 0) {
      const { data } = await supabase
        .from("bookings")
        .select("*")
        .in("property_id", propIds)
        .order("check_in", { ascending: false });
      ownerBookings = data || [];
    }

    // Profiles for owner bookings (guest info)
    const guestIds = Array.from(new Set(ownerBookings.map((b) => b.guest_id)));
    const profileMap: Record<string, any> = {};
    if (guestIds.length > 0) {
      const { data: profs } = await supabase
        .from("profiles")
        .select("user_id, full_name, phone_whatsapp")
        .in("user_id", guestIds);
      (profs || []).forEach((p: any) => (profileMap[p.user_id] = p));
    }

    // Property titles for my own bookings
    const myPropIds = Array.from(new Set((mine || []).map((b: any) => b.property_id)));
    const myPropMap: Record<string, any> = {};
    if (myPropIds.length > 0) {
      const { data: props } = await supabase
        .from("properties")
        .select("id, title, owner_id")
        .in("id", myPropIds);
      (props || []).forEach((p: any) => (myPropMap[p.id] = p));
    }

    setAsGuest(((mine || []) as any[]).map((b) => ({ ...b, property: myPropMap[b.property_id] })));
    setAsOwner(
      ownerBookings.map((b) => ({
        ...b,
        property: propMap[b.property_id],
        guestProfile: profileMap[b.guest_id],
      })),
    );
    setLoading(false);
  }

  useEffect(() => {
    load();
  }, [user]);

  const updateStatus = async (id: string, status: Status) => {
    const { error } = await supabase.from("bookings").update({ status }).eq("id", id);
    if (error) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    } else {
      toast({ title: status === "confirmed" ? "Reserva confirmada" : "Reserva actualizada" });
      load();
    }
  };

  const statusBadge = (s: Status) => {
    const map: Record<Status, { label: string; className: string }> = {
      pending: { label: "Pendiente", className: "bg-sunset/15 text-sunset" },
      confirmed: { label: "Confirmada", className: "bg-palm/15 text-palm" },
      cancelled: { label: "Cancelada", className: "bg-muted text-muted-foreground" },
    };
    return <Badge className={map[s].className}>{map[s].label}</Badge>;
  };

  const contactWhatsApp = (_phone: string, name: string, title: string, ci: string, co: string) => {
    openWhatsApp(`¡Hola! Sobre la reserva de ${name} en "${title}" (${ci} → ${co}) en PlayasManabí.`);
  };

  if (loading) {
    return (
      <div className="flex justify-center py-8">
        <Loader2 className="h-6 w-6 animate-spin text-primary" />
      </div>
    );
  }

  const renderRow = (b: Row, isOwner: boolean) => {
    const ci = format(new Date(b.check_in + "T00:00:00"), "dd MMM yyyy", { locale: es });
    const co = format(new Date(b.check_out + "T00:00:00"), "dd MMM yyyy", { locale: es });
    const canContactGuest = isOwner && b.guestProfile;
    return (
      <div key={b.id} className="rounded-lg border border-border p-4">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <Link to={`/propiedad/${b.property_id}`} className="font-semibold text-card-foreground hover:underline">
              {b.property?.title || "Propiedad"}
            </Link>
            <p className="mt-1 flex items-center gap-1.5 text-sm text-muted-foreground">
              <CalIcon className="h-3.5 w-3.5" />
              {ci} → {co} · {b.guests} huésped{b.guests > 1 ? "es" : ""}
            </p>
            {isOwner && b.guestProfile && (
              <p className="mt-1 text-sm text-muted-foreground">
                Reservado por <span className="font-medium text-card-foreground">{b.guestProfile.full_name}</span>
              </p>
            )}
          </div>
          {statusBadge(b.status)}
        </div>

        <div className="mt-3 flex flex-wrap gap-2">
          {isOwner && b.status === "pending" && (
            <>
              <Button size="sm" onClick={() => updateStatus(b.id, "confirmed")} className="gap-1 bg-palm text-primary-foreground hover:bg-palm/90">
                <Check className="h-4 w-4" /> Confirmar
              </Button>
              <Button size="sm" variant="outline" onClick={() => updateStatus(b.id, "cancelled")} className="gap-1">
                <X className="h-4 w-4" /> Rechazar
              </Button>
            </>
          )}
          {isOwner && b.status === "confirmed" && (
            <Button size="sm" variant="outline" onClick={() => updateStatus(b.id, "cancelled")} className="gap-1">
              <X className="h-4 w-4" /> Cancelar
            </Button>
          )}
          {!isOwner && (b.status === "pending" || b.status === "confirmed") && (
            <Button size="sm" variant="outline" onClick={() => updateStatus(b.id, "cancelled")} className="gap-1">
              <X className="h-4 w-4" /> Cancelar reserva
            </Button>
          )}
          {canContactGuest && (
            <Button
              size="sm"
              variant="outline"
              className="gap-1"
              onClick={() => contactWhatsApp(b.guestProfile!.phone_whatsapp, b.guestProfile!.full_name, b.property?.title || "", ci, co)}
            >
              <MessageCircle className="h-4 w-4" /> WhatsApp
            </Button>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-6">
      {asOwner.length > 0 && (
        <Card className="border-border">
          <CardHeader>
            <CardTitle className="font-display text-xl">Reservas en mis propiedades</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {asOwner.map((b) => renderRow(b, true))}
          </CardContent>
        </Card>
      )}

      <Card className="border-border">
        <CardHeader>
          <CardTitle className="font-display text-xl">Mis reservas</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {asGuest.length === 0 ? (
            <p className="text-sm text-muted-foreground">Aún no tienes reservas.</p>
          ) : (
            asGuest.map((b) => renderRow(b, false))
          )}
        </CardContent>
      </Card>
    </div>
  );
}
