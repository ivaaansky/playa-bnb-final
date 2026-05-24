import { motion } from "framer-motion";
import { MapPin, Users, Bed, Bath, Star } from "lucide-react";
import { Link } from "react-router-dom";
import { BEACH_ZONES } from "@/lib/constants";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

interface PropertyCardProps {
  id: string;
  title: string;
  beach_zone: string;
  price_per_night: number;
  max_guests: number;
  bedrooms: number;
  bathrooms: number;
  images: string[] | null;
  rating?: number;
  index?: number;
}

export default function PropertyCard({
  id, title, beach_zone, price_per_night, max_guests, bedrooms, bathrooms, images, rating, index = 0,
}: PropertyCardProps) {
  const imageUrl = images?.[0] || "/placeholder.svg";

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: index * 0.1 }}
    >
      <Link to={`/propiedad/${id}`}>
        <Card className="group overflow-hidden border-border bg-card transition-all md:hover:shadow-lg md:hover:-translate-y-1">
          <div className="relative aspect-[4/3] overflow-hidden">
            <img
              src={imageUrl}
              alt={`${title} — alojamiento en ${BEACH_ZONES[beach_zone] || beach_zone}, Manabí, con ${bedrooms} dormitorio${bedrooms > 1 ? "s" : ""} para ${max_guests} huéspedes`}
              className="h-full w-full object-cover transition-transform duration-500 md:group-hover:scale-110"
              loading="lazy"
            />
            <Badge className="absolute left-3 top-3 bg-primary/90 text-primary-foreground backdrop-blur-sm">
              {BEACH_ZONES[beach_zone] || beach_zone}
            </Badge>
          </div>
          <CardContent className="p-4">
            <div className="flex items-start justify-between">
              <h3 className="font-display text-lg font-semibold text-card-foreground line-clamp-1">{title}</h3>
              {rating && (
                <div className="flex items-center gap-1 text-sunset">
                  <Star className="h-4 w-4 fill-current" />
                  <span className="text-sm font-medium">{rating.toFixed(1)}</span>
                </div>
              )}
            </div>
            <div className="mt-1 flex items-center gap-1 text-sm text-muted-foreground">
              <MapPin className="h-3 w-3" />
              {BEACH_ZONES[beach_zone] || beach_zone}, Manabí
            </div>
            <div className="mt-3 flex items-center gap-4 text-sm text-muted-foreground">
              <span className="flex items-center gap-1"><Users className="h-3.5 w-3.5" />{max_guests}</span>
              <span className="flex items-center gap-1"><Bed className="h-3.5 w-3.5" />{bedrooms}</span>
              <span className="flex items-center gap-1"><Bath className="h-3.5 w-3.5" />{bathrooms}</span>
            </div>
            <div className="mt-3 border-t border-border pt-3">
              <span className="font-display text-xl font-bold text-primary">${price_per_night}</span>
              <span className="text-sm text-muted-foreground"> / noche</span>
            </div>
          </CardContent>
        </Card>
      </Link>
    </motion.div>
  );
}
