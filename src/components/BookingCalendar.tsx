import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Calendar } from "@/components/ui/calendar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { DateRange } from "react-day-picker";
import { format, differenceInCalendarDays } from "date-fns";
import { es } from "date-fns/locale";
import { cn } from "@/lib/utils";
import { useNavigate } from "react-router-dom";
import { Loader2 } from "lucide-react";

interface Props {
  propertyId: string;
  pricePerNight: number;
  maxGuests: number;
}

type Booking = { check_in: string; check_out: string };

export default function BookingCalendar({ propertyId, pricePerNight, maxGuests }: Props) {
  const { user } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [range, setRange] = useState<DateRange | undefined>();
  const [guests, setGuests] = useState<string>("1");
  const [submitting, setSubmitting] = useState(false);

  async function loadBookings() {
    const { data } = await supabase
      .from("bookings")
      .select("check_in, check_out")
      .eq("property_id", propertyId)
      .neq("status", "cancelled");
    setBookings((data as Booking[]) || []);
  }

  useEffect(() => {
    loadBookings();
  }, [propertyId]);

  // Build set of disabled dates
  const disabledDates: Date[] = [];
  bookings.forEach((b) => {
    const start = new Date(b.check_in + "T00:00:00");
    const end = new Date(b.check_out + "T00:00:00");
    for (let d = new Date(start); d < end; d.setDate(d.getDate() + 1)) {
      disabledDates.push(new Date(d));
    }
  });

  const nights = range?.from && range?.to ? differenceInCalendarDays(range.to, range.from) : 0;
  const total = nights * Number(pricePerNight);

  const handleBook = async () => {
    if (!user) {
      navigate("/auth", { state: { redirectTo: window.location.pathname } });
      return;
    }
    if (!range?.from || !range?.to) {
      toast({ title: "Selecciona las fechas", variant: "destructive" });
      return;
    }
    const guestsNum = parseInt(guests, 10);
    if (!guestsNum || guestsNum < 1 || guestsNum > maxGuests) {
      toast({ title: `Máximo ${maxGuests} huéspedes`, variant: "destructive" });
      return;
    }
    setSubmitting(true);
    const { error } = await supabase.from("bookings").insert({
      property_id: propertyId,
      guest_id: user.id,
      check_in: format(range.from, "yyyy-MM-dd"),
      check_out: format(range.to, "yyyy-MM-dd"),
      guests: guestsNum,
    });
    setSubmitting(false);
    if (error) {
      toast({ title: "No se pudo reservar", description: error.message, variant: "destructive" });
    } else {
      toast({ title: "¡Reserva creada!", description: "El dueño confirmará tu reserva pronto." });
      setRange(undefined);
      loadBookings();
    }
  };

  return (
    <div className="mt-8 border-t border-border pt-6">
      <h2 className="font-display text-xl font-semibold text-card-foreground">Disponibilidad y reserva</h2>
      <p className="mt-1 text-sm text-muted-foreground">
        Las fechas en gris ya están reservadas. Selecciona tu rango para reservar.
      </p>

      <div className="mt-4 grid gap-6 lg:grid-cols-[auto,1fr]">
        <div className="rounded-lg border border-border bg-card p-2">
          <Calendar
            mode="range"
            selected={range}
            onSelect={setRange}
            numberOfMonths={2}
            disabled={[
              ...disabledDates,
              { before: new Date(new Date().setHours(0, 0, 0, 0)) },
            ]}
            locale={es}
            className={cn("p-3 pointer-events-auto")}
          />
        </div>

        <div className="rounded-lg border border-border bg-muted/30 p-5">
          <div className="space-y-3">
            <div className="flex items-baseline justify-between">
              <span className="font-display text-2xl font-bold text-primary">${pricePerNight}</span>
              <span className="text-sm text-muted-foreground">por noche</span>
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs uppercase tracking-wide text-muted-foreground">Fechas</Label>
              <div className="rounded-md border border-border bg-card px-3 py-2 text-sm">
                {range?.from
                  ? range.to
                    ? `${format(range.from, "dd MMM", { locale: es })} → ${format(range.to, "dd MMM yyyy", { locale: es })}`
                    : format(range.from, "dd MMM yyyy", { locale: es })
                  : "Selecciona en el calendario"}
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="guests" className="text-xs uppercase tracking-wide text-muted-foreground">
                Huéspedes (máx {maxGuests})
              </Label>
              <Input
                id="guests"
                type="number"
                min={1}
                max={maxGuests}
                value={guests}
                placeholder=""
                onChange={(e) => setGuests(e.target.value)}
              />
            </div>

            {nights > 0 && (
              <div className="border-t border-border pt-3 text-sm">
                <div className="flex justify-between text-muted-foreground">
                  <span>${pricePerNight} × {nights} noche{nights > 1 ? "s" : ""}</span>
                  <span>${total}</span>
                </div>
                <div className="mt-2 flex justify-between text-base font-semibold text-card-foreground">
                  <span>Total</span>
                  <span>${total}</span>
                </div>
              </div>
            )}

            <Button
              onClick={handleBook}
              disabled={submitting || !range?.from || !range?.to}
              className="w-full bg-gradient-ocean text-primary-foreground hover:opacity-90"
              size="lg"
            >
              {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : user ? "Reservar" : "Inicia sesión para reservar"}
            </Button>

            <p className="text-center text-xs text-muted-foreground">
              No se cobra todavía. Coordina el pago con el dueño por WhatsApp.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
