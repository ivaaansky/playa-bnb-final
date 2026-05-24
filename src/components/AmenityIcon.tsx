import {
  Wifi, Waves, Wind, CookingPot, Car, Eye, Flame, WashingMachine,
  Tv, Droplets, TreePalm, Armchair, Sailboat, PawPrint,
} from "lucide-react";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";

const AMENITY_ICONS: Record<string, React.ElementType> = {
  WiFi: Wifi,
  Piscina: Waves,
  "Aire Acondicionado": Wind,
  Cocina: CookingPot,
  Estacionamiento: Car,
  "Vista al Mar": Eye,
  "Parrilla/BBQ": Flame,
  Lavadora: WashingMachine,
  TV: Tv,
  "Agua Caliente": Droplets,
  Terraza: TreePalm,
  Hamacas: Armchair,
  Kayak: Sailboat,
  "Mascotas Permitidas": PawPrint,
};

interface AmenityIconProps {
  name: string;
  size?: "sm" | "md" | "lg";
}

const sizeMap = {
  sm: "h-8 w-8",
  md: "h-12 w-12",
  lg: "h-14 w-14",
};

const iconSizeMap = {
  sm: 16,
  md: 22,
  lg: 26,
};

export default function AmenityIcon({ name, size = "md" }: AmenityIconProps) {
  const Icon = AMENITY_ICONS[name];

  return (
    <TooltipProvider delayDuration={200}>
      <Tooltip>
        <TooltipTrigger asChild>
          <div className={`flex ${sizeMap[size]} items-center justify-center rounded-xl bg-primary/10 text-primary transition-colors hover:bg-primary/20`}>
            {Icon ? <Icon size={iconSizeMap[size]} /> : <span className="text-xs font-medium">{name.slice(0, 2)}</span>}
          </div>
        </TooltipTrigger>
        <TooltipContent>
          <p>{name}</p>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}
