import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { BEACH_ZONES } from "@/lib/constants";
import { openWhatsApp } from "@/lib/whatsapp";
import Navbar from "@/components/Navbar";
import AmenityIcon from "@/components/AmenityIcon";
import BookingCalendar from "@/components/BookingCalendar";
import { MapPin, Users, Bed, Bath, Star, MessageCircle, Loader2, ChevronLeft, ChevronRight, X } from "lucide-react";

interface PropertyData {
  id: string;
  title: string;
  description: string;
  address: string;
  beach_zone: string;
  price_per_night: number;
  max_guests: number;
  bedrooms: number;
  bathrooms: number;
  amenities: string[] | null;
  images: string[] | null;
  owner_id: string;
}

interface Review {
  id: string;
  rating: number;
  comment: string;
  created_at: string;
  reviewer_id: string;
}

export default function PropertyDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { toast } = useToast();
  const [property, setProperty] = useState<PropertyData | null>(null);
  const [ownerPhone, setOwnerPhone] = useState("");
  const [ownerName, setOwnerName] = useState("");
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [selectedImg, setSelectedImg] = useState(0);
  const [lightbox, setLightbox] = useState(false);

  useEffect(() => {
    if (!id) return;
    async function load() {
      const { data: prop } = await supabase.from("properties").select("*").eq("id", id).single();
      if (prop) {
        setProperty(prop as PropertyData);
        const { data: profile } = await supabase.from("profiles").select("phone_whatsapp, full_name").eq("user_id", prop.owner_id).single();
        if (profile) {
          setOwnerPhone(profile.phone_whatsapp);
          setOwnerName(profile.full_name);
        }
      }
      const { data: revs } = await supabase.from("reviews").select("*").eq("property_id", id).order("created_at", { ascending: false });
      setReviews((revs as Review[]) || []);
      setLoading(false);
    }
    load();
  }, [id]);

  const avgRating = reviews.length > 0 ? reviews.reduce((s, r) => s + r.rating, 0) / reviews.length : 0;

  const handleWhatsApp = () => {
    openWhatsApp(`¡Hola! Me interesa la propiedad "${property?.title}" en PlayasManabí. ¿Está disponible?`);
  };

  const handleReview = async () => {
    if (!user || !id) return;
    setSubmitting(true);
    const { error } = await supabase.from("reviews").insert({
      property_id: id,
      reviewer_id: user.id,
      rating,
      comment,
    });
    setSubmitting(false);
    if (error) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    } else {
      toast({ title: "¡Reseña enviada!" });
      setComment("");
      const { data: revs } = await supabase.from("reviews").select("*").eq("property_id", id).order("created_at", { ascending: false });
      setReviews((revs as Review[]) || []);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background">
        <Navbar />
        <div className="flex items-center justify-center py-40"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>
      </div>
    );
  }

  if (!property) {
    return (
      <div className="min-h-screen bg-background">
        <Navbar />
        <div className="py-40 text-center text-muted-foreground">Propiedad no encontrada.</div>
      </div>
    );
  }

  const allImages = property.images && property.images.length > 0 ? property.images : ["/placeholder.svg"];

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      {/* Hero image */}
      <div className="relative h-[50vh] cursor-pointer overflow-hidden" onClick={() => setLightbox(true)}>
        {/* Back button */}
        <button
          onClick={(e) => { e.stopPropagation(); navigate(-1); }}
          className="absolute left-4 top-4 z-20 flex items-center gap-2 rounded-full bg-card/80 px-4 py-2 text-sm font-medium text-card-foreground backdrop-blur-sm transition-colors hover:bg-card/90"
          aria-label="Volver atrás"
        >
          <ChevronLeft className="h-4 w-4" />
          Atrás
        </button>
        <img src={allImages[selectedImg]} alt={`${property.title} en ${BEACH_ZONES[property.beach_zone]}, Manabí — foto ${selectedImg + 1} de ${allImages.length}`} className="h-full w-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-foreground/50 to-transparent" />
        {allImages.length > 1 && (
          <div className="absolute bottom-4 right-4 rounded-full bg-card/80 px-3 py-1 text-sm font-medium text-card-foreground backdrop-blur-sm">
            {selectedImg + 1} / {allImages.length} fotos
          </div>
        )}
      </div>


      {/* Lightbox */}
      {lightbox && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-foreground/90 backdrop-blur-sm" onClick={() => setLightbox(false)} role="dialog" aria-modal="true" aria-label="Galería de fotos">
          <button type="button" aria-label="Cerrar galería" className="absolute right-4 top-4 z-10 rounded-full bg-card/20 p-2 text-primary-foreground hover:bg-card/40" onClick={() => setLightbox(false)}>
            <X className="h-6 w-6" aria-hidden="true" />
          </button>
          {allImages.length > 1 && (
            <>
              <button
                type="button"
                aria-label="Foto anterior"
                className="absolute left-4 rounded-full bg-card/20 p-3 text-primary-foreground hover:bg-card/40"
                onClick={(e) => { e.stopPropagation(); setSelectedImg((prev) => (prev - 1 + allImages.length) % allImages.length); }}
              >
                <ChevronLeft className="h-6 w-6" aria-hidden="true" />
              </button>
              <button
                type="button"
                aria-label="Foto siguiente"
                className="absolute right-16 rounded-full bg-card/20 p-3 text-primary-foreground hover:bg-card/40"
                onClick={(e) => { e.stopPropagation(); setSelectedImg((prev) => (prev + 1) % allImages.length); }}
              >
                <ChevronRight className="h-6 w-6" aria-hidden="true" />
              </button>
            </>
          )}
          <img
            src={allImages[selectedImg]}
            alt={`${property.title} — foto ${selectedImg + 1} de ${allImages.length}`}
            className="max-h-[85vh] max-w-[90vw] rounded-lg object-contain"
            onClick={(e) => e.stopPropagation()}
          />
          <div className="absolute bottom-6 text-center text-sm text-primary-foreground/80" aria-live="polite">
            {selectedImg + 1} / {allImages.length}
          </div>
        </div>
      )}

      <div className="container mx-auto -mt-20 relative z-10 px-4 pb-16">
        <Card className="border-border">
          <CardContent className="p-6 md:p-8">
            <div className="flex flex-col gap-6 md:flex-row md:justify-between">
              <div className="flex-1">
                <Badge className="mb-2 bg-primary/10 text-primary">{BEACH_ZONES[property.beach_zone]}</Badge>
                <h1 className="font-display text-3xl font-bold text-card-foreground">{property.title}</h1>
                <div className="mt-2 flex items-center gap-2 text-muted-foreground">
                  <MapPin className="h-4 w-4" />
                  <span>{property.address || BEACH_ZONES[property.beach_zone]}, Manabí</span>
                </div>
                {avgRating > 0 && (
                  <div className="mt-2 flex items-center gap-1 text-sunset">
                    <Star className="h-4 w-4 fill-current" />
                    <span className="font-medium">{avgRating.toFixed(1)}</span>
                    <span className="text-muted-foreground">({reviews.length} reseñas)</span>
                  </div>
                )}
              </div>

              <div className="text-right">
                <div className="font-display text-4xl font-bold text-primary">${property.price_per_night}</div>
                <div className="text-muted-foreground">por noche</div>
                <Button onClick={handleWhatsApp} className="mt-4 gap-2 bg-palm text-primary-foreground hover:bg-palm/90" size="lg">
                  <MessageCircle className="h-5 w-5" />
                  Contactar por WhatsApp
                </Button>
              </div>
            </div>

            <div className="mt-6 flex gap-6 border-y border-border py-4 text-muted-foreground">
              <span className="flex items-center gap-2"><Users className="h-5 w-5" />{property.max_guests} huéspedes</span>
              <span className="flex items-center gap-2"><Bed className="h-5 w-5" />{property.bedrooms} dormitorios</span>
              <span className="flex items-center gap-2"><Bath className="h-5 w-5" />{property.bathrooms} baños</span>
            </div>

            {allImages.length > 1 && (
              <div className="mt-6">
                <h2 className="font-display text-xl font-semibold text-card-foreground">Galería ({allImages.length} fotos)</h2>
                <div className="mt-3 flex gap-2 overflow-x-auto pb-2 scrollbar-hide">
                  {allImages.map((img, i) => (
                    <button
                      type="button"
                      key={i}
                      onClick={() => { setSelectedImg(i); setLightbox(true); }}
                      aria-label={`Ver foto ${i + 1} de ${allImages.length}`}
                      aria-current={i === selectedImg ? "true" : undefined}
                      className={`flex-shrink-0 overflow-hidden rounded-lg transition-all focus-visible:ring-2 focus-visible:ring-primary ${
                        i === selectedImg ? "ring-2 ring-primary ring-offset-2 ring-offset-card" : "opacity-70 hover:opacity-100"
                      }`}
                    >
                      <img src={img} alt={`${property.title} — miniatura ${i + 1}`} className="h-20 w-28 object-cover sm:h-24 sm:w-32" loading="lazy" />
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="mt-6">
              <h2 className="font-display text-xl font-semibold text-card-foreground">Descripción</h2>
              <p className="mt-2 whitespace-pre-wrap text-muted-foreground">{property.description || "Sin descripción."}</p>
            </div>

            {property.amenities && property.amenities.length > 0 && (
              <div className="mt-6">
                <h2 className="font-display text-xl font-semibold text-card-foreground">Amenidades</h2>
                <div className="mt-3 flex flex-wrap gap-3">
                  {property.amenities.map((a) => (
                    <AmenityIcon key={a} name={a} size="lg" />
                  ))}
                </div>
              </div>
            )}

            <BookingCalendar
              propertyId={property.id}
              pricePerNight={Number(property.price_per_night)}
              maxGuests={property.max_guests}
            />

            {/* Reviews */}
            <div className="mt-8 border-t border-border pt-6">
              <h2 className="font-display text-xl font-semibold text-card-foreground">Reseñas</h2>

              {user && (
                <div className="mt-4 rounded-lg border border-border bg-muted/50 p-4">
                  <Label>Tu calificación</Label>
                  <div className="mt-1 flex gap-1">
                    {[1, 2, 3, 4, 5].map((s) => (
                      <button type="button" key={s} onClick={() => setRating(s)} aria-label={`Calificar ${s} de 5 estrellas`} aria-pressed={s <= rating} className={`text-2xl focus-visible:ring-2 focus-visible:ring-primary rounded ${s <= rating ? "text-sunset" : "text-muted-foreground/30"}`}>★</button>
                    ))}
                  </div>
                  <Textarea value={comment} onChange={(e) => setComment(e.target.value)} placeholder="Cuéntanos tu experiencia..." className="mt-2" rows={3} />
                  <Button onClick={handleReview} disabled={submitting} className="mt-2 bg-gradient-ocean text-primary-foreground" size="sm">
                    {submitting ? "Enviando..." : "Enviar Reseña"}
                  </Button>
                </div>
              )}

              <div className="mt-4 space-y-3">
                {reviews.length === 0 && <p className="text-muted-foreground">Aún no hay reseñas.</p>}
                {reviews.map((r) => (
                  <div key={r.id} className="rounded-lg border border-border p-4">
                    <div className="flex items-center gap-1 text-sunset">
                      {Array.from({ length: r.rating }).map((_, i) => <Star key={i} className="h-3.5 w-3.5 fill-current" />)}
                    </div>
                    <p className="mt-1 text-sm text-card-foreground">{r.comment}</p>
                    <p className="mt-1 text-xs text-muted-foreground">{new Date(r.created_at).toLocaleDateString("es-EC")}</p>
                  </div>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
