import { motion, AnimatePresence } from "framer-motion";
import { Search, CalendarIcon } from "lucide-react";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { format } from "date-fns";
import { es } from "date-fns/locale";
import { DateRange } from "react-day-picker";
import heroImage from "@/assets/hero-beach.jpg";
import { BEACH_ZONES } from "@/lib/constants";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";

import canoa from "@/assets/beaches/canoa.jpg";
import pedernales from "@/assets/beaches/pedernales.jpg";
import jama from "@/assets/beaches/jama.jpg";
import san_vicente from "@/assets/beaches/san_vicente.jpg";
import bahia_de_caraquez from "@/assets/beaches/bahia_de_caraquez.jpg";
import san_clemente from "@/assets/beaches/san_clemente.jpg";
import crucita from "@/assets/beaches/crucita.jpg";
import san_jacinto from "@/assets/beaches/san_jacinto.jpg";
import manta from "@/assets/beaches/manta.jpg";
import san_mateo from "@/assets/beaches/san_mateo.jpg";
import santa_marianita from "@/assets/beaches/santa_marianita.jpg";
import puerto_lopez from "@/assets/beaches/puerto_lopez.jpg";
import los_frailes from "@/assets/beaches/los_frailes.jpg";
import ayampe from "@/assets/beaches/ayampe.jpg";
import montanita_manabi from "@/assets/beaches/montanita_manabi.jpg";
import cojimies from "@/assets/beaches/cojimies.jpg";
import same_esmeraldas from "@/assets/beaches/same_esmeraldas.jpg";

const BEACH_IMAGES: Record<string, string> = {
  canoa, pedernales, jama, san_vicente, bahia_de_caraquez,
  san_clemente, crucita, san_jacinto, manta, san_mateo,
  santa_marianita, puerto_lopez, los_frailes, ayampe,
  montanita_manabi, cojimies, same_esmeraldas,
};

export default function HeroSection() {
  const [zone, setZone] = useState("");
  const [range, setRange] = useState<DateRange | undefined>();
  const navigate = useNavigate();

  const currentImage = zone ? BEACH_IMAGES[zone] || heroImage : heroImage;

  const handleSearch = () => {
    const params = new URLSearchParams();
    if (zone) params.set("zone", zone);
    if (range?.from) params.set("from", format(range.from, "yyyy-MM-dd"));
    if (range?.to) params.set("to", format(range.to, "yyyy-MM-dd"));
    const qs = params.toString();
    navigate(qs ? `/?${qs}` : "/");
    setTimeout(() => {
      document.getElementById("propiedades")?.scrollIntoView({ behavior: "smooth" });
    }, 100);
  };

  return (
    <section className="relative h-[70vh] min-h-[500px] overflow-hidden">
      <AnimatePresence mode="popLayout">
        <motion.img
          key={currentImage}
          src={currentImage}
          alt={zone ? `Playa de ${BEACH_ZONES[zone]}` : "Playa de Manabí al atardecer"}
          className="absolute inset-0 h-full w-full object-cover"
          width={1920}
          height={1080}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.6 }}
        />
      </AnimatePresence>
      <div className="absolute inset-0 bg-gradient-to-t from-foreground/70 via-foreground/30 to-transparent" />

      <div className="relative flex h-full flex-col items-center justify-center px-4 text-center">
        <motion.h1
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8 }}
          className="font-display text-4xl font-bold text-primary-foreground md:text-6xl lg:text-7xl"
        >
          Tu Escape en las
          <br />
          <span className="text-sunset">Playas de Manabí</span>
        </motion.h1>

        <motion.p
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.2 }}
          className="mt-4 max-w-xl text-lg text-primary-foreground/90"
        >
          Encuentra el departamento perfecto frente al mar. Contacta directo por WhatsApp.
        </motion.p>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.4 }}
          className="mt-8 flex w-full max-w-2xl flex-col gap-3 sm:flex-row"
        >
          <Select value={zone} onValueChange={setZone}>
            <SelectTrigger className="h-12 flex-1 border-none bg-card/95 text-card-foreground backdrop-blur-sm">
              <SelectValue placeholder="🏖️ Elige una playa..." />
            </SelectTrigger>
            <SelectContent>
              {Object.entries(BEACH_ZONES).map(([key, label]) => (
                <SelectItem key={key} value={key}>{label}</SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Popover>
            <PopoverTrigger asChild>
              <Button
                variant="outline"
                className={cn(
                  "h-12 flex-1 justify-start gap-2 border-none bg-card/95 text-card-foreground backdrop-blur-sm hover:bg-card",
                  !range?.from && "text-muted-foreground"
                )}
              >
                <CalendarIcon className="h-4 w-4" />
                {range?.from ? (
                  range.to ? (
                    <>
                      {format(range.from, "dd MMM", { locale: es })} - {format(range.to, "dd MMM", { locale: es })}
                    </>
                  ) : (
                    format(range.from, "dd MMM", { locale: es })
                  )
                ) : (
                  <span>📅 Fechas</span>
                )}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0" align="start">
              <Calendar
                mode="range"
                selected={range}
                onSelect={setRange}
                numberOfMonths={2}
                disabled={(date) => date < new Date(new Date().setHours(0, 0, 0, 0))}
                initialFocus
                locale={es}
                className={cn("p-3 pointer-events-auto")}
              />
            </PopoverContent>
          </Popover>

          <Button
            onClick={handleSearch}
            className="h-12 gap-2 bg-gradient-sunset text-accent-foreground hover:opacity-90"
          >
            <Search className="h-4 w-4" />
            Buscar
          </Button>
        </motion.div>
      </div>
    </section>
  );
}
