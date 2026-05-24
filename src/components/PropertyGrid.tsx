import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import PropertyCard from "./PropertyCard";
import { Loader2 } from "lucide-react";
import { BEACH_ZONES } from "@/lib/constants";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

type Property = {
  id: string;
  title: string;
  beach_zone: string;
  price_per_night: number;
  max_guests: number;
  bedrooms: number;
  bathrooms: number;
  images: string[] | null;
  avgRating?: number;
};

export default function PropertyGrid() {
  const [properties, setProperties] = useState<Property[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchParams, setSearchParams] = useSearchParams();
  const zoneFilter = searchParams.get("zone") || "";
  const fromFilter = searchParams.get("from") || "";
  const toFilter = searchParams.get("to") || "";

  useEffect(() => {
    async function fetchProperties() {
      setLoading(true);
      let query = supabase.from("properties").select("id, title, beach_zone, price_per_night, max_guests, bedrooms, bathrooms, images");
      if (zoneFilter) {
        query = query.eq("beach_zone", zoneFilter as any);
      }
      const { data: props } = await query.order("created_at", { ascending: false });

      // Fetch avg ratings
      const { data: reviews } = await supabase.from("reviews").select("property_id, rating");
      const ratingsMap: Record<string, { sum: number; count: number }> = {};
      (reviews || []).forEach((r: any) => {
        if (!ratingsMap[r.property_id]) ratingsMap[r.property_id] = { sum: 0, count: 0 };
        ratingsMap[r.property_id].sum += r.rating;
        ratingsMap[r.property_id].count += 1;
      });

      let list = ((props as Property[]) || []).map((p) => ({
        ...p,
        avgRating: ratingsMap[p.id] ? ratingsMap[p.id].sum / ratingsMap[p.id].count : undefined,
      }));

      // Filter by date availability
      if (fromFilter && toFilter) {
        const { data: bookings } = await supabase
          .from("bookings")
          .select("property_id, check_in, check_out")
          .neq("status", "cancelled")
          .lt("check_in", toFilter)
          .gt("check_out", fromFilter);
        const busy = new Set((bookings || []).map((b: any) => b.property_id));
        list = list.filter((p) => !busy.has(p.id));
      }

      setProperties(list);
      setLoading(false);
    }
    fetchProperties();
  }, [zoneFilter, fromFilter, toFilter]);

  return (
    <section id="propiedades" className="bg-sand-pattern py-16">
      <div className="container mx-auto px-4">
        <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <h2 className="font-display text-3xl font-bold text-foreground">
            Propiedades Disponibles
          </h2>
          <Select value={zoneFilter} onValueChange={(v) => {
            if (v === "all") setSearchParams({});
            else setSearchParams({ zone: v });
          }}>
            <SelectTrigger className="w-[220px] bg-card">
              <SelectValue placeholder="Filtrar por playa" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todas las playas</SelectItem>
              {Object.entries(BEACH_ZONES).map(([key, label]) => (
                <SelectItem key={key} value={key}>{label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-20">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
        ) : properties.length === 0 ? (
          <div className="py-20 text-center">
            <p className="text-xl text-muted-foreground">No encontramos alojamientos en esa playa. Prueba con otra.</p>
          </div>
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {properties.map((p, i) => (
              <PropertyCard key={p.id} {...p} rating={p.avgRating} index={i} />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
